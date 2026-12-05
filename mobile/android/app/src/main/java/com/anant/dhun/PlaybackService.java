package com.anant.dhun;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;

import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Keeps the app alive while music plays in the background and shows the
 * media notification / lock-screen controls. The audio itself plays in the WebView.
 */
public class PlaybackService extends Service {
    public interface Listener { void onAction(String action, long positionMs); }

    public static volatile PlaybackService instance;
    public static volatile Listener listener;

    private static final String CHANNEL = "playback";
    private static final int NOTIF_ID = 47;
    static final String A_PLAY = "com.anant.dhun.PLAY", A_PAUSE = "com.anant.dhun.PAUSE",
            A_NEXT = "com.anant.dhun.NEXT", A_PREV = "com.anant.dhun.PREV", A_UPDATE = "com.anant.dhun.UPDATE";

    private final Handler main = new Handler(Looper.getMainLooper());
    private MediaSessionCompat session;
    private PowerManager.WakeLock wake;
    private String title = "Dhun By Anant", artist = "", artId = "";
    private boolean playing;
    private long position, duration;
    private Bitmap art;
    private boolean foreground;

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Playback", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        session = new MediaSessionCompat(this, "Dhun");
        session.setCallback(new MediaSessionCompat.Callback() {
            @Override public void onPlay() { send("play", 0); }
            @Override public void onPause() { send("pause", 0); }
            @Override public void onSkipToNext() { send("next", 0); }
            @Override public void onSkipToPrevious() { send("prev", 0); }
            @Override public void onSeekTo(long pos) { send("seek", pos); }
            @Override public void onStop() { send("pause", 0); }
        });
        session.setActive(true);
        wake = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Dhun:playback");
        wake.setReferenceCounted(false);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String a = intent == null ? null : intent.getAction();
        if (A_UPDATE.equals(a)) {
            applyUpdate(intent.getStringExtra("title"), intent.getStringExtra("artist"), intent.getStringExtra("id"),
                    intent.getBooleanExtra("playing", false), intent.getLongExtra("position", 0), intent.getLongExtra("duration", 0));
        } else if (A_PLAY.equals(a)) send("play", 0);
        else if (A_PAUSE.equals(a)) send("pause", 0);
        else if (A_NEXT.equals(a)) send("next", 0);
        else if (A_PREV.equals(a)) send("prev", 0);
        else refresh();
        return START_NOT_STICKY;
    }

    private void send(String action, long pos) {
        Listener l = listener;
        if (l != null) main.post(() -> l.onAction(action, pos));
    }

    /** Called from the JS bridge whenever the song / play state changes. */
    public void applyUpdate(String t, String ar, String id, boolean isPlaying, long pos, long dur) {
        if (t != null) title = t;
        if (ar != null) artist = ar;
        playing = isPlaying;
        position = pos;
        duration = dur;
        if (id != null && !id.equals(artId)) {
            artId = id;
            art = null;
            loadArt(id);
        }
        refresh();
    }

    private void loadArt(String id) {
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + MusicServer.PORT + "/api/thumb/" + id).openConnection();
                try (InputStream in = c.getInputStream()) {
                    Bitmap b = BitmapFactory.decodeStream(in);
                    main.post(() -> { if (id.equals(artId)) { art = b; refresh(); } });
                }
            } catch (Exception ignored) { }
        }).start();
    }

    private void refresh() {
        MediaMetadataCompat.Builder md = new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, artist)
                .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, duration);
        if (art != null) md.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, art);
        session.setMetadata(md.build());
        session.setPlaybackState(new PlaybackStateCompat.Builder()
                .setActions(PlaybackStateCompat.ACTION_PLAY | PlaybackStateCompat.ACTION_PAUSE | PlaybackStateCompat.ACTION_PLAY_PAUSE
                        | PlaybackStateCompat.ACTION_SKIP_TO_NEXT | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
                        | PlaybackStateCompat.ACTION_SEEK_TO)
                .setState(playing ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED, position, playing ? 1f : 0f)
                .build());

        Notification n = build();
        if (playing) {
            if (!wake.isHeld()) wake.acquire(6 * 60 * 60 * 1000L);
            try {
                ServiceCompat.startForeground(this, NOTIF_ID, n,
                        Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK : 0);
                foreground = true;
            } catch (Exception e) {   // background start not allowed: just show it
                getSystemService(NotificationManager.class).notify(NOTIF_ID, n);
            }
        } else {
            if (wake.isHeld()) wake.release();
            if (foreground) {
                ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_DETACH);
                foreground = false;
            }
            getSystemService(NotificationManager.class).notify(NOTIF_ID, n);
        }
    }

    private PendingIntent action(String a, int code) {
        Intent i = new Intent(this, PlaybackService.class).setAction(a);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification build() {
        Intent open = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent content = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_music)
                .setContentTitle(title)
                .setContentText(artist)
                .setLargeIcon(art)
                .setContentIntent(content)
                .setDeleteIntent(action(A_PAUSE, 5))
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setOngoing(playing)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .addAction(android.R.drawable.ic_media_previous, "Previous", action(A_PREV, 1))
                .addAction(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                        playing ? "Pause" : "Play", action(playing ? A_PAUSE : A_PLAY, 2))
                .addAction(android.R.drawable.ic_media_next, "Next", action(A_NEXT, 3))
                .setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                        .setMediaSession(session.getSessionToken())
                        .setShowActionsInCompactView(0, 1, 2))
                .build();
    }

    public void shutdown() {
        if (wake.isHeld()) wake.release();
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // App swiped away from recents while paused: clean up.
        if (!playing) shutdown();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        instance = null;
        if (wake.isHeld()) wake.release();
        session.release();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
