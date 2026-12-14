package com.fintrack.app;

import android.text.Html;
import android.util.Base64;
import org.json.JSONArray;
import org.json.JSONObject;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Set;

/** Fetches matching Gmail messages on-device without persisting OAuth tokens. */
final class GmailReader {
    private static JSONObject get(String path, String token) throws Exception {
      for (int attempt = 0; ; attempt++) {
        HttpURLConnection connection = (HttpURLConnection) new URL("https://gmail.googleapis.com/gmail/v1/users/me/" + path).openConnection();
        connection.setRequestProperty("Authorization", "Bearer " + token);
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        try {
            int status = connection.getResponseCode();
            if (status != 200) {
                String reason = "";
                try (InputStream error = connection.getErrorStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                    if (error != null) { byte[] buffer = new byte[1024]; int n; while ((n = error.read(buffer)) != -1) out.write(buffer, 0, n); reason = out.toString("UTF-8"); }
                }
                boolean rateLimit = status == 429 || (status == 403 && (reason.contains("rateLimitExceeded") || reason.contains("userRateLimitExceeded")));
                if (rateLimit && attempt < 3) { Thread.sleep((1000L << attempt) + (long) (Math.random() * 500)); continue; }
                if (rateLimit) throw new IllegalStateException("Gmail rate limit reached. Please wait a few minutes and try again.");
                if (status == 401) throw new IllegalStateException("Gmail authorization expired. Please connect again.");
                throw new IllegalStateException("Gmail request failed (HTTP " + status + "). Check Gmail API access and try again.");
            }
            try (InputStream in = connection.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192]; int n;
                while ((n = in.read(buffer)) != -1) out.write(buffer, 0, n);
                return new JSONObject(out.toString("UTF-8"));
            }
        } finally { connection.disconnect(); }
      }
    }

    private static String body(JSONObject part, String wanted) throws Exception {
        String mime = part.optString("mimeType");
        JSONObject data = part.optJSONObject("body");
        if (wanted.equals(mime) && data != null && data.has("data") && part.optString("filename").isEmpty()) {
            byte[] bytes = Base64.decode(data.getString("data"), Base64.URL_SAFE | Base64.NO_WRAP);
            String text = new String(bytes, StandardCharsets.UTF_8);
            return "text/html".equals(wanted) ? Html.fromHtml(text, Html.FROM_HTML_MODE_LEGACY).toString() : text;
        }
        JSONArray parts = part.optJSONArray("parts");
        if (parts != null) for (int i = 0; i < parts.length(); i++) {
            String text = body(parts.getJSONObject(i), wanted);
            if (!text.isEmpty()) return text;
        }
        return "";
    }

    static JSONObject read(String token, JSONObject syncState) throws Exception {
        long startedAt = System.currentTimeMillis();
        JSONObject profile = get("profile", token);
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(profile.getString("emailAddress").toLowerCase(java.util.Locale.ROOT).getBytes(StandardCharsets.UTF_8));
        String account = Base64.encodeToString(digest, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
        JSONObject checkpoints = syncState.optJSONObject("checkpoints");
        long previous = checkpoints == null ? 0 : checkpoints.optLong(account, 0);
        long start = previous > 0 && previous <= startedAt ? Math.max(0, previous - 2L * 86400000L) : startedAt - 7L * 86400000L;
        String query = URLEncoder.encode("after:" + (start / 1000) + " \"UPI transaction reference\"", "UTF-8");
        Set<String> known = new HashSet<>();
        JSONArray knownIds = syncState.optJSONArray("knownIds");
        if (knownIds != null) for (int i = 0; i < knownIds.length(); i++) known.add(knownIds.getString(i));
        JSONArray messages = new JSONArray();
        String page = null;
        do {
            JSONObject list = get("messages?maxResults=100&q=" + query + (page == null ? "" : "&pageToken=" + URLEncoder.encode(page, "UTF-8")), token);
            JSONArray ids = list.optJSONArray("messages");
            if (ids != null) for (int i = 0; i < ids.length(); i++) {
                String id = ids.getJSONObject(i).getString("id");
                if (known.contains(account + ":" + id)) continue;
                JSONObject message = get("messages/" + URLEncoder.encode(id, "UTF-8") + "?format=full", token);
                JSONObject payload = message.getJSONObject("payload");
                String text = body(payload, "text/plain");
                if (text.isEmpty()) text = body(payload, "text/html");
                messages.put(new JSONObject().put("id", account + ":" + id).put("receivedAt", message.getLong("internalDate")).put("body", text));
            }
            page = list.optString("nextPageToken", null);
        } while (page != null && !page.isEmpty());
        return new JSONObject().put("messages", messages).put("account", account).put("startedAt", startedAt);
    }
}
