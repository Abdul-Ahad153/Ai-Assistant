// What each skill does. Every skill gets the sentence and the assistant's memory,
// and returns { text, links?, open?, options? }.
import { calculate, convert, readConversion, tidy } from "./maths.js";
import { readClock, readDay, readLength, sayLength } from "./when.js";

export const SKILLS = {
  open: { label: "Open", about: "Opens websites", examples: ["open github", "whatsapp kholo"] },
  youtube: { label: "Play", about: "Finds music and videos on YouTube", examples: ["play lofi music", "arijit singh ke gaane chalao"] },
  search: { label: "Search", about: "Searches Google", examples: ["search for data analyst jobs", "biryani recipe dhundo"] },
  facts: { label: "Facts", about: "Looks things up on Wikipedia", examples: ["who is apj abdul kalam", "black holes kya hai"] },
  define: { label: "Words", about: "Explains English words", examples: ["define resilient", "candid ka matlab"] },
  weather: { label: "Weather", about: "Today's and tomorrow's forecast", examples: ["weather in hyderabad", "kal delhi mein baarish hogi"] },
  clock: { label: "Clock", about: "Time, date and countdowns", examples: ["time in london", "days until 25 december"] },
  timer: { label: "Timer", about: "Timers and reminders", examples: ["remind me to drink water in 20 minutes", "5 minute ka timer lagao"] },
  list: { label: "List", about: "Your to-do list", examples: ["add buy milk to my list", "meri list dikhao"] },
  maths: { label: "Maths", about: "Does sums", examples: ["18 percent of 2400", "45 guna 6"] },
  convert: { label: "Convert", about: "Units and currency", examples: ["100 dollars in rupees", "72 kg in pounds"] },
  joke: { label: "Jokes", about: "Tells a joke", examples: ["tell me a joke", "ek joke sunao"] },
  chance: { label: "Chance", about: "Coins, dice, choices, passwords", examples: ["flip a coin", "pizza or burger"] },
  teach: { label: "Teach", about: "Learns your own commands", examples: ["when I say study mode, play lofi and set a timer for 25 minutes"] },
  chat: { label: "Chat", about: "Says hello and remembers your name", examples: ["my name is Abdul", "what can you do"] },
};

const SITES = {
  google: "google.com", youtube: "youtube.com", gmail: "mail.google.com", facebook: "facebook.com", instagram: "instagram.com", insta: "instagram.com",
  whatsapp: "web.whatsapp.com", twitter: "x.com", linkedin: "linkedin.com", github: "github.com", netflix: "netflix.com", amazon: "amazon.in",
  flipkart: "flipkart.com", spotify: "open.spotify.com", reddit: "reddit.com", chatgpt: "chatgpt.com", claude: "claude.ai", gemini: "gemini.google.com",
  maps: "maps.google.com", drive: "drive.google.com", calendar: "calendar.google.com", hotstar: "hotstar.com", zomato: "zomato.com", swiggy: "swiggy.com",
  wikipedia: "wikipedia.org", "stack overflow": "stackoverflow.com", stackoverflow: "stackoverflow.com", canva: "canva.com", notion: "notion.so",
  telegram: "web.telegram.org", irctc: "irctc.co.in", pinterest: "pinterest.com", quora: "quora.com", discord: "discord.com", leetcode: "leetcode.com",
  kaggle: "kaggle.com", netlify: "netlify.com", naukri: "naukri.com", "prime video": "primevideo.com", myntra: "myntra.com", paytm: "paytm.com",
  medium: "medium.com", outlook: "outlook.com", twitch: "twitch.tv", colab: "colab.research.google.com", "hugging face": "huggingface.co",
};

const JOKES = [
  "I told my code to take a break. Now it will not leave the loop.",
  "My to-do list and I have an understanding. I ignore it, and it grows.",
  "Why was the function sad? Nobody ever called.",
  "The Wi-Fi went down for five minutes, so I talked to my family. They seem like nice people.",
  "I have a joke about recursion, but first, I have a joke about recursion.",
  "Mummy said the computer was slow because of my games. She had 94 tabs of recipes open.",
  "My password is the last eight digits of pi. Good luck.",
  "Engineering taught me patience. Mostly while waiting for npm install.",
  "I asked the gym trainer which machine would impress people. He pointed to the ATM.",
  "Parallel lines have so much in common. It is a shame they will never meet.",
];

