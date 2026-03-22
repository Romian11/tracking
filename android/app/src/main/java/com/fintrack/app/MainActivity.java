package com.fintrack.app;

import android.Manifest;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;

import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private static final int SMS_PERMISSION_REQUEST = 101;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Expose AndroidInterface to WebView
        bridge.getWebView().addJavascriptInterface(
                new NativeBridge(this),
                "AndroidInterface"
        );
    }

    /**
     * Handle permission result
     */
    @Override
    public void onRequestPermissionsResult(
            int requestCode,
            String[] permissions,
            int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);

        if (requestCode == SMS_PERMISSION_REQUEST) {
            // Optional: you can log or notify JS later if needed
        }
    }

    /**
     * Native bridge exposed to WebView
     */
    static class NativeBridge {

        private final BridgeActivity activity;

        NativeBridge(BridgeActivity activity) {
            this.activity = activity;
        }

        /**
         * 🔴 THIS IS WHAT YOUR WEB CODE CALLS
         */
        @JavascriptInterface
        public void requestSmsPermission() {
            if (ContextCompat.checkSelfPermission(
                    activity,
                    Manifest.permission.READ_SMS
            ) != PackageManager.PERMISSION_GRANTED) {

                ActivityCompat.requestPermissions(
                        activity,
                        new String[]{ Manifest.permission.READ_SMS },
                        SMS_PERMISSION_REQUEST
                );
            }
        }

        /**
         * Read inbox (manual sync + background use)
         */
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
                        JSONObject msg = new JSONObject();
                        msg.put("body", cursor.getString(bodyIndex));
                        msg.put("date", cursor.getLong(dateIndex));
                        messages.put(msg);
                        count++;
                    } catch (Exception ignored) {}
                }
                cursor.close();
            }

            return messages.toString();
        }
    }
}
