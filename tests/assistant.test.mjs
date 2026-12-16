// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Brain } from "../js/brain.js";
import { Assistant, newMemory } from "../js/assistant.js";
import { calculate, convert, readConversion } from "../js/maths.js";
import { readClock, readDay, readLength } from "../js/when.js";
import { SKILLS, actions, findPlace, findSite } from "../js/skills.js";

const model = JSON.parse(readFileSync(new URL("../data/model.json", import.meta.url)));
const make = () => new Assistant(new Brain(model), newMemory());
const skillOf = (text) => new Brain(model).think(text)[0].skill;

test("every skill in the model has a label and an action", () => {
  assert.deepEqual([...model.skills].sort(), Object.keys(SKILLS).sort());
  assert.deepEqual(Object.keys(actions).sort(), Object.keys(SKILLS).sort());
});

test("understands English and Hinglish", () => {
  for (const [text, skill] of [["launch discord", "open"], ["thoda sufi music chala do", "youtube"], ["subah 6 baje utha dena", "timer"],
    ["jaipur mein garmi kitni hai", "weather"], ["lucid ka matlab batao", "define"], ["who was alan turing", "facts"], ["crack a joke", "joke"]]) {
    assert.equal(skillOf(text), skill, text);
  }
});

test("the examples shown on the board reach their own skill", () => {
  const a = make();
  for (const [skill, { examples }] of Object.entries(SKILLS)) for (const e of examples) assert.equal(a.decide(e)[0].skill, skill, e);
});

test("splits two requests but not one name", () => {
  const brain = new Brain(model);
  assert.equal(brain.split("open youtube and set a timer for 5 minutes").length, 2);
  assert.equal(brain.split("play tom and jerry").length, 1);
});

test("follow-up questions stay with the same skill", () => {
  const a = make();
  a.last = "weather";
  assert.equal(a.decide("aur aaj?")[0].skill, "weather");
  assert.equal(a.decide("and in delhi?")[0].skill, "weather");
});

test("learns from a correction", () => {
  const brain = new Brain(model);
  brain.learn("kal dhoop niklegi", "weather");
  assert.equal(brain.think("kal dhoop niklegi kya")[0].skill, "weather");
});

test("sums", () => {
  for (const [text, want] of [["what is 2 + 3 * 4", 14], ["18 percent of 2400", 432], ["500 ka 20 percent", 100], ["45 guna 6", 270], ["square root of 625", 25],
    ["2 to the power 10", 1024], ["1200 mein se 350 ghatao", 850], ["(5 + 3) * 2", 16], ["five plus six", 11], ["1,200 divided by 4", 300], ["-2^2 + 1", -3], ["7 x 8", 56]]) {
    assert.equal(calculate(text)?.result, want, text);
  }
  assert.equal(calculate("hello"), null);
  assert.equal(calculate("2 + * 3"), null);
});

test("conversions", () => {
  const go = (t) => Number(convert(readConversion(t)).toFixed(2));
  assert.equal(go("72 kg in pounds"), 158.73);
  assert.equal(go("how many pounds is 72 kg"), 158.73);
  assert.equal(go("convert 37 celsius into fahrenheit"), 98.6);
  assert.equal(go("6 feet kitne cm hote hain"), 182.88);
  assert.deepEqual(readConversion("100 dollars in rupees"), { amount: 100, from: "USD", to: "INR", kind: "money" });
  assert.deepEqual(readConversion("20 pounds in rupees"), { amount: 20, from: "GBP", to: "INR", kind: "money" });
  assert.deepEqual(readConversion("50 dollar kitne rupees"), { amount: 50, from: "USD", to: "INR", kind: "money" });
  assert.equal(readConversion("5 kg in miles").to, null);
});

test("times", () => {
  const now = new Date(2026, 11, 17, 15, 0);
  assert.equal(readLength("1 hour 30 minutes"), 5400);
  assert.equal(readLength("90 second timer"), 90);
  assert.equal(readClock("at 6 pm", now).getHours(), 18);
  assert.equal(readClock("at 6", now).getHours(), 18);
  assert.equal(readClock("subah 6 baje", now).toDateString(), new Date(2026, 11, 18).toDateString());
  assert.equal(readClock("at 2 pm", now).getDate(), 18);
  assert.equal(readDay("days until 25 december", now).days, 8);
  assert.equal(readDay("march 3rd", now).date.getFullYear(), 2027);
  assert.equal(readDay("diwali", now), null);
});

test("places and sites", () => {
  assert.equal(findPlace("what is the weather in new york tomorrow"), "new york");
  assert.equal(findPlace("jaipur mein garmi kitni hai"), "jaipur");
  assert.equal(findPlace("will it rain tomorrow"), "");
  assert.equal(findPlace("aaj mausam kaisa hai"), "");
  assert.equal(findPlace("what time is it in tokyo"), "tokyo");
  assert.equal(findSite("github kholo").url, "https://github.com");
  assert.equal(findSite("open bbc.co.uk").url, "https://bbc.co.uk");
});

test("list, timers and names are remembered", async () => {
  const a = make();
  await a.handle("add buy milk to my list");
  await a.handle("add call mom to my to do list");
  await a.handle("buy milk ho gaya");
  assert.deepEqual(a.memory.list, [{ text: "buy milk", done: true }, { text: "call mom", done: false }]);
  await a.handle("remind me to drink water in 20 minutes");
  assert.equal(a.memory.timers[0].task, "drink water");
  assert.ok(Math.abs(a.memory.timers[0].due - Date.now() - 1200000) < 1000);
  await a.handle("cancel the timer");
  assert.equal(a.memory.timers.length, 0);
  await a.handle("mera naam abdul hai");
  assert.equal(a.memory.name, "Abdul");
});

test("a taught command runs all its steps", async () => {
  const a = make();
  await a.handle("when I say study mode, play lofi music and set a timer for 25 minutes");
  const steps = await a.handle("study mode");
  assert.deepEqual(steps.map((s) => s.skill), ["youtube", "timer"]);
  assert.equal(a.memory.timers.length, 1);
  await a.handle("jab main bolu gym time to workout music bajao");
  assert.equal((await a.handle("Gym time!"))[0].skill, "youtube");
  await a.handle("forget study mode");
  assert.deepEqual(a.memory.routines.map((r) => r.name), ["gym time"]);
});

test("a command that calls itself does not loop", async () => {
  const a = make();
  a.memory.routines = [{ name: "loop", steps: "loop" }];
  assert.equal((await a.handle("loop")).length, 1);
});

test("choices come from what was offered", () => {
  for (let i = 0; i < 20; i++) {
    assert.match(actions.chance({ text: "pizza or burger" }).text, /^Go with (pizza|burger)\.$/);
    assert.match(actions.chance({ text: "pick between red and blue" }).text, /^Go with (red|blue)\.$/);
  }
  assert.equal(actions.chance({ text: "make a password" }).text.length, 16);
});
