package com.anant.dhun;

import android.app.Application;
import android.util.Log;

import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;

import org.schabi.newpipe.extractor.NewPipe;
import org.schabi.newpipe.extractor.localization.ContentCountry;
import org.schabi.newpipe.extractor.localization.Localization;

/** Starts the in-app music server as soon as the app process starts. */
public class DhunApp extends Application {
    public static OkHttpClient http;
    private static MusicServer server;

    @Override
    public void onCreate() {
        super.onCreate();
        http = new OkHttpClient.Builder()
                .connectTimeout(20, TimeUnit.SECONDS)
                .readTimeout(30, TimeUnit.SECONDS)
                .build();
        NewPipe.init(new YtDownloader(http), new Localization("en", "IN"), new ContentCountry("IN"));
        startServer();
    }

    public void startServer() {
        if (server != null && server.isAlive()) return;
        try {
            server = new MusicServer(this);
            server.start(MusicServer.SOCKET_READ_TIMEOUT, true);
        } catch (Exception e) {
            Log.e("Dhun", "music server failed to start", e);
        }
    }
}
