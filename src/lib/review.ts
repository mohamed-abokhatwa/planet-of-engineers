// Asks for a store rating at a good moment: after the person has got something useful from the app a few times
// (a PDF made, results shared, an exam passed), never in the first two days, and at most every 120 days.
// The store decides whether the dialog actually shows.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { track } from './analytics';
import { shouldAsk, type ReviewState as S } from './growth';

const KEY = 'poe.review.v1';

export async function noteSuccess() {
  try {
    const now = Date.now();
    const s: S = { first: now, wins: 0, asked: 0, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') };
    s.wins += 1;
    if (shouldAsk(s, now) && (await StoreReview.isAvailableAsync())) {
      s.asked = now;
      s.wins = 0;
      track('review_ask');
      StoreReview.requestReview().catch(() => {});
    }
    await AsyncStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // never block the app for this
  }
}

/** Remember when the app was first opened (called at start). */
export async function markFirstOpen() {
  try {
    if (!(await AsyncStorage.getItem(KEY))) await AsyncStorage.setItem(KEY, JSON.stringify({ first: Date.now(), wins: 0, asked: 0 }));
  } catch {
    /* ignore */
  }
}
