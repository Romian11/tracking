package com.fintrack.app;// MainActivity.java

import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;
import org.json.JSONArray;
import java.util.ArrayList;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // This injects the "AndroidInterface" object into your webapp's 'window'
        bridge.getWebView().addJavascriptInterface(new NativeBridge(this), "AndroidInterface");
    }
}

class NativeBridge {
    private BridgeActivity activity;

    public NativeBridge(BridgeActivity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public String getSmsInbox() {
        ArrayList<String> messages = new ArrayList<>();
        Uri uri = Uri.parse("content://sms/inbox");
        Cursor cursor = activity.getContentResolver().query(uri, null, null, null, "date DESC");

        if (cursor != null) {
            int bodyIndex = cursor.getColumnIndex("body");
            int count = 0;
            while (cursor.moveToNext() && count < 1000) { // Limit to 1000 messages for speed
                String body = cursor.getString(bodyIndex);
                messages.add(body);
                count++;
            }
            cursor.close();
        }
        return new JSONArray(messages).toString();
    }
}