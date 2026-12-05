package com.anant.dhun;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * Songs saved for offline listening.
 * Audio:     files/music/<id>.<ext>
 * Cover art: files/thumbs/<id>.jpg
 * Index:     files/library.json  (newest first)
 */
public final class Library {
    private final File dir, musicDir, thumbDir, index;
    private JSONArray items;

    public Library(Context ctx) {
        dir = ctx.getFilesDir();
        musicDir = new File(dir, "music");
        thumbDir = new File(dir, "thumbs");
        index = new File(dir, "library.json");
        musicDir.mkdirs();
        thumbDir.mkdirs();
        load();
    }

    private void load() {
        try {
            items = index.exists()
                    ? new JSONArray(new String(Files.readAllBytes(index.toPath()), StandardCharsets.UTF_8))
                    : new JSONArray();
        } catch (Exception e) {
            items = new JSONArray();
        }
    }

    private void persist() {
        File tmp = new File(dir, "library.json.tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(items.toString().getBytes(StandardCharsets.UTF_8));
        } catch (Exception ignored) {
            return;
        }
        tmp.renameTo(index);
    }

    public synchronized JSONArray list() {
        JSONArray out = new JSONArray();
        for (int i = 0; i < items.length(); i++) {
            JSONObject o = items.optJSONObject(i);
            if (o != null && audioFile(o.optString("id")) != null) out.put(o);
        }
        return out;
    }

    public synchronized JSONObject get(String id) {
        for (int i = 0; i < items.length(); i++) {
            JSONObject o = items.optJSONObject(i);
            if (o != null && id.equals(o.optString("id"))) return o;
        }
        return null;
    }

    public synchronized void put(JSONObject meta) {
        remove(meta.optString("id"), false);
        JSONArray next = new JSONArray();
        next.put(meta);
        for (int i = 0; i < items.length(); i++) next.put(items.opt(i));
        items = next;
        persist();
    }

    public synchronized void remove(String id, boolean deleteFiles) {
        JSONArray next = new JSONArray();
        for (int i = 0; i < items.length(); i++) {
            JSONObject o = items.optJSONObject(i);
            if (o != null && !id.equals(o.optString("id"))) next.put(o);
        }
        items = next;
        if (deleteFiles) {
            File a = audioFile(id);
            if (a != null) a.delete();
            thumbFile(id).delete();
            persist();
        }
    }

    /** The saved audio file, or null if this song is not downloaded. */
    public File audioFile(String id) {
        for (String ext : new String[]{"m4a", "webm"}) {
            File f = new File(musicDir, id + "." + ext);
            if (f.exists() && f.length() > 0) return f;
        }
        return null;
    }

    public File newAudioFile(String id, String ext) {
        return new File(musicDir, id + "." + ext);
    }

    public File thumbFile(String id) {
        return new File(thumbDir, id + ".jpg");
    }
}