const pick = (items) => items[Math.floor(Math.random() * items.length)];
const trim = (s) => s.replace(/^[\s,.:;-]+|[\s,.:;!?-]+$/g, "").replace(/\s+/g, " ");
const strip = (text, ...patterns) => trim(patterns.reduce((s, p) => s.replace(p, " "), ` ${text} `));
const POLITE = /\b(?:please|plz|pls|can you|could you|for me|bhai|yaar|zara|jaldi|hey nexus|nexus|abhi)\b/gi;
const titled = (s) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());

async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(9000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json();
}

const google = (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;

export function findSite(text) {
  const s = text.toLowerCase();
  const address = s.match(/\b(?:[a-z0-9-]+\.)+(?:com|in|org|net|io|dev|app|ai|co|edu|gov|me|tv)(?:\.[a-z]{2})?\b/);
  if (address) return { name: address[0], url: `https://${address[0]}` };
  const name = Object.keys(SITES).sort((a, b) => b.length - a.length).find((k) => new RegExp(`\\b${k}\\b`).test(s));
  return name ? { name: titled(name).replace("Youtube", "YouTube").replace("Github", "GitHub"), url: `https://${SITES[name]}` } : null;
}

// "weather in hyderabad tomorrow" -> "hyderabad"
export function findPlace(text) {
  const s = strip(text.toLowerCase(), POLITE, /[?!.,]/g);
  const before = s.match(/^(?:kal |aaj )?([a-z ]+?) (?:mein|me|ka|ki|ke)\b/);
  const after = s.match(/\b(?:in|at|for|about|of)\s+([a-z ]+)$/);
  const left = (after ? after[1] : before ? before[1] : s)
    .replace(/\b(what'?s?|whats|is|the|weather|forecast|temperature|time|local|current|today|tomorrow|now|right|this week|tonight|like|going|to|it|will|rain(?:ing)?|how|hot|cold|sunny|outside|do|does|i|need|an?|umbrella|jacket|should|carry|and|what about|about|in|aur|aaj|kal|mausam|kaisa|hai|batao|baarish|hogi|kya|garmi|thand|kitni|kitne|baje|hain|tell|me|check|show|date|day|week|be|looking)\b/g, " ");
  return trim(left);
}

async function locate(name) {
  const found = await get(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(name)}`);
  const p = found?.results?.[0];
  return p ? { name: p.name, country: p.country || "", lat: p.latitude, lon: p.longitude, zone: p.timezone } : null;
}

const SKY = [[0, "clear sky"], [2, "partly cloudy"], [3, "cloudy"], [48, "fog"], [57, "drizzle"], [67, "rain"], [77, "snow"], [82, "rain showers"], [86, "snow showers"], [99, "thunderstorms"]];
const sky = (code) => SKY.find(([max]) => code <= max)[1];

export const actions = {
  open({ text }) {
    const site = findSite(text);
    if (site) return { text: `Opening ${site.name}.`, open: site.url, links: [[`Open ${site.name}`, site.url]] };
    const name = strip(text, POLITE, /\b(open up|open|launch|start|visit|go to|take me to|show me|bring up|kholna|kholo|khol do|khol de|khol|chalu karo|karo|kar do|website|the|na)\b/gi);
    return { text: name ? `I do not have an address for ${name}. Here is a search for it.` : "Which website should I open?", links: name ? [[`Search for ${name}`, google(name)]] : [] };
  },

  youtube({ text }) {
    const what = strip(text, POLITE, /\b(search youtube for|on youtube|youtube (?:pe|par)|i want to (?:listen to|watch|hear)|i feel like (?:hearing|watching)|put on|put|show me videos of|play karo|play|watch|find|chalao|chala do|bajao|baja do|laga do|lagao|laga|sunao|suna do|sunna hai|dikhao|video|koi|ek)\b/gi)
      .replace(/ (?:on|ke|ka)$/i, "") || "music mix";
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(what)}`;
    return { text: `Looking for ${what} on YouTube.`, open: url, links: [["Open YouTube", url]] };
  },

  search({ text }) {
    const what = strip(text, POLITE, /\b(search the web for|web search|search online|search for|search karo|google karo|google pe|on google|look up|look for|find me|find|search|google|online|dhundo|dhoondo|khojo|ke baare mein)\b/gi) || text;
    return { text: `Searching Google for ${what}.`, open: google(what), links: [["See the results", google(what)]] };
  },

  async facts({ text }) {
    const what = strip(text, POLITE, /\b(who|what|where) (?:is|are|was|were)\b|\bwho's\b|\bwhat's\b|\b(tell me (?:something )?about|information about|i want to know about|give me facts on|do you know about|what do you know about|describe|explain|wikipedia|history of|to me)\b/gi,
      /\b(ke baare mein (?:batao|bata|bolo)?|kaun (?:hai|hain|tha|the|thi)|kya (?:hai|hain|hota hai|hoti hai)|samjhao|batao)\b/gi) || text;
    const data = await get(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1&gsrsearch=${encodeURIComponent(what)}&prop=extracts%7Cinfo&exintro=1&explaintext=1&exsentences=2&inprop=url&redirects=1`);
    const page = Object.values(data?.query?.pages || {})[0];
    if (!page?.extract) return { text: `Wikipedia has nothing clear on ${what}.`, links: [["Search Google", google(what)]] };
    return { text: page.extract.replace(/\s*\([^)]*\)/g, "").trim(), links: [[`${page.title} on Wikipedia`, page.fullurl]], source: "Wikipedia" };
  },

  async define({ text }) {
    const word = strip(text.toLowerCase(), POLITE, /\b(what's|what is|what does|the|meaning|definition|define|dictionary|synonyms?|another word|explain|word|mean|means|what|of|for|give|me|in english|english|ka|ki|kya|hai|hota|matlab|batao)\b/g).split(" ")[0];
    if (!word) return { text: "Which word should I explain?" };
    const data = await get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
    if (!data) return { text: `I could not find ${word} in the dictionary.`, links: [["Search Google", google(`${word} meaning`)]] };
    // The sense with the most definitions is usually the main one
    const meaning = data[0].meanings.reduce((a, b) => (b.definitions.length > a.definitions.length ? b : a));
    const same = [...new Set(data[0].meanings.flatMap((m) => [...m.synonyms, ...m.definitions.flatMap((d) => d.synonyms || [])]))].slice(0, 4);
    return { text: `${titled(word)} (${meaning.partOfSpeech}): ${meaning.definitions[0].definition}${same.length ? ` Similar words: ${same.join(", ")}.` : ""}`, source: "dictionaryapi.dev" };
  },

  async weather({ text, memory }) {
    const name = findPlace(text);
    const place = name ? await locate(name) : memory.place;
    if (name && !place) return { text: `I could not find a place called ${titled(name)}.` };
    if (!place) return { text: "Which city? Tell me once, for example “weather in Hyderabad”, and I will remember it." };
    memory.place = place;
    const data = await get(`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,apparent_temperature,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=2&timezone=auto`);
    const tomorrow = /\b(tomorrow|kal)\b/i.test(text);
    const i = tomorrow ? 1 : 0;
    const d = data.daily;
    const range = `${Math.round(d.temperature_2m_min[i])} to ${Math.round(d.temperature_2m_max[i])}°C`;
    const chance = d.precipitation_probability_max[i];
    const rain = chance >= 50 ? ` Take an umbrella, the chance of rain is ${chance}%.` : ` Chance of rain: ${chance}%.`;
    return { source: "Open-Meteo", text: tomorrow ? `Tomorrow in ${place.name}: ${sky(d.weather_code[1])}, ${range}.${rain}`
      : `${place.name} is ${Math.round(data.current.temperature_2m)}°C now, ${sky(data.current.weather_code)}. Today: ${range}.${rain}` };
  },

  async clock({ text }) {
    const now = new Date();
    const s = text.toLowerCase();
    if (/\b(until|till|left|baaki|when is|kab|how long)\b/.test(s)) {
      const found = readDay(s, now);
      if (!found) return { text: "I can count down to a fixed date, such as “days until 25 December”. Festival dates that move each year are beyond me." };
      const date = found.date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      return { text: found.days === 0 ? `That is today, ${date}.` : `${found.days} ${found.days === 1 ? "day" : "days"} to go. It falls on ${date}.` };
    }
    const wantsDate = /\b(date|day|tarikh|din|today|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/.test(s);
    const name = wantsDate ? "" : findPlace(s.replace(/\b(got|have you|samay)\b/g, " "));
    if (name) {
      const place = await locate(name);
      if (!place) return { text: `I could not find a place called ${titled(name)}.` };
      return { text: `It is ${now.toLocaleString("en-IN", { timeZone: place.zone, hour: "numeric", minute: "2-digit", weekday: "long" })} in ${place.name}${place.country ? `, ${place.country}` : ""}.` };
    }
    return { text: wantsDate ? `Today is ${now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.`
      : `It is ${now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.` };
  },

  timer({ text, memory }) {
    const s = text.toLowerCase();
    if (/\b(cancel|stop|delete|remove|clear|band karo|hatao|off)\b/.test(s) && !readLength(s)) {
      const n = memory.timers.length;
      memory.timers = [];
      return { text: n ? `Cancelled ${n === 1 ? "your timer" : `all ${n} timers`}.` : "No timers are running." };
    }
    if (/\b(left|bacha|remaining)\b/.test(s)) {
      const next = [...memory.timers].sort((a, b) => a.due - b.due)[0];
      return { text: next ? `${sayLength(Math.max(0, (next.due - Date.now()) / 1000))} left${next.task ? ` until “${next.task}”` : ""}.` : "No timers are running." };
    }
    const length = readLength(s);
    const at = length ? null : readClock(s);
    if (!length && !at) return { text: "For how long? Try “timer for 10 minutes” or “remind me at 6 pm to call home”." };
    const due = length ? Date.now() + length * 1000 : at.getTime();
    const task = strip(text, POLITE, /\b(?:in|after|for)?\s*(?:\d+(?:\.\d+)?)[\s-]*(?:hours?|hrs?|minutes?|mins?|seconds?|secs?|ghante|ghanta)\b/gi, /\b(?:half an hour|an hour|a minute|aadha ghanta|aadhe ghante)\b/gi,
      /\b(?:at|for)?\s*\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|o'?clock|baje)/gi, /\bat \d{1,2}(?::\d{2})?\b|\b\d{1,2}:\d{2}\b/g,
      /\b(set|start|a|an|the|timer|alarm|reminder|remind me to|remind me|ping me|wake me up|wake me|count ?down|give me|lagao|laga do|lagana|yaad dilana|yaad dila dena|yaad dila do|baad|ka|ke|kal|tomorrow|subah|shaam|raat|uthana|utha dena|in|after|every)\b/gi).replace(/^to /i, "");
    memory.timers = [...memory.timers, { due, task }].slice(-12);
    const when = length ? `in ${sayLength(length)}` : `at ${at.toLocaleString("en-IN", { hour: "numeric", minute: "2-digit", ...(at.getDate() !== new Date().getDate() && { weekday: "long" }) })}`;
    return { text: `${task ? `I will remind you to ${task}` : "Timer set. It rings"} ${when}. Keep this page open.` };
  },

  list({ text, memory }) {
    const s = text.toLowerCase();
    const item = strip(text, POLITE, /\b(add|put|note down|jot down|write down|new task|i need to|i finished|mark|tick off|remove|delete|likh lo|likho|note karo|daalo|daal do|hatao|ho gaya|ho gayi|as done|is done|add karo|add a task|task)\b/gi,
      /\b(?:to|on|from|in)?\s*(?:my|the|meri)?\s*(?:shopping |to[- ]?do )?list(?: mein| se| me)?\b/gi);
    const find = () => memory.list.find((t) => item && (t.text.toLowerCase().includes(item.toLowerCase()) || item.toLowerCase().includes(t.text.toLowerCase())));
    if (/\b(clear|empty|saaf|delete everything)\b/.test(s)) {
      const n = memory.list.length;
      memory.list = [];
      return { text: n ? `Cleared ${n} ${n === 1 ? "item" : "items"}.` : "Your list is already empty." };
    }
    if (/\b(done|finished|tick off|ho gay[ai]|complete[d]?)\b/.test(s)) {
      const t = find();
      if (!t) return { text: `I cannot see “${item}” on your list.` };
      memory.list = memory.list.map((x) => (x === t ? { ...x, done: true } : x));
      return { text: `Done: ${t.text}.` };
    }
    if (/\b(remove|delete|hatao)\b/.test(s)) {
      const t = find();
      if (!t) return { text: `I cannot see “${item}” on your list.` };
      memory.list = memory.list.filter((x) => x !== t);
      return { text: `Removed ${t.text}.` };
    }
    if (/\b(show|what|what's|dikhao|read|kya karna|my tasks|left)\b/.test(s) || !item) {
      const open = memory.list.filter((t) => !t.done);
      return { text: open.length ? `You have ${open.length} to do: ${open.map((t) => t.text).join(", ")}.` : "Nothing left on your list." };
    }
    memory.list = [...memory.list, { text: item, done: false }];
    return { text: `Added ${item}.` };
  },

  maths({ text }) {
    const answer = calculate(text);
    return { text: answer ? `${answer.shown} = ${tidy(answer.result)}` : "Type the sum and I will work it out, for example “18 percent of 2400”." };
  },

  async convert({ text }) {
    const q = readConversion(text);
    if (!q) return { text: "Tell me the amount and both units, for example “72 kg in pounds”." };
    if (!q.to) return { text: `What should I turn ${q.from} into?` };
    if (q.kind === "money") {
      if (q.from === q.to) return { text: `${tidy(q.amount)} ${q.from} is the same either way.` };
      let data;
      try {
        data = await get(`https://api.frankfurter.dev/v1/latest?base=${q.from}&symbols=${q.to}`);
      } catch { data = null; }
      if (!data) return { text: `I have no rate for ${q.from} to ${q.to}.`, links: [["Check on Google", google(`${q.amount} ${q.from} to ${q.to}`)]] };
      const rate = data.rates[q.to];
      const date = new Date(data.date).toLocaleDateString("en-IN", { day: "numeric", month: "long" });
      return { text: `${tidy(q.amount)} ${q.from} is about ${(q.amount * rate).toLocaleString("en-IN", { maximumFractionDigits: 2 })} ${q.to}, at the ${date} rate.`, source: "European Central Bank rates, via Frankfurter" };
    }
    return { text: `${tidy(q.amount)} ${q.from} is ${tidy(Number(convert(q).toPrecision(6)))} ${q.to}.` };
  },

  joke: ({ memory }) => {
    const fresh = JOKES.filter((j) => j !== memory.lastJoke);
    memory.lastJoke = pick(fresh);
    return { text: memory.lastJoke };
  },

  chance({ text }) {
    const s = text.toLowerCase();
    if (/password/.test(s)) {
      const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*?";
      const limit = 256 - (256 % letters.length);       // avoids favouring the first letters
      let out = "";
      while (out.length < 16) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < limit && out.length < 16) out += letters[b % letters.length];
      return { text: out, quiet: "Here is a new password.", source: "Made on your device and not saved" };
    }
    if (/\b(dice|die|paasa)\b/.test(s)) {
      const rolls = Array.from({ length: /\b(two|2|do)\b/.test(s) ? 2 : 1 }, () => 1 + Math.floor(Math.random() * 6));
      return { text: rolls.length > 1 ? `You rolled ${rolls.join(" and ")}, ${rolls[0] + rolls[1]} in total.` : `You rolled ${rolls[0]}.` };
    }
    const [a, b] = (s.match(/\d+/g) || []).map(Number);
    if (b !== undefined || /\b(number)\b/.test(s)) {
      const [low, high] = b === undefined ? [1, a || 100] : [Math.min(a, b), Math.max(a, b)];
      return { text: `${low + Math.floor(Math.random() * (high - low + 1))}`, source: `A number from ${low} to ${high}` };
    }
    const choices = strip(text, POLITE, /\b(choose|pick|select|decide|should i|one|between)\b/gi).split(/\s+(?:or|ya)\s+|(?<=between.*)\s+and\s+/i).map(trim).filter(Boolean);
    if (/\bbetween\b/i.test(text) && choices.length === 1) choices.splice(0, 1, ...choices[0].split(/\s+and\s+/i));
    if (choices.length > 1 && !/\b(heads|coin|toss|sikka)\b/.test(s)) return { text: `Go with ${pick(choices)}.` };
    return { text: pick(["Heads.", "Tails."]) };
  },

  teach({ text, memory }) {
    const made = text.match(/^(?:when(?:ever)? i say|if i say|jab (?:bhi )?main (?:bolu|bolun|kahu|kahun))\s+(.+)$/i);
    if (made) {
      const parts = made[1].match(/^["“']?(.+?)["”']?\s*(?:,|\b(?:to|toh|then)\b)\s*(.+)$/i)
        || made[1].match(/^(.+?)\s+((?:open|play|set|start|search|remind|add|tell|show|launch|what|weather)\b.+)$/i);
      if (!parts) return { text: "Tell me what to do as well: “when I say study mode, play lofi and set a timer for 25 minutes”." };
      const name = trim(parts[1]).toLowerCase();
      const steps = trim(parts[2]);
      memory.routines = [...memory.routines.filter((r) => r.name !== name), { name, steps }];
      return { text: `Learned it. Say “${name}” and I will: ${steps}.` };
    }
    if (/\b(forget|delete|remove|bhool|hatao)\b/i.test(text)) {
      const r = memory.routines.find((x) => text.toLowerCase().includes(x.name));
      if (!r) return { text: "I do not know a command with that name." };
      memory.routines = memory.routines.filter((x) => x !== r);
      return { text: `Forgotten: ${r.name}.` };
    }
    if (/\b(show|what|dikhao|meri|my)\b/i.test(text) && memory.routines.length) return { text: `You taught me: ${memory.routines.map((r) => r.name).join(", ")}.` };
    return { text: "Teach me like this: “when I say study mode, play lofi and set a timer for 25 minutes”." };
  },

  chat({ text, memory }) {
    const s = text.toLowerCase();
    const named = text.match(/\b(?:my name is|call me|i am called)\s+([a-z]+(?: [a-z]+)?)/i) || text.match(/\bmera naam\s+([a-z]+(?: [a-z]+)?)\s+hai/i);
    if (named && !/^kya/i.test(named[1])) {
      memory.name = titled(named[1].toLowerCase());
      return { text: `Nice to meet you, ${memory.name}. I will remember that.` };
    }
    const you = memory.name ? `, ${memory.name}` : "";
    if (/my name|mera naam/.test(s)) return { text: memory.name ? `You are ${memory.name}.` : "You have not told me yet. Say “my name is…”." };
    if (/what (?:all )?can you|help|kya kya|skills/.test(s)) return { text: "Fifteen things, one for each socket on the board. Press any socket to see what to say." };
    if (/who (?:are|made|built)|your name|kaun ho|tumhara naam|banaya|robot|real/.test(s)) return { text: "I am NEXUS, a small assistant built by Abdul Ahad. I sort what you say into skills with a model that runs inside your browser." };
    if (/thank|shukriya|dhanyavaad/.test(s)) return { text: `Any time${you}.` };
    if (/bye|alvida|later|good night/.test(s)) return { text: `Bye${you}. Your list and commands will be here.` };
    if (/how are|kaise|kaisa|haal|what's up|chal raha/.test(s)) return { text: "All lines are clear. What do you need?" };
    if (/\b(hi|hello|hey|namaste|salaam|assalam\w*|good \w+)\b/.test(s)) {
      const hour = new Date().getHours();
      return { text: `Good ${hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}${you}. What do you need?` };
    }
    if (/awesome|great|love|smart|well done|nice|badhiya|mast/.test(s)) return { text: `Thank you${you}.` };
    return { text: "I am better at jobs than small talk. Press a socket to see what I can do." };
  },
};
