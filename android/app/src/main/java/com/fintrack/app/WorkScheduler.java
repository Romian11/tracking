package com.fintrack.app;

import android.content.Context;

import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import java.util.concurrent.TimeUnit;

public class WorkScheduler {

    public static void schedule(Context context) {
        PeriodicWorkRequest work =
                new PeriodicWorkRequest.Builder(
                        SmsPollWorker.class,
                        15,
                        TimeUnit.MINUTES
                ).build();

        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                "fintrack_sms_poll",
                ExistingPeriodicWorkPolicy.KEEP,
                work
        );
    }
}
