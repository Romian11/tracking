/**
 * Local Notification Service
 * Android-safe, channel-aware, Capacitor-compatible
 */

import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

let channelsInitialized = false;
let lastNotifTime = 0;

const NOTIF_THROTTLE_MS = 30_000; // 30s anti-spam


/**
 * Ensure permission + create Android notification channels
 */
export async function ensureNotificationPermission() {
  if (!Capacitor.isNativePlatform()) return;

  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') {
    await LocalNotifications.requestPermissions();
  }

  if (channelsInitialized) return;

  // 🔴 REQUIRED on Android 8+
  await LocalNotifications.createChannel({
    id: 'transactions',
    name: 'Transaction Alerts',
    description: 'Notifications for detected transactions',
    importance: 5, // HIGH
    visibility: 1, // PUBLIC
    vibration: true,
    lights: true,
  });

  await LocalNotifications.createChannel({
    id: 'budgets',
    name: 'Budget Alerts',
    description: 'Notifications for budget warnings',
    importance: 5, // MAX
    visibility: 1,
    vibration: true,
  });

  channelsInitialized = true;
}

export async function sendSystemNotification(
    title: string,
    body: string,
    critical = false
) {
  if (!Capacitor.isNativePlatform()) {
    if (import.meta.env.DEV) {
      console.info(`[Notification Fallback] ${title}: ${body}`);
    }
    return;
  }

  const now = Date.now();
  if (!critical && now - lastNotifTime < NOTIF_THROTTLE_MS) {
    if (import.meta.env.DEV) {
      console.debug('[Notifications] Throttled:', title);
    }
    return;
  }

  lastNotifTime = now;

  await LocalNotifications.schedule({
    notifications: [
      {
        id: Math.floor(Math.random() * 1_000_000), // ✅ FIX
        title,
        body,
        channelId: critical ? 'budgets' : 'transactions',
        schedule: { at: new Date(now + 200) },
      },
    ],
  });
}