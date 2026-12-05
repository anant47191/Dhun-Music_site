package com.anant.dhun;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Log;
import android.util.LruCache;

import org.json.JSONArray;
import org.json.JSONObject;
import org.schabi.newpipe.extractor.InfoItem;
import org.schabi.newpipe.extractor.ListExtractor;
import org.schabi.newpipe.extractor.Page;
import org.schabi.newpipe.extractor.ServiceList;
import org.schabi.newpipe.extractor.StreamingService;
import org.schabi.newpipe.extractor.linkhandler.SearchQueryHandler;
import org.schabi.newpipe.extractor.playlist.PlaylistInfo;
import org.schabi.newpipe.extractor.search.SearchInfo;
import org.schabi.newpipe.extractor.services.youtube.linkHandler.YoutubeSearchQueryHandlerFactory;
import org.schabi.newpipe.extractor.stream.AudioStream;
import org.schabi.newpipe.extractor.stream.AudioTrackType;
import org.schabi.newpipe.extractor.stream.DeliveryMethod;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.StreamInfoItem;
import org.schabi.newpipe.extractor.MediaFormat;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.net.URLEncoder;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import fi.iki.elonen.NanoHTTPD;
import okhttp3.OkHttpClient;
import okhttp3.Request;

/**
 * The same /api/* endpoints as server.py, but running inside the app on 127.0.0.1.
 * Pipeline:  WebView (app.js)  ->  this server  ->  NewPipeExtractor  ->  YouTube
 * Only the audio stream is fetched, there is no YouTube player, so there are no ads.
 */
public class MusicServer extends NanoHTTPD {
    public static final int PORT = 47821;
    private static final String TAG = "DhunServer";
    private static final Pattern ID_RE = Pattern.compile("^[A-Za-z0-9_-]{11}$");
    private static final Pattern URL_ID = Pattern.compile("(?:v=|youtu\\.be/|/shorts/)([A-Za-z0-9_-]{11})");
    private static final int MAX_SONG_SECONDS = 60 * 10;

    private final Context ctx;
    private final Library lib;
    private final OkHttpClient http = DhunApp.http;
    private final StreamingService yt = ServiceList.YouTube;

    private final Map<String, Audio> audioCache = new ConcurrentHashMap<>();
    private final LruCache<String, CachedJson> jsonCache = new LruCache<>(300);
    private final LruCache<String, byte[]> thumbCache = new LruCache<>(250);
    private final Map<String, String> dlState = new ConcurrentHashMap<>();   // id -> queued|downloading|error
    private final Map<String, Integer> dlProgress = new ConcurrentHashMap<>();
    private final ExecutorService downloads = Executors.newFixedThreadPool(2);

    private static final class Audio {
        String url, mime, ext;
        long expires;
    }

    private static final class CachedJson {
        final long time;
        final String body;
        CachedJson(String body) { this.time = System.currentTimeMillis(); this.body = body; }
    }

    public MusicServer(Context ctx) {
        super("127.0.0.1", PORT);
        this.ctx = ctx.getApplicationContext();
        this.lib = new Library(ctx);
    }

    // ------------------------------------------------------------------ routing
    @Override
    public Response serve(IHTTPSession s) {
        String uri = s.getUri();
        Response r;
        try {
            r = route(s, uri);
        } catch (Exception e) {
            Log.w(TAG, uri + " failed", e);
            r = json(502, err(e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage()));
        }
        r.addHeader("Access-Control-Allow-Origin", "*");
        r.addHeader("Access-Control-Expose-Headers", "Content-Length, Content-Range, Accept-Ranges");
        return r;
    }

