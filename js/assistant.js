// Takes a sentence, decides who should handle it, runs it and returns the replies.
import { actions, findPlace, findSite } from "./skills.js";

export const newMemory = () => ({ name: "", place: null, list: [], timers: [], routines: [], lessons: [], lastJoke: "" });

const TEACHING = /^(?:when(?:ever)? i say|if i say|jab (?:bhi )?main (?:bolu|kahu))/i;
const FOLLOW_UP = /^(?:and|aur|what about|how about)\s+/i;

export class Assistant {
  constructor(brain, memory) {
    this.brain = brain;
    this.memory = memory;
    this.last = null;      // the previous skill, for follow-ups such as "and in Delhi?"
  }

  findRoutine(text) {
    const said = text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").trim();
    return this.memory.routines.find((r) => r.name === said);
  }

  // Fixed rules come first where a pattern is certain, then the model
  decide(text) {
    if (TEACHING.test(text)) return [{ skill: "teach", p: 1 }];
    if (/^\S+\.\S{2,}$/.test(text) && findSite(text)) return [{ skill: "open", p: 1 }];
    if (FOLLOW_UP.test(text) && ["weather", "clock"].includes(this.last) && (findPlace(text) || /\b(today|tomorrow|aaj|kal)\b/i.test(text))) return [{ skill: this.last, p: 1 }];
    return this.brain.think(text);
  }

  // Returns [{ said, skill, ranked, reply }]. skill is null when NEXUS is not sure.
  async handle(text, inRoutine = false) {
    const routine = !inRoutine && this.findRoutine(text);
    if (routine) return this.handle(routine.steps, true);

    const parts = TEACHING.test(text) ? [text] : this.brain.split(text);
    const out = [];
    for (const said of parts) {
      const ranked = this.decide(said);
      if (ranked[0].p < this.brain.model.askBelow) out.push({ said, skill: null, ranked, reply: { text: "I am not sure what you need. Which of these is closest?" } });
      else out.push(await this.run(said, ranked[0].skill, ranked));
    }
    return out;
  }

  async run(said, skill, ranked) {
    let reply;
    try {
      reply = await actions[skill]({ text: said, memory: this.memory });
    } catch (error) {
      console.warn(skill, error);
      reply = { text: "I could not reach the service for that. Check your connection and try again.",
        links: [["Search Google", `https://www.google.com/search?q=${encodeURIComponent(said)}`]] };
    }
    this.last = skill;
    return { said, skill, ranked, reply };
  }

  // The viewer picked the right skill: remember it and try again
  correct(said, skill) {
    this.brain.learn(said, skill);
    this.memory.lessons = this.brain.lessons;
    return this.run(said, skill, [{ skill, p: 1 }]);
  }
}
