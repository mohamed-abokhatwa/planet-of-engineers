import { Linking, Share } from 'react-native';
import { track } from './analytics';

/** The phone's share sheet with plain text. Resolves true when the user shared. */
export async function shareText(message: string, key = '') {
  track('share', key);
  try {
    const r = await Share.share({ message });
    return r.action === Share.sharedAction;
  } catch {
    return false;
  }
}

/** WhatsApp with the text ready to send (the app if installed, otherwise WhatsApp Web). */
export async function whatsappText(message: string, key = '') {
  track('share', `wa-${key}`);
  const q = encodeURIComponent(message);
  const app = `whatsapp://send?text=${q}`;
  const ok = await Linking.canOpenURL(app).catch(() => false);
  await Linking.openURL(ok ? app : `https://wa.me/?text=${q}`).catch(() => {});
}