    private Response route(IHTTPSession s, String uri) throws Exception {
        String[] p = uri.replaceAll("^/+", "").split("/");
        if (p.length < 2 || !"api".equals(p[0])) return json(404, err("not found"));
        String op = p[1];
        String id = p.length > 2 ? p[2] : "";
        if (!id.isEmpty() && !ID_RE.matcher(id).matches()) return json(400, err("bad id"));

        switch (op) {
            case "ping":     return json(200, "{\"ok\":true}");
            case "search":   return cachedJson("s|" + param(s, "q") + "|" + param(s, "limit"), 30 * 60_000, () -> search(s));
            case "related":  return cachedJson("r|" + id, 60 * 60_000, () -> related(id).toString());
            case "prepare":  if (lib.audioFile(id) == null) resolve(id, false); return json(200, "{\"ok\":true}");
            case "stream":   return stream(s, id);
            case "thumb":    return thumb(id, param(s, "s"));
            case "lyrics":   return lyrics(s);
            case "save":     return save(s, id);
            case "unsave":   unsave(id); return json(200, "{\"ok\":true}");
            case "saved":    return json(200, savedList().toString());
            default:         return json(404, err("not found"));
        }
    }

    // ------------------------------------------------------------------ search / related
    private interface JsonSupplier { String get() throws Exception; }

    private Response cachedJson(String key, long ttl, JsonSupplier fn) throws Exception {
        CachedJson c = jsonCache.get(key);
        if (c != null && System.currentTimeMillis() - c.time < ttl) return json(200, c.body);
        String body = fn.get();
        jsonCache.put(key, new CachedJson(body));
        return json(200, body);
    }

    private String search(IHTTPSession s) throws Exception {
        String q = param(s, "q").trim();
        if (q.isEmpty()) return "[]";
        int limit = 24;
        try { limit = Math.max(1, Math.min(Integer.parseInt(param(s, "limit")), 50)); } catch (Exception ignored) { }

        JSONArray out = new JSONArray();
        Set<String> seen = new HashSet<>();
        // YouTube Music "songs" give clean title + artist; normal video search is the fallback.
        for (String filter : new String[]{YoutubeSearchQueryHandlerFactory.MUSIC_SONGS, YoutubeSearchQueryHandlerFactory.VIDEOS}) {
            try {
                SearchQueryHandler h = yt.getSearchQHFactory().fromQuery(q, Collections.singletonList(filter), "");
                SearchInfo info = SearchInfo.getInfo(yt, h);
                addItems(out, seen, info.getRelatedItems(), limit);
                Page next = info.getNextPage();
                if (out.length() < limit && next != null) {
                    ListExtractor.InfoItemsPage<InfoItem> more = SearchInfo.getMoreItems(yt, h, next);
                    addItems(out, seen, more.getItems(), limit);
                }
            } catch (Exception e) {
                Log.w(TAG, "search " + filter + " failed", e);
            }
            if (out.length() >= Math.min(limit, 8)) break;
        }
        return out.toString();
    }

    private JSONArray related(String id) throws Exception {
        JSONArray out = new JSONArray();
        Set<String> seen = new HashSet<>();
        seen.add(id);
        try {   // YouTube "Mix" playlist = the best "similar songs" list
            PlaylistInfo mix = PlaylistInfo.getInfo(yt, "https://www.youtube.com/watch?v=" + id + "&list=RD" + id);
            addItems(out, seen, mix.getRelatedItems(), 25);
        } catch (Exception e) {
            Log.w(TAG, "mix failed, using related videos", e);
        }
        if (out.length() < 5) {
            StreamInfo info = StreamInfo.getInfo(yt, "https://www.youtube.com/watch?v=" + id);
            addItems(out, seen, info.getRelatedItems(), 25);
        }
        return out;
    }

    private static void addItems(JSONArray out, Set<String> seen, List<? extends InfoItem> items, int limit) {
        if (items == null) return;
        for (InfoItem it : items) {
            if (out.length() >= limit) return;
            if (!(it instanceof StreamInfoItem)) continue;
            StreamInfoItem si = (StreamInfoItem) it;
            String vid = idFromUrl(si.getUrl());
            if (vid == null || !seen.add(vid)) continue;
            long dur = Math.max(0, si.getDuration());
            if (dur > MAX_SONG_SECONDS) continue;      // long mixes / live streams aren't songs
            try {
                JSONObject t = new JSONObject();
                t.put("id", vid);
                t.put("title", si.getName() == null ? "Unknown" : si.getName());
                String artist = si.getUploaderName();
                t.put("artist", artist == null || artist.isEmpty() ? "Unknown artist" : artist.replaceAll(" - Topic$", ""));
                t.put("duration", dur);
                t.put("thumb", "/api/thumb/" + vid);
                out.put(t);
            } catch (Exception ignored) { }
        }
    }

