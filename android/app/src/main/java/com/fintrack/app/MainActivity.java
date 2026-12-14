package com.fintrack.app;

import android.Manifest;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.content.Intent;
import android.content.IntentSender;
import android.webkit.JavascriptInterface;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;

import org.json.JSONArray;
import org.json.JSONObject;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.auth.api.identity.RevokeAccessRequest;
import com.google.android.gms.common.api.Scope;
import com.google.android.gms.common.api.ApiException;
import java.util.Collections;

public class MainActivity extends BridgeActivity {

    private static final int SMS_PERMISSION_REQUEST = 101;
    private static final int GMAIL_AUTH_REQUEST = 102;
    private static final String GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
    private boolean gmailBusy = false;
    private JSONObject gmailSyncState = new JSONObject();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Expose AndroidInterface to WebView
        bridge.getWebView().addJavascriptInterface(
                new NativeBridge(this),
                "AndroidInterface"
        );
    }

    private void gmailResult(JSONObject result) {
        runOnUiThread(() -> bridge.getWebView().evaluateJavascript("window.onNativeGmailResult && window.onNativeGmailResult(" + result.toString() + ")", null));
    }

    private void gmailError(String message) {
        gmailBusy = false;
        JSONObject result = new JSONObject();
        try { result.put("error", message); } catch (Exception ignored) { }
        gmailResult(result);
    }

    private void syncGmail(String state) {
        if (gmailBusy) { gmailError("A Gmail operation is already running."); return; }
        try { gmailSyncState = new JSONObject(state); } catch (Exception e) { gmailError("Invalid Gmail sync state."); return; }
        gmailBusy = true;
        AuthorizationRequest request = AuthorizationRequest.builder().setRequestedScopes(Collections.singletonList(new Scope(GMAIL_SCOPE))).build();
        Identity.getAuthorizationClient(this).authorize(request).addOnSuccessListener(result -> {
            if (result.hasResolution()) {
                try { startIntentSenderForResult(result.getPendingIntent().getIntentSender(), GMAIL_AUTH_REQUEST, null, 0, 0, 0); }
                catch (IntentSender.SendIntentException e) { gmailError("Could not open Google authorization."); }
            } else { fetchGmail(result); }
        }).addOnFailureListener(e -> gmailError("Google authorization failed. Check your OAuth setup and try again."));
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != GMAIL_AUTH_REQUEST) return;
        if (data == null) { gmailError("Google returned no authorization details (result " + resultCode + "). Check the Google Cloud OAuth client, signing fingerprint, and test-user setup."); return; }
        try { fetchGmail(Identity.getAuthorizationClient(this).getAuthorizationResultFromIntent(data)); }
        catch (ApiException e) { gmailError("Google authorization failed (status " + e.getStatusCode() + "). Check the Google Cloud OAuth client, signing fingerprint, and test-user setup."); }
        catch (Exception e) { gmailError("Could not complete Google authorization. Check the Google Cloud OAuth setup."); }
    }

    private void fetchGmail(AuthorizationResult authorization) {
        String token = authorization.getAccessToken();
        if (token == null || token.isEmpty()) { gmailError("Google did not return an access token."); return; }
        new Thread(() -> {
            try {
                JSONObject result = GmailReader.read(token, gmailSyncState);
                gmailBusy = false;
                gmailResult(result);
            } catch (Exception e) {
                gmailError(e instanceof IllegalStateException ? e.getMessage() : "Gmail sync failed. Check connectivity and try again.");
            }
        }).start();
    }

    private void disconnectGmail() {
        RevokeAccessRequest request = RevokeAccessRequest.builder().setScopes(Collections.singletonList(new Scope(GMAIL_SCOPE))).build();
        Identity.getAuthorizationClient(this).revokeAccess(request).addOnSuccessListener(unused -> {
            JSONObject result = new JSONObject();
            try { result.put("disconnected", true); } catch (Exception ignored) { }
            gmailResult(result);
        }).addOnFailureListener(e -> gmailError("Could not disconnect Gmail. Try again."));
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
            notifySmsPermission();
        }
    }

    private void notifySmsPermission() {
        boolean granted = ContextCompat.checkSelfPermission(this, Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED;
        runOnUiThread(() -> bridge.getWebView().evaluateJavascript("window.onSmsPermissionResult && window.onSmsPermissionResult(" + granted + ")", null));
    }

    /**
     * Native bridge exposed to WebView
     */
    static class NativeBridge {

        private final BridgeActivity activity;

        NativeBridge(BridgeActivity activity) {
            this.activity = activity;
        }

        @JavascriptInterface public void syncGmail(String state) { activity.runOnUiThread(() -> ((MainActivity) activity).syncGmail(state)); }
        @JavascriptInterface public void disconnectGmail() { activity.runOnUiThread(() -> ((MainActivity) activity).disconnectGmail()); }
        @JavascriptInterface public boolean hasSmsPermission() { return ContextCompat.checkSelfPermission(activity, Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED; }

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
            } else { ((MainActivity) activity).notifySmsPermission(); }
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
