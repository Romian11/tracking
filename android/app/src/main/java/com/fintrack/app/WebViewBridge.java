package com.fintrack.app;

import android.webkit.WebView;

public class WebViewBridge {

    private static WebView webView;

    public static void register(WebView view) {
        webView = view;
    }

    public static void emitSmsBatch(String json) {
        if (webView == null) return;

        webView.post(() ->
                webView.evaluateJavascript(
                        "window.onNativeSmsBatch(" + json + ")",
                        null
                )
        );
    }
}