    private static String idFromUrl(String url) {
        if (url == null) return null;
        Matcher m = URL_ID.matcher(url);
        return m.find() ? m.group(1) : null;
    }

    // ------------------------------------------------------------------ audio
    private Audio resolve(String id, boolean force) throws Exception {
        Audio a = audioCache.get(id);
        if (!force && a != null && a.expires > System.currentTimeMillis()) return a;

        StreamInfo info = StreamInfo.getInfo(yt, "https://www.youtube.com/watch?v=" + id);
        AudioStream best = null;
        int bestScore = Integer.MIN_VALUE;
        for (AudioStream s : info.getAudioStreams()) {
            if (s.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP || !s.isUrl()) continue;
            int score = s.getAverageBitrate();
            if (s.getFormat() == MediaFormat.M4A) score += 100_000;          // plays everywhere
            AudioTrackType tt = s.getAudioTrackType();
            if (tt != null && tt != AudioTrackType.ORIGINAL) score -= 1_000_000;  // skip dubbed tracks
            if (score > bestScore) { bestScore = score; best = s; }
        }
        if (best == null) throw new IOException("no audio stream found");

        a = new Audio();
        a.url = best.getContent();
        boolean m4a = best.getFormat() == MediaFormat.M4A;
        a.ext = m4a ? "m4a" : "webm";
        a.mime = m4a ? "audio/mp4" : "audio/webm";
        Matcher m = Pattern.compile("[?&]expire=(\\d+)").matcher(a.url);
        a.expires = m.find() ? Long.parseLong(m.group(1)) * 1000 - 5 * 60_000 : System.currentTimeMillis() + 3_600_000;
        audioCache.put(id, a);
        return a;
    }

    private Response stream(IHTTPSession s, String id) throws Exception {
        String range = s.getHeaders().get("range");
        File local = lib.audioFile(id);
        if (local != null) return serveFile(local, range);

        String lastErr = "upstream refused";
        for (int attempt = 0; attempt < 3; attempt++) {
            Audio a = resolve(id, attempt > 0);
            Request req = new Request.Builder().url(a.url)
                    .header("User-Agent", YtDownloader.UA)
                    .header("Range", range != null ? range : "bytes=0-")
                    .build();
            okhttp3.Response up = http.newCall(req).execute();
            if (up.code() == 200 || up.code() == 206) {
                long len = up.body().contentLength();
                boolean partial = range != null && up.code() == 206;
                Response r = len >= 0
                        ? newFixedLengthResponse(status(partial ? 206 : 200), a.mime, up.body().byteStream(), len)
                        : newChunkedResponse(status(partial ? 206 : 200), a.mime, up.body().byteStream());
                if (partial && up.header("Content-Range") != null) r.addHeader("Content-Range", up.header("Content-Range"));
                r.addHeader("Accept-Ranges", "bytes");
                r.addHeader("Cache-Control", "no-store");
                return r;
            }
            lastErr = "HTTP " + up.code();
            up.close();
        }
        return json(502, err(lastErr));
    }

    private Response serveFile(File f, String range) throws IOException {
        String mime = f.getName().endsWith(".m4a") ? "audio/mp4" : "audio/webm";
        long size = f.length();
        long start = 0, end = size - 1;
        boolean partial = false;
        if (range != null && range.startsWith("bytes=")) {
            String[] se = range.substring(6).split("-", 2);
            try {
                if (!se[0].isEmpty()) start = Long.parseLong(se[0].trim());
                if (se.length > 1 && !se[1].trim().isEmpty()) end = Math.min(Long.parseLong(se[1].trim()), size - 1);
                else if (se[0].isEmpty() && se.length > 1) { start = size - Long.parseLong(se[1].trim()); end = size - 1; }
                partial = true;
            } catch (NumberFormatException ignored) { }
        }
        if (start >= size || start > end) {
            Response r = newFixedLengthResponse(status(416), "text/plain", "");
            r.addHeader("Content-Range", "bytes */" + size);
            return r;
        }
        FileInputStream in = new FileInputStream(f);
        long skip = start;
        while (skip > 0) { long n = in.skip(skip); if (n <= 0) break; skip -= n; }
        long len = end - start + 1;
        Response r = newFixedLengthResponse(status(partial ? 206 : 200), mime, in, len);
        if (partial) r.addHeader("Content-Range", "bytes " + start + "-" + end + "/" + size);
        r.addHeader("Accept-Ranges", "bytes");
        return r;
    }

