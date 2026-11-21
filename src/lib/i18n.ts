import enMessages from '@/messages/en';
import hiMessages from '@/messages/hi';
import bnMessages from '@/messages/bn';
import guMessages from '@/messages/gu';
import knMessages from '@/messages/kn';
import mlMessages from '@/messages/ml';
import mrMessages from '@/messages/mr';
import orMessages from '@/messages/or';
import paMessages from '@/messages/pa';
import taMessages from '@/messages/ta';
import teMessages from '@/messages/te';

type MessageCatalog = Record<string, string>;

const catalogs: Record<string, MessageCatalog> = {
  'en-IN': enMessages,
  'en': enMessages,
  'hi-IN': hiMessages,
  'hi': hiMessages,
  'bn-IN': bnMessages,
  'bn': bnMessages,
  'gu-IN': guMessages,
  'gu': guMessages,
  'kn-IN': knMessages,
  'kn': knMessages,
  'ml-IN': mlMessages,
  'ml': mlMessages,
  'mr-IN': mrMessages,
  'mr': mrMessages,
  'or-IN': orMessages,
  'or': orMessages,
  'pa-IN': paMessages,
  'pa': paMessages,
  'ta-IN': taMessages,
  'ta': taMessages,
  'te-IN': teMessages,
  'te': teMessages,
};

export function t(key: string, lang: string = 'en-IN', params?: Record<string, string | number>): string {
  const currentCatalog = catalogs[lang] || catalogs[lang.split('-')[0]] || enMessages;
  let text = currentCatalog[key] || (enMessages as MessageCatalog)[key] || key;

  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }

  return text;
}
