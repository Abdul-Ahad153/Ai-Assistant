// Reads times out of sentences: "in 10 minutes", "at 6 pm", "subah 7 baje", "until diwali".

const SIZE = { s: 1, sec: 1, second: 1, m: 60, min: 60, minute: 60, h: 3600, hr: 3600, hour: 3600, ghanta: 3600, ghante: 3600 };

// Seconds in "1 hour 30 minutes", or null
export function readLength(text) {
  const s = text.toLowerCase().replace(/half an hour|aadha ghanta|aadhe ghante/g, "30 minutes").replace(/\ban hour\b/g, "1 hour").replace(/\ba minute\b|ek minute/g, "1 minute");
  let total = 0;
  for (const [, n, unit] of s.matchAll(/(\d+(?:\.\d+)?)[\s-]*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s|ghante|ghanta)\b/g)) {
    total += Number(n) * (SIZE[unit] || SIZE[unit.replace(/s$/, "")]);
  }
  return total || null;
}

// The next time the clock shows this, or null
export function readClock(text, now = new Date()) {
  const s = text.toLowerCase();
  const m = s.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|o'?clock|baje)/) || s.match(/\b(?:at|for)\s+(\d{1,2})(?:[:.](\d{2}))?\b/) || s.match(/\b(\d{1,2}):(\d{2})\b/);
  if (!m || Number(m[1]) > 23 || Number(m[2] || 0) > 59) return null;
  let hour = Number(m[1]);
  const half = (m[3] || "")[0];
  const known = half === "a" || half === "p" || hour > 12;
  if (half === "p" && hour < 12) hour += 12;
  if (half === "a" && hour === 12) hour = 0;
  if (!known && /shaam|raat|evening|night|dopahar|afternoon/.test(s) && hour < 12) hour += 12;
  const morning = /subah|morning/.test(s);
  const due = new Date(now);
  due.setHours(hour, Number(m[2] || 0), 0, 0);
  if (/\b(tomorrow|kal)\b/.test(s)) due.setDate(due.getDate() + 1);
  // "at 6" means the next 6 o'clock, morning or evening
  else if (due <= now && !known && !morning && hour < 12 && due.getTime() + 432e5 > now) due.setTime(due.getTime() + 432e5);
  else if (due <= now) due.setDate(due.getDate() + 1);
  return due;
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const FIXED = { christmas: [25, 11], "new year": [1, 0], "independence day": [15, 7], "republic day": [26, 0], "gandhi jayanti": [2, 9], "valentine": [14, 1], halloween: [31, 9] };

// A calendar day such as "25 december", "march 3rd" or "christmas". Moving festivals are not guessed.
export function readDay(text, now = new Date()) {
  const s = text.toLowerCase();
  let day, month;
  const name = Object.keys(FIXED).find((k) => s.includes(k));
  if (name) [day, month] = FIXED[name];
  else {
    const short = MONTHS.map((m) => m.slice(0, 3)).join("|");
    const m = s.match(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${short})[a-z]*`)) || s.match(new RegExp(`\\b(${short})[a-z]* (\\d{1,2})`));
    if (!m) return null;
    const first = /^\d/.test(m[1]);
    day = Number(first ? m[1] : m[2]);
    month = MONTHS.findIndex((x) => x.startsWith(first ? m[2] : m[1]));
  }
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const date = new Date(now.getFullYear(), month, day);
  if (date.getMonth() !== month) return null;            // 31 February
  if (date < today) date.setFullYear(date.getFullYear() + 1);
  return { date, days: Math.round((date - today) / 864e5) };
}

export function sayLength(seconds) {
  const parts = [[Math.floor(seconds / 3600), "hour"], [Math.floor(seconds / 60) % 60, "minute"], [Math.round(seconds) % 60, "second"]];
  return parts.filter(([n]) => n).map(([n, unit]) => `${n} ${unit}${n === 1 ? "" : "s"}`).join(" ") || "0 seconds";
}
