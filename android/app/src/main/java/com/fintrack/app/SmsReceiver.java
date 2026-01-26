package com.fintrack.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.telephony.SmsMessage;

import com.getcapacitor.Bridge;

import org.json.JSONObject;

public class SmsReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {

        if (!"android.provider.Telephony.SMS_RECEIVED".equals(intent.getAction())) {
            return;
        }

        Bundle bundle = intent.getExtras();
        if (bundle == null) return;

        Object[] pdus = (Object[]) bundle.get("pdus");
        if (pdus == null) return;

        StringBuilder messageBody = new StringBuilder();
        long timestamp = System.currentTimeMillis();

        for (Object pdu : pdus) {
            SmsMessage sms = SmsMessage.createFromPdu((byte[]) pdu);
            messageBody.append(sms.getMessageBody());
            timestamp = sms.getTimestampMillis();
        }

        Bridge bridge = BridgeHolder.getBridge();
        if (bridge == null) return;

        final String body = messageBody.toString();
        final long time = timestamp;

        bridge.getWebView().post(() ->
                bridge.getWebView().evaluateJavascript(
                        "window.onNativeSms && window.onNativeSms(" +
                                JSONObject.quote(body) + "," + time + ");",
                        null
                )
        );
    }
}
