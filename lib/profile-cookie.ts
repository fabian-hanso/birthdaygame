// Cookies sind pro Session-Slug benannt, damit ein Browser gleichzeitig Gast in
// Session A und Host von Session B sein kann, ohne dass sich das überschreibt.
export function profileCookieName(slug: string) {
  return `whwg_profile_${slug}`;
}

export function hostCookieName(slug: string) {
  return `whwg_host_${slug}`;
}

// Bis zum Ende der Party gültig genug; kein Grund für lange Lebensdauer.
export const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 14; // 14 Tage

export const AVATAR_EMOJIS = [
  "🥳", "😎", "👮", "🦄", "🐸", "🐵", "💩", "🐼",
  "👻", "🎉", "🔥", "👽", "☠️", "🕵️‍♂️", "👶", "💃",
  "🧝", "👑", "🥷", "🦆",
];
