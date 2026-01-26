
import { parseSms } from './smsParser';

type SmsListener = (message: string, parsed: any) => void;

/**
 * ANDROID OS BRIDGE (NATIVE PRODUCTION VERSION)
 * Communicates with the Native Kotlin layer via the window.AndroidInterface.
 */
class AndroidOSBridge {
  private listeners: SmsListener[] = [];

  constructor() {
    /**
     * NATIVE CALLBACK
     * This is called directly by the Android BroadcastReceiver (Kotlin).
     * Example Kotlin: webView.evaluateJavascript("window.onNativeSms('$smsBody')", null)
     */
    (window as any).onNativeSms = (body: string) => {
      this.handleIncomingSms(body);
    };
  }

  /**
   * BROADCAST RECEIVER BRIDGE
   * Subscribers (like App.tsx) use this to react to real-time SMS alerts.
   */
  public subscribeToSms(callback: SmsListener) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private handleIncomingSms(body: string) {
    const parsed = parseSms(body);
    if (parsed) {
      this.listeners.forEach(listener => listener(body, parsed));
    }
  }

  /**
   * CONTENT RESOLVER BRIDGE
   * Queries the real Android Telephony Content Provider for existing messages.
   */
  public async queryInbox(): Promise<{body: string, parsed: any}[]> {
    const native = (window as any).AndroidInterface;
    
    if (native && typeof native.getSmsInbox === 'function') {
      try {
        // Fetch raw JSON string from Kotlin Bridge
        const jsonString = native.getSmsInbox();
        const messages: string[] = JSON.parse(jsonString);
        
        // Deterministically parse and filter only financial transactions
        return messages.map(body => ({
          body,
          parsed: parseSms(body)
        })).filter(item => item.parsed !== null);
      } catch (e) {
        console.error("Native Telephony Provider Query Failed:", e);
        return [];
      }
    } else {
      console.warn("Native Android Interface not detected. Ensure app is running inside the Android WebView wrapper.");
      return [];
    }
  }

  /**
   * NATIVE CHECK
   * Returns true if the app is successfully bridged to Android Hardware.
   */
  public isNative(): boolean {
    return typeof (window as any).AndroidInterface !== 'undefined';
  }
}

export const AndroidOS = new AndroidOSBridge();

export const BackgroundService = {
  getServiceName: () => "com.android.providers.telephony",
  getNotificationText: () => AndroidOS.isNative() 
    ? "FinTrack: Hardware SMS Interception Active" 
    : "FinTrack: Native Bridge Disconnected"
};
