/*
  js/ai/practice-ai.js - the practice AI that a student's program can call.

  A program calls ask_ai(prompt) and gets text back, as it would from a
  real AI. The answers here were written for the tasks: they are in the
  task file, under "ai". No account is needed and nothing is sent anywhere.

    "ai": {
      "replies": [
        { "when": ["printer", "one word"], "reply": "normal" },
        { "when": ["cancel"], "reply": ["Yes.", "yes"] }
      ],
      "otherwise": "What should I do with this text?"
    }

  The first reply whose patterns are ALL in the prompt is the answer.
  Capitals make no difference. A list of replies is given one after the
  other when the program asks again; the last one is then repeated.

  Pages use one name from this file: PracticeAI.
*/
const PracticeAI = (function () {
  "use strict";

  // Is every pattern of this rule in the prompt?
  function fits(rule, prompt) {
    return rule.when.every((pattern) => new RegExp(pattern, "i").test(prompt));
  }

  // A practice AI for one run of a program. Gives back:
  //   calls    one { prompt, reply } for each time the program asked
  //   ask      answer one prompt
  function create(script) {
    const calls = [];
    const used = new Map();   // how often each rule has answered

    function ask(prompt) {
      const rule = script.replies.find((one) => fits(one, prompt));
      let reply = script.otherwise;
      if (rule) {
        const replies = [].concat(rule.reply);
        const turn = used.get(rule) || 0;
        reply = replies[Math.min(turn, replies.length - 1)];
        used.set(rule, turn + 1);
      }
      calls.push({ prompt: prompt, reply: reply });
      return reply;
    }

    return { calls: calls, ask: ask };
  }

  // Only create() can be seen from outside this file.
  return { create: create };
})();

// In the browser there is no "module", so this line does nothing.
// In Node it hands PracticeAI to the tests.
if (typeof module !== "undefined") { module.exports = PracticeAI; }
