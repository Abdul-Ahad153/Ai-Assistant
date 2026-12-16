import { Brain } from "./js/brain.js";
import { Assistant, newMemory } from "./js/assistant.js";
import { SKILLS } from "./js/skills.js";
import { sayLength } from "./js/when.js";

const KEY = "nexus-v1";
const $ = (id) => document.getElementById(id);
const log = $("log"), say = $("say"), mic = $("mic"), cords = $("cords");
let assistant, memory, choosing = null;

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

// --- Memory ---------------------------------------------------------------------

function load() {
  try { return { ...newMemory(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return newMemory(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* storage blocked: keep in memory */ }
  showKept();
}

// --- Voice ------------------------------------------------------------------------

const Listener = window.SpeechRecognition || window.webkitSpeechRecognition;
let listener = null;

function speak(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(text.replace(/[“”]/g, ""));
  line.lang = "en-IN";
  speechSynthesis.speak(line);
}

function listen() {
  if (listener) return listener.stop();
  window.speechSynthesis?.cancel();
  listener = new Listener();
  listener.lang = "en-IN";
  listener.interimResults = true;
  let heard = "";
  listener.onresult = (e) => {
    heard = [...e.results].map((r) => r[0].transcript).join(" ").trim();
    say.value = heard;
  };
  listener.onerror = (e) => {
    const why = { "not-allowed": "The microphone is blocked. Allow it in your browser's site settings, or type instead.",
      "no-speech": "I did not hear anything. Press Speak and try again.",
      network: "Speech recognition needs an internet connection. You can type instead." }[e.error];
    if (why) addReply({ text: why });
  };
  listener.onend = () => {
    listener = null;
    mic.setAttribute("aria-pressed", "false");
    mic.textContent = "Speak";
    if (heard) { say.value = ""; submit(heard, true); }
  };
  mic.setAttribute("aria-pressed", "true");
  mic.textContent = "Listening…";
  listener.start();
}

// --- Conversation -------------------------------------------------------------------

// On a wide screen the conversation scrolls by itself, on a phone the whole page does
function scrollDown() {
  if (log.scrollHeight > log.clientHeight) log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
  else if (log.children.length > 2) log.lastElementChild.scrollIntoView({ block: "end", behavior: "smooth" });
}

function addYou(text) { log.append(el("p", { class: "you-said" }, text)); scrollDown(); }

function addReply(reply, step) {
  const node = el("div", { class: "reply" },
    el("p", {}, reply.text),
    reply.links?.length && el("p", { class: "links" }, reply.links.map(([name, url]) => el("a", { href: url, target: "_blank", rel: "noopener" }, name))),
    step?.skill === null && el("div", { class: "options" }, step.ranked.slice(0, 3).map(({ skill }) =>
      el("button", { type: "button", onclick: () => correct(node, step.said, skill) }, SKILLS[skill].label)),
      el("button", { type: "button", class: "quiet", onclick: () => startChoosing(node, step.said) }, "Something else")),
    step?.skill && el("p", { class: "how" },
      [SKILLS[step.skill].label, reply.source].filter(Boolean).join(" · "),
      step.ranked.length > 1 && ` · ${Math.round(step.ranked[0].p * 100)}% sure`,
      el("button", { type: "button", class: "quiet", onclick: () => startChoosing(node, step.said) }, "Wrong skill?")));
  log.append(node);
  scrollDown();
  return node;
}

function openTab(url) {
  const tab = window.open(url, "_blank");
  if (tab) tab.opener = null;
  return Boolean(tab);
}

function show(step) {
  const { reply } = step;
  if (reply.open && !openTab(reply.open)) reply.text += " Your browser blocked the new tab, so use the link.";
  return addReply(reply, step);
}

async function submit(text, spoken = false) {
  stopChoosing();
  addYou(text);
  document.body.classList.add("busy");
  const steps = await assistant.handle(text);
  document.body.classList.remove("busy");
  light(steps);
  steps.forEach(show);
  save();
  if (spoken || $("voice").checked) speak(steps.map((s) => s.reply.quiet || s.reply.text).join(" "));
}

// --- Corrections ----------------------------------------------------------------------

async function correct(node, said, skill) {
  stopChoosing();
  const step = await assistant.correct(said, skill);
  node.classList.add("replaced");
  node.querySelectorAll("button").forEach((b) => b.remove());
  light([step]);
  show(step);
  log.append(el("p", { class: "note" }, `Noted. I will send sentences like that to ${SKILLS[skill].label}.`));
  scrollDown();
  save();
}

// On a phone the help sits under the board and may be scrolled away
function showAbout() {
  if (matchMedia("(max-width: 56rem)").matches) $("about").scrollIntoView({ block: "start", behavior: "smooth" });
}

function startChoosing(node, said) {
  choosing = { node, said };
  document.body.classList.add("choosing");
  $("about").replaceChildren(el("p", {}, "Press the socket that should have handled ", el("b", {}, `“${said}”`), ". "),
    el("button", { type: "button", class: "quiet", onclick: stopChoosing }, "Never mind"));
  showAbout();
}
function stopChoosing() {
  if (!choosing) return;
  choosing = null;
  document.body.classList.remove("choosing");
  $("about").replaceChildren();
}

// --- Switchboard ------------------------------------------------------------------------

const COLORS = ["var(--red)", "var(--blue)", "var(--green)"];

function buildBoard() {
  $("sockets").append(...Object.entries(SKILLS).map(([skill, { label }]) =>
    el("button", { type: "button", class: "socket", "data-skill": skill, onclick: () => pressSocket(skill) }, label, el("i", { class: "jack" }))));
}

function pressSocket(skill) {
  if (choosing) return correct(choosing.node, choosing.said, skill);
  const { label, about, examples } = SKILLS[skill];
  $("about").replaceChildren(el("p", {}, el("b", {}, label), `: ${about}. Try:`),
    el("div", { class: "options" }, examples.map((example) =>
      el("button", { type: "button", onclick: () => { say.value = example; say.focus(); } }, example))));
  showAbout();
}

// Plug a cord from You into each skill that answered. If unsure, hang thin cords to the candidates.
let plugged = [];
function light(steps) {
  const ranked = steps[0].ranked;
  document.querySelectorAll(".socket").forEach((s) => {
    const p = ranked.find((r) => r.skill === s.dataset.skill)?.p || 0;
    s.style.setProperty("--glow", `${Math.round(Math.min(1, p) * 100)}%`);
  });
  plugged = steps.flatMap((s) => (s.skill ? [{ skill: s.skill }] : s.ranked.slice(0, 3).map((r) => ({ skill: r.skill, maybe: true }))));
  drawCords(true);
}

function drawCords(animate) {
  const box = $("board").getBoundingClientRect();
  const middle = (node) => { const r = node.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; };
  const [x0, y0] = middle($("you"));
  cords.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  cords.replaceChildren(...plugged.map(({ skill, maybe }, i) => {
    const [x, y] = middle(document.querySelector(`[data-skill="${skill}"] .jack`));
    const bow = Math.abs(x - x0) < 30 ? 70 + i * 16 : 0;   // a cord hanging straight down would hide the labels below it
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", `M${x} ${y} C${x + bow} ${y + 34 + (y0 - y) * 0.55}, ${x0 + bow + (x - x0) * 0.25} ${y0 - 10}, ${x0} ${y0}`);
    path.setAttribute("pathLength", "1");
    path.style.stroke = COLORS[i % COLORS.length];
    path.setAttribute("class", [maybe ? "maybe" : "", animate ? "plug" : ""].join(" ").trim());
    return path;
  }));
  document.querySelectorAll(".socket").forEach((s) => s.classList.toggle("on", plugged.some((p) => p.skill === s.dataset.skill && !p.maybe)));
}

// --- Timers, list and taught commands ------------------------------------------------------

function showKept() {
  const parts = [];
  if (memory.timers.length) {
    parts.push(el("h2", {}, "Timers"), el("ul", {}, memory.timers.map((t) => el("li", {},
      el("b", { "data-due": t.due }, ""), el("span", {}, t.task || "Timer"),
      el("button", { type: "button", class: "quiet", "aria-label": `Cancel ${t.task || "timer"}`, onclick: () => { memory.timers = memory.timers.filter((x) => x !== t); save(); } }, "Cancel")))));
  }
  if (memory.list.length) {
    parts.push(el("h2", {}, "List"), el("ul", {}, memory.list.map((t) => el("li", {},
      el("label", { class: t.done ? "done" : "" }, el("input", { type: "checkbox", checked: t.done, onchange: () => { memory.list = memory.list.map((x) => (x === t ? { ...x, done: !x.done } : x)); save(); } }), t.text),
      el("button", { type: "button", class: "quiet", "aria-label": `Remove ${t.text}`, onclick: () => { memory.list = memory.list.filter((x) => x !== t); save(); } }, "Remove")))));
  }
  if (memory.routines.length) {
    parts.push(el("h2", {}, "Taught by you"), el("ul", {}, memory.routines.map((r) => el("li", {},
      el("button", { type: "button", class: "run", onclick: () => submit(r.name) }, r.name), el("span", {}, r.steps),
      el("button", { type: "button", class: "quiet", "aria-label": `Forget ${r.name}`, onclick: () => { memory.routines = memory.routines.filter((x) => x !== r); save(); } }, "Forget")))));
  }
  $("kept").replaceChildren(...parts);
  tick();
}

const short = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:` : `${Math.floor(s / 60)}:`) + String(Math.floor(s % 60)).padStart(2, "0");

let sound;
function ring() {
  try {
    sound ||= new AudioContext();
    [0, 0.25, 0.5, 1, 1.25, 1.5].forEach((at) => {
      const tone = sound.createOscillator(), volume = sound.createGain();
      tone.frequency.value = 880;
      volume.gain.setValueAtTime(0.2, sound.currentTime + at);
      volume.gain.exponentialRampToValueAtTime(0.001, sound.currentTime + at + 0.2);
      tone.connect(volume).connect(sound.destination);
      tone.start(sound.currentTime + at);
      tone.stop(sound.currentTime + at + 0.2);
    });
  } catch { /* no sound available: the message still shows */ }
}

function tick() {
  const now = Date.now();
  const due = memory.timers.filter((t) => t.due <= now);
  if (due.length) {
    memory.timers = memory.timers.filter((t) => t.due > now);
    ring();
    for (const t of due) {
      const late = (now - t.due) / 1000;
      const text = `${t.task ? `Time to ${t.task}.` : "Time is up."}${late > 90 ? ` This was due ${sayLength(Math.round(late / 60) * 60)} ago, while the page was closed.` : ""}`;
      addReply({ text });
      setTimeout(() => speak(text), 1800);
    }
    document.title = "Time is up · NEXUS";
    save();
    return;
  }
  document.querySelectorAll("[data-due]").forEach((n) => { n.textContent = short(Math.max(0, (n.dataset.due - now) / 1000)); });
}

// --- Start -----------------------------------------------------------------------------------

$("ask").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = say.value.trim();
  if (!text) return say.focus();
  say.value = "";
  submit(text);
});
mic.addEventListener("click", () => (Listener ? listen() : addReply({ text: "This browser cannot listen. Chrome and Edge can. Typing works everywhere." })));
$("voice").addEventListener("change", (e) => { if (!e.target.checked) window.speechSynthesis?.cancel(); });
addEventListener("resize", () => drawCords(false));
addEventListener("focus", () => { document.title = "NEXUS, a voice assistant you can teach"; });

buildBoard();
try {
  const response = await fetch("data/model.json");
  if (!response.ok) throw new Error(response.status);
  memory = load();
  assistant = new Assistant(new Brain(await response.json(), memory.lessons), memory);
  addReply({ text: `${memory.name ? `Hello ${memory.name}. ` : "Hello. "}Type or speak in English or Hinglish. A cord shows which skill picked up your request, and if it is the wrong one you can move it.` });
  log.append(el("div", { class: "options first" }, ["kal hyderabad mein baarish hogi?", "18 percent of 2400", "remind me to drink water in 20 minutes", "when I say study mode, play lofi and set a timer for 25 minutes"].map((t) =>
    el("button", { type: "button", onclick: () => submit(t) }, t))));
  showKept();
  setInterval(tick, 500);
  document.fonts.ready.then(() => drawCords(false));
} catch (error) {
  console.error(error);
  addReply({ text: "NEXUS could not load its model. Refresh the page. If you opened the file directly, start a local server first (see the README)." });
}