    // ------------------------------------------------------------------ cover art
    private Response thumb(String id, String size) {
        boolean max = "max".equals(size);
        String key = id + (max ? "|max" : "|mq");
        byte[] data = thumbCache.get(key);
        if (data == null) {
            File saved = lib.thumbFile(id);
            if (saved.exists()) {
                try { data = Files.readAllBytes(saved.toPath()); } catch (IOException ignored) { }
            }
        }
        if (data == null) {
            data = fetchThumb(id, max ? new String[]{"maxresdefault", "sddefault", "mqdefault"} : new String[]{"mqdefault"});
        }
        if (data == null) return json(404, err("no thumbnail"));
        thumbCache.put(key, data);
        Response r = newFixedLengthResponse(status(200), "image/jpeg", new ByteArrayInputStream(data), data.length);
        r.addHeader("Cache-Control", "public, max-age=604800");
        return r;
    }

    private byte[] fetchThumb(String id, String[] names) {
        for (String n : names) {
            try (okhttp3.Response r = http.newCall(new Request.Builder()
                    .url("https://i.ytimg.com/vi/" + id + "/" + n + ".jpg").build()).execute()) {
                if (r.isSuccessful()) {
                    byte[] b = r.body().bytes();
                    if (b.length > 2000) return b;
                }
            } catch (Exception ignored) { }
        }
        return null;
    }

    // ------------------------------------------------------------------ lyrics (lrclib.net)
    private static final Pattern LABELS = Pattern.compile("(t-series|sony music|zee music|saregama|tips|speed records|yrf|"
            + "universal music|desi music|white hill|times music|eros|venus|records|music)", Pattern.CASE_INSENSITIVE);

