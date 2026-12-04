"""
Tunewave - local music streaming server.

Pipeline:  browser  ->  Flask (/api/*)  ->  yt-dlp  ->  YouTube
Only the AUDIO stream (m4a / opus) is fetched and proxied to the browser.
No video, no YouTube player, so no ads.
"""
import os
import re
import sys
import time
import threading

import requests
import yt_dlp
from flask import Flask, Response, jsonify, request, send_from_directory, abort

BASE = os.path.dirname(os.path.abspath(__file__))
app = Flask(__name__, static_folder=os.path.join(BASE, "static"), static_url_path="")

ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
http = requests.Session()

# ------------------------------------------------------------------ caches
_lock = threading.Lock()
_search_cache = {}   # query -> (time, results)
_stream_cache = {}   # video id -> (expires_at, info)
_related_cache = {}  # video id -> (time, results)
SEARCH_TTL = 60 * 30
RELATED_TTL = 60 * 60


def _cache_get(cache, key, ttl=None):
    with _lock:
        hit = cache.get(key)
    if not hit:
        return None
    stamp, value = hit
    if ttl is None:          # stamp is an absolute expiry time
        return value if stamp > time.time() else None
    return value if time.time() - stamp < ttl else None


def _cache_put(cache, key, stamp, value):
    with _lock:
        if len(cache) > 500:
            cache.clear()
        cache[key] = (stamp, value)


# ------------------------------------------------------------------ yt-dlp
FLAT_OPTS = {
    "quiet": True,
    "no_warnings": True,
    "skip_download": True,
    "extract_flat": "in_playlist",
}
AUDIO_OPTS = {
    "quiet": True,
    "no_warnings": True,
    "skip_download": True,
    "noplaylist": True,
    # audio only: prefer m4a (plays in every browser), fall back to opus/webm
    "format": "bestaudio[ext=m4a]/bestaudio/best[acodec!=none]",
    "js_runtimes": {"node": {}},
}


def _thumb(vid):
    return f"/api/thumb/{vid}"


def _track(entry):
    vid = entry.get("id")
    if not vid or not ID_RE.match(vid):
        return None
    return {
        "id": vid,
        "title": entry.get("title") or "Unknown",
        "artist": entry.get("channel") or entry.get("uploader") or "Unknown artist",
        "duration": int(entry.get("duration") or 0),
        "thumb": _thumb(vid),
    }


def _tracks(entries, max_len=60 * 10):
    out, seen = [], set()
    for e in entries or []:
        t = _track(e or {})
        if not t or t["id"] in seen:
            continue
        # skip live streams / very long mixes – they aren't "songs"
        if t["duration"] == 0 or t["duration"] > max_len:
            continue
        seen.add(t["id"])
        out.append(t)
    return out


def search(query, limit=24):
    key = f"{query.lower()}|{limit}"
    cached = _cache_get(_search_cache, key, SEARCH_TTL)
    if cached is not None:
        return cached
    with yt_dlp.YoutubeDL(FLAT_OPTS) as ydl:
        info = ydl.extract_info(f"ytsearch{limit}:{query}", download=False)
    results = _tracks(info.get("entries"))
    _cache_put(_search_cache, key, time.time(), results)
    return results


def related(vid, limit=25):
    cached = _cache_get(_related_cache, vid, RELATED_TTL)
    if cached is not None:
        return cached
    opts = dict(FLAT_OPTS, playlistend=limit + 1)
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(
            f"https://www.youtube.com/watch?v={vid}&list=RD{vid}", download=False
        )
    results = [t for t in _tracks(info.get("entries")) if t["id"] != vid]
    _cache_put(_related_cache, vid, time.time(), results)
    return results


