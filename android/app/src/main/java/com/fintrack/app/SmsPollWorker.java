package com.fintrack.app;

import android.content.Context;
import android.content.SharedPreferences;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONArray;

import javax.xml.transform.Result;

public class SmsPollWorker extends Worker {

    public SmsPollWorker(
            @NonNull Context context,
            @NonNull WorkerParameters params
    ) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {

        SharedPreferences prefs = getApplicationContext()
                .getSharedPreferences("fintrack", Context.MODE_PRIVATE);

        long lastScan = prefs.getLong("last_sms_scan", 0);

        JSONArray messages = SmsUtils.readSmsSince(getApplicationContext(), lastScan);

        if (messages.length() > 0) {
            long latest = System.currentTimeMillis();
            prefs.edit().putLong("last_sms_scan", latest).apply();

            // 🔗 Send to WebView (JS)
            WebViewBridge.emitSmsBatch(messages.toString());
        }

        return Result.success();
    }
}