    private Response lyrics(IHTTPSession s) throws Exception {
        String title = param(s, "title").trim();
        String artist = param(s, "artist").trim();
        double duration = 0;
        try { duration = Double.parseDouble(param(s, "duration")); } catch (Exception ignored) { }
        if (title.isEmpty()) return json(200, "{}");
        final double dur = duration;
        return cachedJson("l|" + title + "|" + artist, 24 * 3_600_000L, () -> {
            String base = title.replaceAll("\\s*[(\\[].*?[)\\]]", "").trim();
            if (base.isEmpty()) base = title;
            Set<String> guesses = new LinkedHashSet<>();
            if (!artist.isEmpty() && !LABELS.matcher(artist).find()) guesses.add(base + " " + artist);
            guesses.add(base);
            for (String part : base.split("\\s+[-–—]\\s+|\\s*:\\s+")) {
                if (part.trim().length() > 2) guesses.add(part.trim());
            }
            int tries = 0;
            for (String q : guesses) {
                if (tries++ >= 4) break;
                JSONArray arr = lrclib(q);
                List<JSONObject> items = new ArrayList<>();
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject it = arr.optJSONObject(i);
                    if (it != null && (hasText(it, "syncedLyrics") || hasText(it, "plainLyrics"))) items.add(it);
                }
                if (items.isEmpty()) continue;
                if (dur > 0) {
                    List<JSONObject> close = new ArrayList<>();
                    for (JSONObject it : items) if (Math.abs(it.optDouble("duration", 0) - dur) <= 12) close.add(it);
                    if (!close.isEmpty()) items = close;
                }
                Collections.sort(items, (a, b) -> {
                    int sa = hasText(a, "syncedLyrics") ? 0 : 1, sb = hasText(b, "syncedLyrics") ? 0 : 1;
                    if (sa != sb) return sa - sb;
                    if (dur <= 0) return 0;
                    return Double.compare(Math.abs(a.optDouble("duration", 0) - dur), Math.abs(b.optDouble("duration", 0) - dur));
                });
                JSONObject it = items.get(0);
                JSONObject res = new JSONObject();
                res.put("synced", hasText(it, "syncedLyrics") ? it.getString("syncedLyrics") : JSONObject.NULL);
                res.put("plain", hasText(it, "plainLyrics") ? it.getString("plainLyrics") : JSONObject.NULL);
                res.put("source", it.optString("trackName") + " - " + it.optString("artistName"));
                return res.toString();
            }
            return "{}";
        });
    }

    private static boolean hasText(JSONObject o, String k) {
        return !o.isNull(k) && !o.optString(k).isEmpty();
    }

    private JSONArray lrclib(String q) {
        try (okhttp3.Response r = http.newCall(new Request.Builder()
                .url("https://lrclib.net/api/search?q=" + URLEncoder.encode(q, "UTF-8"))
                .header("User-Agent", "Dhun/1.0 (personal music player)").build()).execute()) {
            return r.isSuccessful() ? new JSONArray(r.body().string()) : new JSONArray();
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    // ------------------------------------------------------------------ offline downloads
    private JSONArray savedList() throws Exception {
        JSONArray out = lib.list();
        for (Map.Entry<String, String> e : dlState.entrySet()) {
            JSONObject o = new JSONObject();
            o.put("id", e.getKey());
            o.put("status", e.getValue());
            Integer pct = dlProgress.get(e.getKey());
            o.put("progress", pct == null ? 0 : pct);
            out.put(o);
        }
        return out;
    }

    private void unsave(String id) {
        JSONObject meta = lib.get(id);
        String pub = meta == null ? "" : meta.optString("publicUri");
        if (!pub.isEmpty()) {
            try { ctx.getContentResolver().delete(Uri.parse(pub), null, null); } catch (Exception ignored) { }
        }
        lib.remove(id, true);
        dlState.remove(id);
    }

    private Response save(IHTTPSession s, String id) throws Exception {
        if (lib.audioFile(id) != null) return json(200, "{\"ok\":true,\"saved\":true}");
        String st = dlState.get(id);
        if (st != null && !"error".equals(st)) return json(200, "{\"ok\":true,\"queued\":true}");

        JSONObject meta = new JSONObject();
        meta.put("id", id);
        meta.put("title", param(s, "title").isEmpty() ? id : param(s, "title"));
        meta.put("artist", param(s, "artist").isEmpty() ? "Unknown artist" : param(s, "artist"));
        long dur = 0;
        try { dur = Long.parseLong(param(s, "duration")); } catch (Exception ignored) { }
        meta.put("duration", dur);

        dlState.put(id, "queued");
        downloads.submit(() -> {
            try {
                dlState.put(id, "downloading");
                downloadSong(id, meta);
                dlState.remove(id);
            } catch (Exception e) {
                Log.w(TAG, "download " + id + " failed", e);
                dlState.put(id, "error");
            } finally {
                dlProgress.remove(id);
            }
        });
        return json(200, "{\"ok\":true,\"queued\":true}");
    }

    private void downloadSong(String id, JSONObject meta) throws Exception {
        Audio a = null;
        File tmp = null;
        Exception last = null;
        for (int attempt = 0; attempt < 3; attempt++) {
            try {
                a = resolve(id, attempt > 0);
                tmp = new File(ctx.getCacheDir(), id + ".part");
                fetchChunked(a.url, tmp, id);
                last = null;
                break;
            } catch (Exception e) {
                last = e;
            }
        }
        if (last != null) throw last;

        File dest = lib.newAudioFile(id, a.ext);
        if (!tmp.renameTo(dest)) {
            copy(new FileInputStream(tmp), new FileOutputStream(dest));
            tmp.delete();
        }
        byte[] art = fetchThumb(id, new String[]{"maxresdefault", "sddefault", "mqdefault"});
        if (art != null) {
            try (FileOutputStream out = new FileOutputStream(lib.thumbFile(id))) { out.write(art); }
        }
        meta.put("ext", a.ext);
        meta.put("savedAt", System.currentTimeMillis());
        try {
            String pub = copyToMusicFolder(dest, meta, a.mime);
            if (pub != null) meta.put("publicUri", pub);
        } catch (Exception e) {
            Log.w(TAG, "could not copy to Music folder", e);
        }
        lib.put(meta);
    }

    /** YouTube throttles big single requests, so fetch the file in 1 MB pieces. */
    private void fetchChunked(String url, File out, String id) throws IOException {
        final long chunk = 1024 * 1024;
        long pos = 0, total = -1;
        try (OutputStream os = new FileOutputStream(out)) {
            while (total < 0 || pos < total) {
                Request req = new Request.Builder().url(url)
                        .header("User-Agent", YtDownloader.UA)
                        .header("Range", "bytes=" + pos + "-" + (pos + chunk - 1))
                        .build();
                try (okhttp3.Response r = http.newCall(req).execute()) {
                    if (r.code() != 206 && r.code() != 200) throw new IOException("HTTP " + r.code());
                    String cr = r.header("Content-Range");
                    if (cr != null && cr.contains("/")) {
                        String t = cr.substring(cr.indexOf('/') + 1).trim();
                        if (!"*".equals(t)) total = Long.parseLong(t);
                    }
                    byte[] b = r.body().bytes();
                    os.write(b);
                    pos += b.length;
                    if (r.code() == 200 || b.length == 0) { total = pos; }
                }
                if (total > 0) dlProgress.put(id, (int) (pos * 100 / total));
            }
        }
    }

    /** Also put a copy in Music/Dhun so other music players and file managers can see it. */
    private String copyToMusicFolder(File src, JSONObject meta, String mime) throws Exception {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null;
        String title = meta.optString("title"), artist = meta.optString("artist");
        String name = (title + " - " + artist).replaceAll("[\\\\/:*?\"<>|]+", "").trim();
        if (name.length() > 120) name = name.substring(0, 120);
        ContentResolver cr = ctx.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Audio.Media.DISPLAY_NAME, name + "." + meta.optString("ext"));
        v.put(MediaStore.Audio.Media.MIME_TYPE, mime);
        v.put(MediaStore.Audio.Media.TITLE, title);
        v.put(MediaStore.Audio.Media.ARTIST, artist);
        v.put(MediaStore.Audio.Media.RELATIVE_PATH, Environment.DIRECTORY_MUSIC + "/Dhun");
        v.put(MediaStore.Audio.Media.IS_PENDING, 1);
        Uri uri = cr.insert(MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v);
        if (uri == null) return null;
        try (OutputStream out = cr.openOutputStream(uri)) {
            copy(new FileInputStream(src), out);
        }
        v.clear();
        v.put(MediaStore.Audio.Media.IS_PENDING, 0);
        cr.update(uri, v, null, null);
        return uri.toString();
    }

    private static void copy(InputStream in, OutputStream out) throws IOException {
        try (InputStream i = in) {
            byte[] buf = new byte[64 * 1024];
            int n;
            while ((n = i.read(buf)) > 0) out.write(buf, 0, n);
        }
    }

    // ------------------------------------------------------------------ helpers
    private static String param(IHTTPSession s, String k) {
        List<String> v = s.getParameters().get(k);
        return v == null || v.isEmpty() || v.get(0) == null ? "" : v.get(0);
    }

    private static String err(String msg) {
        try { return new JSONObject().put("error", msg).toString(); } catch (Exception e) { return "{\"error\":\"error\"}"; }
    }

    private static Response json(int code, String body) {
        Response r = newFixedLengthResponse(status(code), "application/json; charset=utf-8", body);
        r.addHeader("Cache-Control", "no-store");
        return r;
    }

    private static Response.IStatus status(final int code) {
        return new Response.IStatus() {
            @Override public String getDescription() { return code + " " + (code < 300 ? "OK" : "Error"); }
            @Override public int getRequestStatus() { return code; }
        };
    }
}
