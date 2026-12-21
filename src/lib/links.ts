// Public pages (GitHub Pages from docs/, served on the owner's domain) and support contact.
export const SITE = 'https://abokhatwa.com/planet-of-engineers';

export const LINKS = {
  privacy: `${SITE}/privacy.html`,
  terms: `${SITE}/terms.html`,
  support: `${SITE}/`,
  app: `${SITE}/`,
};

export const SUPPORT_EMAIL = 'mohamed.abokhatwa@hotmail.com';

export const STORES = {
  ios: 'https://apps.apple.com/app/id6831519575',
  android: 'https://play.google.com/store/apps/details?id=com.abokhatwa.planetofengineers',
};

/** A web link that opens this calculator in the app (or the store when the app is not installed). */
export const toolLink = (id: string) => `${SITE}/open.html?tool=${encodeURIComponent(id)}`;

/** A web link that says who invited the friend, with the store buttons. */
export const inviteLink = (handle: string) => `${SITE}/open.html?u=${encodeURIComponent(handle)}`;