def resolve_audio(vid, force=False):
    if not force:
        cached = _cache_get(_stream_cache, vid)
        if cached:
            return cached
    with yt_dlp.YoutubeDL(AUDIO_OPTS) as ydl:
        info = ydl.extract_info(f"https://www.youtube.com/watch?v={vid}", download=False)
    url = info["url"]
    m = re.search(r"[?&]expire=(\d+)", url)
    expires = int(m.group(1)) - 300 if m else time.time() + 3600
    data = {
        "url": url,
        "headers": info.get("http_headers") or {},
        "ext": info.get("ext") or "m4a",
        "mime": "audio/mp4" if info.get("ext") == "m4a" else "audio/webm",
        "filesize": info.get("filesize") or info.get("filesize_approx"),
        "title": info.get("title") or vid,
    }
    _cache_put(_stream_cache, vid, expires, data)
    return data


# ------------------------------------------------------------------ routes
@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/api/search")
def api_search():
    q = (request.args.get("q") or "").strip()
    if not q:
        return jsonify([])
    limit = max(1, min(int(request.args.get("limit", 24)), 50))
    try:
        return jsonify(search(q, limit))
    except Exception as exc:  # noqa: BLE001
        return jsonify({"error": str(exc)}), 502


@app.get("/api/related/<vid>")
def api_related(vid):
    if not ID_RE.match(vid):
        abort(400)
    try:
        return jsonify(related(vid))
    except Exception as exc:  # noqa: BLE001
        return jsonify({"error": str(exc)}), 502


@app.get("/api/prepare/<vid>")
def api_prepare(vid):
    """Resolve the audio URL ahead of time (used to pre-load the next song)."""
    if not ID_RE.match(vid):
        abort(400)
    try:
        resolve_audio(vid)
        return jsonify({"ok": True})
    except Exception as exc:  # noqa: BLE001
        return jsonify({"error": str(exc)}), 502


def _open_upstream(vid, range_header):
    info, last_err = None, None
    for attempt in range(3):
        try:
            info = resolve_audio(vid, force=attempt > 0)
            headers = dict(info["headers"])
            if range_header:
                headers["Range"] = range_header
            r = http.get(info["url"], headers=headers, stream=True, timeout=20)
            if r.status_code in (200, 206):
                return info, r
            last_err = f"HTTP {r.status_code}"
            r.close()
        except Exception as exc:  # noqa: BLE001
            last_err = str(exc)
    print(f"  [stream] {vid} failed: {last_err}", file=sys.stderr)
    return info, None


def _proxy(vid, download=False):
    if not ID_RE.match(vid):
        abort(400)
    info, up = _open_upstream(vid, request.headers.get("Range"))
    if up is None:
        return jsonify({"error": "upstream refused"}), 502

    headers = {
        "Content-Type": info["mime"],
        "Accept-Ranges": "bytes",
        "Cache-Control": "no-store",
    }
    for h in ("Content-Length", "Content-Range"):
        if h in up.headers:
            headers[h] = up.headers[h]
    if download:
        safe = re.sub(r'[\\/:*?"<>|]+', "", info["title"])[:120].strip() or vid
        headers["Content-Disposition"] = (
            f"attachment; filename*=UTF-8''{requests.utils.quote(safe)}.{info['ext']}"
        )

    def body():
        try:
            for chunk in up.iter_content(64 * 1024):
                if chunk:
                    yield chunk
        finally:
            up.close()

    return Response(body(), status=up.status_code, headers=headers, direct_passthrough=True)


@app.get("/api/stream/<vid>")
def api_stream(vid):
    return _proxy(vid)


@app.get("/api/download/<vid>")
def api_download(vid):
    return _proxy(vid, download=True)


_thumb_cache = {}
THUMB_SIZES = {"mq": ["mqdefault"], "max": ["maxresdefault", "sddefault", "mqdefault"]}


