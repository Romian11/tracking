package com.fintrack.app;

import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;

import com.getcapacitor.BridgeActivity;

import org.json.JSONArray;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WebViewBridge.register(bridge.getWebView());
        bridge.getWebView().addJavascriptInterface(
                new NativeBridge(this),
                "AndroidInterface"
        );

        WorkScheduler.schedule(this);
    }
}

class NativeBridge {
    private BridgeActivity activity;

    public NativeBridge(BridgeActivity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public String getSmsInbox() {
        JSONArray messages = new JSONArray();
        Uri uri = Uri.parse("content://sms/inbox");

        Cursor cursor = activity.getContentResolver().query(
                uri,
                new String[]{"body", "date"},
                null,
                null,
                "date DESC"
        );

        if (cursor != null) {
            int bodyIndex = cursor.getColumnIndex("body");
            int dateIndex = cursor.getColumnIndex("date");
            int count = 0;

            while (cursor.moveToNext() && count < 1000) {
                try {
                    String body = cursor.getString(bodyIndex);
                    long date = cursor.getLong(dateIndex);

                    org.json.JSONObject msg = new org.json.JSONObject();
                    msg.put("body", body);
                    msg.put("date", date);

                    messages.put(msg);
                    count++;
                } catch (Exception ignored) {}
            }
            cursor.close();
        }

        return messages.toString();
    }
}