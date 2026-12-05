package com.anant.dhun;

import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MediaControlsPlugin.class);
        super.onCreate(savedInstanceState);
        ((DhunApp) getApplication()).startServer();
        WebSettings ws = getBridge().getWebView().getSettings();
        ws.setMediaPlaybackRequiresUserGesture(false);   // next song can start by itself

        // Back button: close the open menu/popup/player, else go to the previous
        // page, and only on the first page send the app to the background
        // (music keeps playing) instead of closing it.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView wv = getBridge().getWebView();
                wv.evaluateJavascript("window.dhunBack ? dhunBack() : false", handled -> {
                    if ("true".equals(handled)) return;
                    if (wv.canGoBack()) wv.goBack();
                    else moveTaskToBack(true);
                });
            }
        });
    }

    @Override
    public void onPause() {
        super.onPause();
        // Keep the WebView (and the <audio> element) running in the background.
        getBridge().getWebView().onResume();
        getBridge().getWebView().resumeTimers();
    }
}