@app.get("/api/thumb/<vid>")
def api_thumb(vid):
    """Cover art served from our own origin (no 3rd-party blocking, colours readable)."""
    if not ID_RE.match(vid):
        abort(400)
    size = request.args.get("s", "mq")
    key = f"{vid}|{size}"
    data = _thumb_cache.get(key)
    if data is None:
        for name in THUMB_SIZES.get(size, THUMB_SIZES["mq"]):
            try:
                r = http.get(f"https://i.ytimg.com/vi/{vid}/{name}.jpg", timeout=10)
                if r.ok and len(r.content) > 2000:
                    data = r.content
                    break
            except Exception:  # noqa: BLE001
                pass
        if data is None:
            abort(404)
        if len(_thumb_cache) > 400:
            _thumb_cache.clear()
        _thumb_cache[key] = data
    return Response(data, mimetype="image/jpeg", headers={"Cache-Control": "public, max-age=604800"})


_lyrics_cache = {}
LABELS = re.compile(r"(t-series|sony music|zee music|saregama|tips|speed records|yrf|"
                    r"universal music|desi music|white hill|times music|eros|venus|records|music)", re.I)


def _lrclib(q):
    r = http.get(
        "https://lrclib.net/api/search",
        params={"q": q},
        headers={"User-Agent": "Tunewave/1.0 (local music player)"},
        timeout=10,
    )
    return r.json() if r.ok else []


@app.get("/api/lyrics")
def api_lyrics():
    title = (request.args.get("title") or "").strip()
    artist = (request.args.get("artist") or "").strip()
    try:
        duration = float(request.args.get("duration") or 0)
    except ValueError:
        duration = 0
    if not title:
        return jsonify({})
    key = f"{title}|{artist}"
    if key in _lyrics_cache:
        return jsonify(_lyrics_cache[key])

    # build a few search guesses, most specific first
    base = re.sub(r"\s*[\(\[].*?[\)\]]", "", title).strip() or title
    guesses = []
    if artist and not LABELS.search(artist):
        guesses.append(f"{base} {artist}")
    guesses.append(base)
    for part in re.split(r"\s+[-–—]\s+|\s*:\s+", base):
        part = part.strip()
        if len(part) > 2 and part not in guesses:
            guesses.append(part)

    result = {}
    try:
        for q in guesses[:4]:
            items = [it for it in _lrclib(q) if it.get("syncedLyrics") or it.get("plainLyrics")]
            if not items:
                continue
            if duration:
                close = [it for it in items if abs((it.get("duration") or 0) - duration) <= 12]
                items = close or items
            items.sort(key=lambda it: (not it.get("syncedLyrics"),
                                       abs((it.get("duration") or 0) - duration) if duration else 0))
            it = items[0]
            result = {
                "synced": it.get("syncedLyrics"),
                "plain": it.get("plainLyrics"),
                "source": f"{it.get('trackName')} - {it.get('artistName')}",
            }
            break
    except Exception:  # noqa: BLE001
        return jsonify({})
    if len(_lyrics_cache) > 300:
        _lyrics_cache.clear()
    _lyrics_cache[key] = result
    return jsonify(result)


def open_in_brave(url):
    """Open the app in Brave (falls back to the default browser)."""
    import subprocess
    import webbrowser
    candidates = [
        os.path.expandvars(r"%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe"),
        os.path.expandvars(r"%ProgramFiles(x86)%\BraveSoftware\Brave-Browser\Application\brave.exe"),
        os.path.expandvars(r"%LocalAppData%\BraveSoftware\Brave-Browser\Application\brave.exe"),
        "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        "/usr/bin/brave-browser",
    ]
    for path in candidates:
        if os.path.exists(path):
            subprocess.Popen([path, url])
            return
    print("  Brave not found - opening your default browser.", file=sys.stderr)
    webbrowser.open(url)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    url = f"http://localhost:{port}"
    print(f"\n  Tunewave running on  {url}\n  (keep this window open while listening)\n", file=sys.stderr)
    if "--no-browser" not in sys.argv:
        threading.Timer(1.5, open_in_brave, args=(url,)).start()
    app.run(host="127.0.0.1", port=port, threaded=True, debug=False)
