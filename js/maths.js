// Calculator and unit conversion. Nothing is passed to eval().

const SMALL = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");

// Turn spoken maths into symbols: "18 percent of 2400" -> "18/100*2400"
function toSymbols(text) {
  let s = ` ${text.toLowerCase().replace(/(\d),(?=\d{2,3}\b)/g, "$1")} `;
  SMALL.forEach((word, n) => { s = s.replace(new RegExp(`\\b${word}\\b`, "g"), n); });
  const num = "(\\d+(?:\\.\\d+)?)";
  s = s.replace(new RegExp(`${num} mein se ${num} (?:ghatao|minus karo|nikalo|kam karo)`, "g"), "$1-$2")
    .replace(new RegExp(`${num} (?:aur|and) ${num} (?:jodo|add karo|add)`, "g"), "$1+$2")
    .replace(new RegExp(`${num} ka ${num} ?(?:%|percent|per cent|pratishat)`, "g"), "($2/100)*$1")
    .replace(new RegExp(`${num} ?(?:%|percent|per cent|pratishat) (?:of|ka)`, "g"), "($1/100)*")
    .replace(new RegExp(`(?:square root|sqrt|root) (?:of )?${num}`, "g"), "($1^0.5)")
    .replace(new RegExp(`${num} ka (?:square root|root)`, "g"), "($1^0.5)")
    .replace(new RegExp(`cube of ${num}`, "g"), "($1^3)").replace(new RegExp(`square of ${num}`, "g"), "($1^2)")
    .replace(/ squared/g, "^2").replace(/ cubed/g, "^3")
    .replace(/(?:raised )?to the power(?: of)?/g, "^")
    .replace(/divided by|\bby\b|÷/g, "/").replace(/multiplied by|\btimes\b|\binto\b|\bguna\b|×|(?<=\d\s*)x(?=\s*\d)/g, "*")
    .replace(/\bplus\b/g, "+").replace(/\bminus\b|−/g, "-").replace(/%|percent/g, "/100");
  const found = s.match(/[\d.+\-*/^()\s]*\d[\d.+\-*/^()\s]*/g);
  return found ? found.sort((a, b) => b.trim().length - a.trim().length)[0].replace(/\s+/g, "").replace(/[.+\-*/^(]+$/, "") : "";
}

export function calculate(text) {
  const source = toSymbols(text);
  if (!/\d.*[+\-*/^]/.test(source)) return null;
  const tokens = source.match(/\d+(?:\.\d+)?|\.\d+|[+\-*/^()]/g) || [];
  let at = 0;
  const peek = () => tokens[at];
  const sum = () => { let v = product(); while (peek() === "+" || peek() === "-") v = tokens[at++] === "+" ? v + product() : v - product(); return v; };
  const product = () => { let v = signed(); while (peek() === "*" || peek() === "/") v = tokens[at++] === "*" ? v * signed() : v / signed(); return v; };
  const signed = () => { if (peek() === "-") { at++; return -signed(); } return power(); };
  const power = () => { const v = value(); if (peek() === "^") { at++; return v ** signed(); } return v; };
  const value = () => {
    const t = tokens[at++];
    if (t === "(") { const v = sum(); if (tokens[at++] !== ")") throw new Error("bracket"); return v; }
    if (t === undefined || !/\d/.test(t)) throw new Error("number");
    return Number(t);
  };
  try {
    const result = sum();
    if (at < tokens.length || Number.isNaN(result)) return null;
    return { result, shown: source.replace(/\*/g, " × ").replace(/\//g, " ÷ ").replace(/\+/g, " + ").replace(/(?<=[\d)])-/g, " − ") };
  } catch { return null; }
}

export const tidy = (n) => (Number.isFinite(n) ? Number(n.toPrecision(10)).toLocaleString("en-IN", { maximumFractionDigits: 4 }) : "not a number (you cannot divide by zero)");

// unit: [kind, size in the base unit, spoken names]
const UNITS = {
  mm: ["length", 0.001, "mm millimetre millimeter"], cm: ["length", 0.01, "cm centimetre centimeter"],
  m: ["length", 1, "m metre meter"], km: ["length", 1000, "km kilometre kilometer"],
  inches: ["length", 0.0254, "inch inche"], feet: ["length", 0.3048, "ft foot feet"], yards: ["length", 0.9144, "yd yard"],
  miles: ["length", 1609.344, "mi mile"],
  mg: ["weight", 1e-6, "mg milligram"], g: ["weight", 0.001, "g gram"], kg: ["weight", 1, "kg kilo kilogram"],
  ounces: ["weight", 0.028349523, "oz ounce"], pounds: ["weight", 0.45359237, "lb lbs pound"], tonnes: ["weight", 1000, "tonne ton"],
  ml: ["volume", 0.001, "ml millilitre milliliter"], litres: ["volume", 1, "l litre liter"],
  cups: ["volume", 0.2365882, "cup"], gallons: ["volume", 3.785412, "gallon"],
  seconds: ["time", 1, "sec second"], minutes: ["time", 60, "min minute"], hours: ["time", 3600, "hr hour"], days: ["time", 86400, "day"],
  weeks: ["time", 604800, "week"],
  kB: ["data", 1e3, "kb kilobyte"], MB: ["data", 1e6, "mb megabyte"], GB: ["data", 1e9, "gb gigabyte"], TB: ["data", 1e12, "tb terabyte"],
  "km/h": ["speed", 1, "kmph kph"], mph: ["speed", 1.609344, "mph"],
  "°C": ["heat", 0, "c celsius centigrade"], "°F": ["heat", 0, "f fahrenheit"],
  USD: ["money", 0, "usd dollar"], INR: ["money", 0, "inr rupee rupaye rupay rupaiya"], EUR: ["money", 0, "eur euro"],
  GBP: ["money", 0, "gbp sterling"], AED: ["money", 0, "aed dirham"], JPY: ["money", 0, "jpy yen"], CAD: ["money", 0, "cad"], AUD: ["money", 0, "aud"],
  DKK: ["money", 0, "dkk krone kroner"],
};
const BY_NAME = Object.fromEntries(Object.entries(UNITS).flatMap(([unit, [, , names]]) => names.split(" ").map((n) => [n, unit])));

// Finds "72 kg" and the unit to turn it into, in any order
export function readConversion(text) {
  const words = text.toLowerCase().replace(/(\d),(?=\d)/g, "$1").replace(/(\d)([a-z])/g, "$1 $2").replace(/pounds? sterling/g, "gbp")
    .match(/\d+(?:\.\d+)?|[a-z]+/g) || [];
  let amount = null, from = null, to = null;
  words.forEach((w, i) => {
    if (/\d/.test(w)) { if (amount === null) amount = Number(w); return; }
    const unit = BY_NAME[w] || BY_NAME[w.replace(/s$/, "")];
    if (!unit || (w.length === 1 && !/\d/.test(words[i - 1] || ""))) return;
    if (!from && (amount === null || /\d/.test(words[i - 1]))) { if (amount !== null || !to) { amount === null ? (to ||= unit) : (from = unit); return; } }
    if (unit !== from) to = unit;
  });
  if (!from && to) {                      // "dollar ka rate", "exchange rate usd to inr"
    const units = words.map((w) => BY_NAME[w] || BY_NAME[w.replace(/s$/, "")]).filter(Boolean);
    [from, to] = [units[0], units.find((u) => u !== units[0])];
    amount = 1;
  }
  if (!from) return null;
  const kind = UNITS[from][0];
  // "20 pounds to rupees" means money
  if (from === "pounds" && to && UNITS[to][0] === "money") from = "GBP";
  if (to === "pounds" && kind === "money") to = "GBP";
  if (!to && kind === "money") to = from === "INR" ? "USD" : "INR";
  if (!to || UNITS[from][0] !== UNITS[to][0]) return { from, to: null };
  return { amount, from, to, kind: UNITS[from][0] };
}

export function convert({ amount, from, to, kind }) {
  if (kind === "heat") return from === to ? amount : from === "°C" ? amount * 9 / 5 + 32 : (amount - 32) * 5 / 9;
  return (amount * UNITS[from][1]) / UNITS[to][1];
}
