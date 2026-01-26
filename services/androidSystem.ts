
import { parseSms } from './smsParser';

type SmsListener = (message: string, parsed: any, systemTimestamp?: number) => void;

interface NativeSms {
  body: string;
  date: number; // Milliseconds epoch
}

class AndroidOSBridge {
  private listeners: SmsListener[] = [];

  constructor() {
    /**
     * NATIVE CALLBACK
     * body: The text of the SMS
     * systemTimestamp: Optional epoch from Android BroadcastReceiver
     */
    (window as any).onNativeSms = (body: string, systemTimestamp?: number) => {
      this.handleIncomingSms(body, systemTimestamp);
    };
  }

  public subscribeToSms(callback: SmsListener) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private handleIncomingSms(body: string, systemTimestamp?: number) {
    const parsed = parseSms(body);
    if (parsed) {
      this.listeners.forEach(listener => listener(body, parsed, systemTimestamp));
    }
  }

  public async queryInbox(): Promise<{body: string, parsed: any, timestamp: number}[]> {
    const native = (window as any).AndroidInterface;
    
    if (native && typeof native.getSmsInbox === 'function') {
      try {
        const jsonString = native.getSmsInbox();
        // Assume native layer returns list of {body, date} objects
        const messages: (string | NativeSms)[] = JSON.parse(jsonString);
        
        return messages.map(msg => {
          const body = typeof msg === 'string' ? msg : msg.body;
          const systemDate = typeof msg === 'string' ? Date.now() : msg.date;
          const parsed = parseSms(body);
          
          return {
            body,
            parsed,
            // Priority: Date extracted from text -> Date from system DB
            timestamp: parsed?.extractedTimestamp || systemDate
          };
        }).filter(item => item.parsed !== null);
      } catch (e) {
        console.error("Native Telephony Provider Query Failed:", e);
        return [];
      }
    }
    return [];
  }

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
