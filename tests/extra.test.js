// The extra practice: predict, project and work.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const ConsoleCheck = require("../js/python/console-check.js");
const Marking = require("../js/extra/marking.js");

const ROOT = path.join(__dirname, "..");
const index = JSON.parse(fs.readFileSync(path.join(ROOT, "tasks", "index.json"), "utf8"));
const page = fs.readFileSync(path.join(ROOT, "practice-extra.html"), "utf8");
const home = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const hasPython = spawnSync("python3", ["--version"]).status === 0;
const load = (entry) => JSON.parse(fs.readFileSync(path.join(ROOT, "tasks", entry.file), "utf8"));
const ofType = (type) => index.extra.filter((entry) => entry.type === type);

test("every set has a group on the page, and a card or a band on the home page", () => {
  for (const set of new Set(index.extra.map((entry) => entry.set))) {
    assert.ok(page.includes(`set: "${set}"`), "practice-extra.html has no group for " + set);
    if (set === "work") { continue; }   // its tasks are in the black band: see the next test
    assert.ok(home.includes(`data-set="${set}"`), "index.html has no card for " + set);
    assert.ok(home.includes(`practice-extra.html#${set}"`), "index.html has no link to " + set);
  }
});

test("every Tech at work task has its own place in the black band, with the right name and week", () => {
  for (const entry of index.extra.filter((one) => one.set === "work")) {
    const start = home.indexOf(`data-task="${entry.id}" href="practice-extra.html?task=${entry.id}"`);
    assert.notEqual(start, -1, "index.html has no link to " + entry.id);
    const job = home.slice(start, home.indexOf("</a>", start));
    assert.ok(job.includes(`<h3>${entry.title}</h3>`), entry.id + " has another name");
    assert.ok(job.includes("Week " + entry.week + "<"), entry.id + " has another week");
  }
});

test("the week and the set are the same in the index and in the file", () => {
  for (const entry of index.extra) {
    const task = load(entry);
    assert.equal(task.week, entry.week, entry.id);
    assert.equal(task.set, entry.set, entry.id);
  }
});

for (const entry of ofType("predict")) {
  load(entry).programs.forEach(function (program, i) {
    test(`${entry.id}: program ${i + 1} runs and prints the same in real Python`, { skip: !hasPython }, () => {
      const result = ConsoleCheck.run(program.code, []);
      assert.equal(result.error, null, String(result.error));
      assert.notEqual(result.output.trim(), "");
      assert.ok(program.why);
      const python = spawnSync("python3", ["-"], { input: program.code, encoding: "utf8" });
      assert.equal(python.stdout.replace(/\r/g, ""), result.output);
    });
  });
}

for (const entry of ofType("project")) {
  test(entry.id + ": the starter code and the example both run with the suggested answers", () => {
    const task = load(entry);
    for (const code of [task.starterCode, task.solution]) {
      const result = ConsoleCheck.run(code, task.inputs);
      assert.equal(result.error, null, String(result.error));
    }
    assert.ok(task.checklist.length >= 4);
    assert.ok(task.download.endsWith(".py"));
  });
}

for (const entry of ofType("work")) {
  test(entry.id + ": the exhibit exists and every question can be answered", () => {
    const task = load(entry);
    if (task.exhibit.kind === "page") {
      assert.ok(fs.existsSync(path.join(ROOT, task.exhibit.sample)), task.exhibit.sample + " is missing");
    } else {
      assert.ok(task.exhibit.text);
    }
    task.questions.forEach(function (question, i) {
      const where = "question " + (i + 1);
      assert.ok(question.why && question.look, where + " needs a why and a look");
      const right = question.kind === "type" ? question.accept[0] : question.answer;
      assert.equal(Marking.isRight(question, right), true, where);
      for (const n of question.kind === "type" ? [] : [].concat(question.answer)) {
        assert.ok(question.options[n] !== undefined, where + " has no option " + n);
      }
    });
    assert.ok(Marking.countWords(task.write.model) >= task.write.minWords, "the model answer is shorter than the student's must be");
  });
}

test("a typed answer is right whatever its capitals, spaces and quote marks", () => {
  const question = { kind: "type", accept: ["ValueError"] };
  assert.equal(Marking.isRight(question, "  valueerror. "), true);
  assert.equal(Marking.isRight(question, "“ValueError”"), true);
  assert.equal(Marking.isRight(question, "NameError"), false);
  assert.equal(Marking.isRight({ kind: "type", accept: ["weight_g"] }, "weightg"), false);
});

test("in a question with several answers, all of them and only they are right", () => {
  const question = { kind: "many", answer: [0, 2] };
  assert.equal(Marking.isRight(question, [2, 0]), true);
  assert.equal(Marking.isRight(question, [0]), false);
  assert.equal(Marking.isRight(question, [0, 1, 2]), false);
  assert.equal(Marking.answered(question, []), false);
});
