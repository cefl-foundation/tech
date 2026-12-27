// The tasks of "Working with AI".
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ConsoleCheck = require("../js/python/console-check.js");
const PracticeAI = require("../js/ai/practice-ai.js");
const Marking = require("../js/extra/marking.js");

const ROOT = path.join(__dirname, "..");
const index = JSON.parse(fs.readFileSync(path.join(ROOT, "tasks", "index.json"), "utf8"));
const page = fs.readFileSync(path.join(ROOT, "practice-ai.html"), "utf8");
const entries = index.weeks.find((week) => week.week === 9).tasks;
const load = (entry) => JSON.parse(fs.readFileSync(path.join(ROOT, "tasks", entry.file), "utf8"));

test("every AI task has a group on the page", () => {
  for (const entry of entries) {
    assert.ok(page.includes(`set: "${entry.set}"`), entry.id + " has no group");
    assert.equal(load(entry).set, entry.set, entry.id);
  }
});

for (const entry of entries.filter((one) => one.type === "work")) {
  test(entry.id + ": every question can be answered, and every program runs", () => {
    const task = load(entry);
    task.questions.forEach(function (question, i) {
      const where = "question " + (i + 1);
      assert.ok(question.why && question.look, where + " needs a why and a look");
      const right = question.kind === "type" ? question.accept[0] : question.answer;
      assert.equal(Marking.isRight(question, right), true, where);
      if (question.kind === "order") {
        const asShown = question.options.map((option, n) => n);
        assert.deepEqual(right.slice().sort(), asShown, where + " must name every option once");
        assert.equal(Marking.isRight(question, asShown), false, where + " is already in order");
      } else if (question.kind !== "type") {
        for (const n of [].concat(question.answer)) { assert.ok(question.options[n] !== undefined, where); }
      }
    });
    const write = task.write;
    assert.ok(Marking.countWords(write.model) >= write.minWords, "the model answer is too short");
    assert.deepEqual(Marking.wordsUsed(write.model, write.avoid || []), [], "the model answer uses a word it must avoid");

    const exhibit = task.exhibit || {};
    for (const one of [exhibit].concat(exhibit.turns || [], exhibit.tries || [])) {
      if (one.code) { assert.equal(ConsoleCheck.run(one.code, one.inputs || []).error, null); }
    }
  });
}

test("the program of ai-01 is wrong for 40 and right next to it", () => {
  const turn = load(entries.find((entry) => entry.id === "ai-01")).exhibit.turns[1];
  const says = (mark) => ConsoleCheck.run(turn.code, [mark]).output.trim().split(/\s/).pop();
  assert.deepEqual(["39", "40", "41"].map(says), ["Fail", "Fail", "Pass"]);
});

// ---------- the tasks where a program calls the practice AI ----------

const talking = entries.filter((entry) => entry.set === "ai-call").map(load);

test("the practice AI: all patterns must fit, and replies come one after the other", () => {
  const ai = PracticeAI.create({ replies: [{ when: ["red", "blue"], reply: ["one", "two"] }], otherwise: "?" });
  assert.deepEqual(["red", "Blue and RED", "red blue", "red blue"].map(ai.ask), ["?", "one", "two", "two"]);
  assert.equal(ai.calls.length, 4);
});

for (const task of talking) {
  test(task.id + ": a program that never asks the AI does not pass", () => {
    const code = task.solution.replace(/ask_ai\(/g, "str(");
    assert.equal(ConsoleCheck.check(task, code).passed, false);
  });
}

test("ai-14: a question with something private in it must not be sent", () => {
  const task = talking.find((one) => one.id === "ai-14");
  const code = task.solution.replace("    while private", "    ask_ai(question)\n    while private");
  const result = ConsoleCheck.check(task, code);
  assert.equal(result.passed, false);
  assert.ok(result.tests[0].hint.includes("tiger22"));
});

test("ask_ai() needs one piece of text", () => {
  const wrong = (call) => ConsoleCheck.run("def main():\n    " + call + "\n\n\nmain()\n", [], talking[0].ai).error.kind;
  assert.equal(wrong("ask_ai()"), "TypeError");
  assert.equal(wrong("ask_ai(5)"), "TypeError");
});
