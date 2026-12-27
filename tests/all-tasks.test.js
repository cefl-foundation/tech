// tasks/all-tasks.js must hold the same tasks as the JSON files.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { build } = require("../tasks/make-all-tasks.js");

const FOLDER = path.join(__dirname, "..", "tasks");

test("all-tasks.js is up to date (if not, run: node tasks/make-all-tasks.js)", () => {
  assert.ok(fs.readFileSync(path.join(FOLDER, "all-tasks.js"), "utf8") === build(FOLDER), "run: node tasks/make-all-tasks.js");
});
