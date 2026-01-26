package com.fintrack.app;

import android.content.Context;
import android.database.Cursor;
import android.net.Uri;

import org.json.JSONArray;
import org.json.JSONObject;

public class SmsUtils {

    public static JSONArray readSmsSince(Context context, long since) {
        JSONArray result = new JSONArray();

        Uri uri = Uri.parse("content://sms/inbox");
        String selection = "date > ?";
        String[] args = new String[]{ String.valueOf(since) };

        Cursor cursor = context.getContentResolver().query(
                uri,
                new String[]{"body", "date"},
                selection,
                args,
                "date ASC"
        );

        if (cursor != null) {
            while (cursor.moveToNext()) {
                try {
                    JSONObject msg = new JSONObject();
                    msg.put("body", cursor.getString(0));
                    msg.put("date", cursor.getLong(1));
                    result.put(msg);
                } catch (Exception ignored) {}
            }
            cursor.close();
        }

        return result;
    }
}
