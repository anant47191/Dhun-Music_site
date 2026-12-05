package com.anant.dhun;

import android.Manifest;
import android.content.Intent;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

/** JS bridge: app.js tells native what is playing; notification buttons come back as "action" events. */
@CapacitorPlugin(name = "MediaControls",
        permissions = @Permission(alias = "notifications", strings = {Manifest.permission.POST_NOTIFICATIONS}))
public class MediaControlsPlugin extends Plugin {

    @Override
    public void load() {
        PlaybackService.listener = (action, pos) -> {
            JSObject d = new JSObject();
            d.put("action", action);
            d.put("position", pos / 1000.0);
            notifyListeners("action", d, true);
        };
    }

    @PluginMethod
    public void update(PluginCall call) {
        String title = call.getString("title", "Dhun By Anant");
        String artist = call.getString("artist", "");
        String id = call.getString("id", "");
        boolean playing = Boolean.TRUE.equals(call.getBoolean("playing", false));
        long position = (long) (call.getDouble("position", 0.0) * 1000);
        long duration = (long) (call.getDouble("duration", 0.0) * 1000);

        PlaybackService svc = PlaybackService.instance;
        if (svc != null) {
            svc.applyUpdate(title, artist, id, playing, position, duration);
        } else if (playing) {
            Intent i = new Intent(getContext(), PlaybackService.class)
                    .setAction(PlaybackService.A_UPDATE)
                    .putExtra("title", title).putExtra("artist", artist).putExtra("id", id)
                    .putExtra("playing", true).putExtra("position", position).putExtra("duration", duration);
            try {
                ContextCompat.startForegroundService(getContext(), i);
            } catch (Exception e) {
                call.reject("could not start playback service", e);
                return;
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        PlaybackService svc = PlaybackService.instance;
        if (svc != null) svc.shutdown();
        call.resolve();
    }

    @PluginMethod
    public void askNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "permissionDone");
        } else {
            call.resolve();
        }
    }

    @com.getcapacitor.annotation.PermissionCallback
    private void permissionDone(PluginCall call) {
        call.resolve();
    }
}
