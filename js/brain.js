// Works out which skill a sentence needs. Runs the trained model in the browser and
// remembers the viewer's own corrections.

// Must match features() in ml/train.py
export function features(text) {
  const clean = text.toLowerCase().replace(/(\d)([a-z%])/g, "$1 $2").replace(/\d+(?:[.:]\d+)*/g, "0").replaceAll("’", "'");
  const words = clean.match(/[a-z']+|0|[+\-*/^%().]/g) || [];
  const out = new Set(words.map((w) => `w:${w}`));
  const padded = ["^", ...words, "$"];
  for (let i = 0; i < padded.length - 1; i++) out.add(`p:${padded[i]} ${padded[i + 1]}`);
  for (const w of words) {
    if (w.length > 2) for (let i = 0; i < w.length; i++) out.add(`c:${`<${w}>`.slice(i, i + 3)}`);
  }
  return out;
}

function likeness(a, b) {
  let shared = 0;
  for (const f of a) if (b.has(f)) shared++;
  return shared / Math.sqrt(a.size * b.size || 1);
}

export class Brain {
  // lessons: [{ text, skill }], sentences the viewer has corrected
  constructor(model, lessons = []) {
    this.model = model;
    this.lessons = lessons;
  }

  // Every skill with its probability, most likely first
  think(text) {
    const { skills, bias, weights } = this.model;
    const found = features(text);
    const known = [...found].filter((f) => weights[f]);
    const score = [...bias];
    for (const f of known) for (const [j, w] of weights[f]) score[j] += w / Math.sqrt(known.length);
    const top = Math.max(...score);
    const exp = score.map((s) => Math.exp(s - top));
    const sum = exp.reduce((a, b) => a + b, 0);
    const ranked = skills.map((skill, i) => ({ skill, p: exp[i] / sum }));

    // A close match with something you corrected beats the model
    let best = null;
    for (const lesson of this.lessons) {
      const like = likeness(found, features(lesson.text));
      if (like > 0.7 && (!best || like > best.like)) best = { like, skill: lesson.skill };
    }
    if (best) for (const r of ranked) r.p = r.skill === best.skill ? best.like + (1 - best.like) * r.p : (1 - best.like) * r.p;
    return ranked.sort((a, b) => b.p - a.p);
  }

  learn(text, skill) {
    this.lessons = [{ text, skill }, ...this.lessons.filter((l) => l.text !== text)].slice(0, 200);
  }

  // "open youtube and set a timer for 5 minutes" is two requests, but "play tom and jerry" is one.
  // Only split when both halves clearly ask for different things.
  split(text) {
    const parts = text.split(/\s*(?:,\s*)?\b(?:and then|and|then|aur phir|aur|phir)\b\s*/i).filter(Boolean);
    if (parts.length < 2) return [text];
    const guesses = parts.map((p) => this.think(p)[0]);
    const clear = guesses.every((g) => g.p >= 0.55) && guesses.every((g, i) => !i || g.skill !== guesses[i - 1].skill);
    return clear ? parts : [text];
  }
}
