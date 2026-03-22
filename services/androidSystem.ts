
import { parseSms } from './smsParser';

type SmsListener = (message: string, parsed: any, systemTimestamp?: number) => void;

interface NativeSms {
  body: string;
  date: number; // Milliseconds epoch
}

function normalizeEpochMillis(ts?: number): number | undefined {
  if (!ts) return undefined;
  // If native ever sends epoch seconds, normalize it.
  if (ts > 0 && ts < 100000000000) return ts * 1000;
  return ts;
}

class AndroidOSBridge {
  private listeners: SmsListener[] = [];

  constructor() {
    console.info("[Bridge] Initializing AndroidOSBridge...");
    (window as any).onNativeSms = (body: string, systemTimestamp?: number) => {
      console.log(`[Bridge] NATIVE EVENT: Incoming SMS received. Timestamp: ${systemTimestamp}`);
      this.handleIncomingSms(body, systemTimestamp);
    };
  }

  public subscribeToSms(callback: SmsListener) {
    console.debug("[Bridge] New component subscribed to SMS events.");
    this.listeners.push(callback);
    return () => {
      console.debug("[Bridge] Component unsubscribed from SMS events.");
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private handleIncomingSms(body: string, systemTimestamp?: number) {
    const parsed = parseSms(body, systemTimestamp);
    if (parsed) {
      console.log("[Bridge] Dispatching parsed transaction to", this.listeners.length, "listeners.");
      // Prefer provider/system timestamp for time-of-day. The parser may already correct the date portion.
      const normalized = normalizeEpochMillis(systemTimestamp);
      const finalTimestamp = normalized || Date.now();
      console.log(`[Bridge] Timestamp used: ${finalTimestamp} (${new Date(finalTimestamp).toISOString()})`);
      this.listeners.forEach(listener => listener(body, parsed, finalTimestamp));
    } else {
      console.debug("[Bridge] SMS received but parser returned null (not a transaction).");
    }
  }

  /**
   * Queries the system inbox.
   * @param startTime Only process messages on or after this epoch timestamp.
   */
  public async queryInbox(startTime?: number): Promise<{body: string, parsed: any, timestamp: number}[]> {
    const native = (window as any).AndroidInterface;
    console.info(`[Bridge] Requesting SMS Inbox query${startTime ? ' from ' + new Date(startTime).toLocaleDateString() : ''}...`);

    if (native && typeof native.getSmsInbox === 'function') {
      try {
        const jsonString = native.getSmsInbox();
        console.debug("[Bridge] Received JSON payload from AndroidInterface.");
        const messages: (string | NativeSms)[] = JSON.parse(jsonString);

        console.log(`[Bridge] Processing ${messages.length} system messages.`);

        return messages
            .map(msg => {
              const body = typeof msg === 'string' ? msg : msg.body;
              const rawDate = typeof msg === 'string' ? Date.now() : msg.date;
              const systemDate = normalizeEpochMillis(rawDate) || Date.now();
              console.log(`[Bridge] Provider date: ${rawDate} -> normalized: ${systemDate} -> ${new Date(systemDate).toISOString()}`);

              const parsed = parseSms(body, systemDate);
              if (!parsed) return null;

              // Prefer provider/system timestamp for time-of-day. The parser may already correct the date portion.
              const finalTimestamp = systemDate;

              // Skip messages strictly before the requested startTime (based on final determined date)
              if (startTime && finalTimestamp < startTime) return null;

              return {
                body,
                parsed,
                timestamp: finalTimestamp
              };
            })
            .filter(item => item !== null) as {body: string, parsed: any, timestamp: number}[];
      } catch (e) {
        console.error("[Bridge] Native Telephony Provider Query Failed:", e);
        return [];
      }
    } else {
      console.warn("[Bridge] AndroidInterface.getSmsInbox is not available. Native environment check failed.");
    }
    return [];
  }

  public isNative(): boolean {
    const check = typeof (window as any).AndroidInterface !== 'undefined';
    console.debug(`[Bridge] Native Environment Check: ${check}`);
    return check;
  }
}

export const AndroidOS = new AndroidOSBridge();