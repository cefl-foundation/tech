// Puts every task file into one script, tasks/all-tasks.js.
//
// A page opened with a double click (its address starts with file://) is not
// allowed to fetch files, but it is allowed to load a script. So js/tasks.js
// reads all-tasks.js there. On the web the script is never used.
//
// Run this each time you add or change a task, from the site's folder:
//   node tasks/make-all-tasks.js
const fs = require("node:fs");
const path = require("node:path");

function build(folder) {
  const read = (file) => JSON.parse(fs.readFileSync(path.join(folder, file), "utf8"));
  const index = read("index.json");
  const all = { "index.json": index, "quiz.json": read("quiz.json") };
  const entries = index.weeks.flatMap((week) => week.tasks).concat(index.extra || []);
  for (const entry of entries) { all[entry.file] = read(entry.file); }
  // \u003c is another way to write "<". It keeps the HTML inside the tasks from
  // being mistaken for part of a page.
  const text = JSON.stringify(all, null, 1).replaceAll("<", "\\u003c");
  return "// Made by tasks/make-all-tasks.js. Do not edit it by hand.\n" +
    "window.ALL_TASKS = " + text + ";\n";
}

if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, "all-tasks.js"), build(__dirname));
  console.log("tasks/all-tasks.js is up to date.");
}

module.exports = { build: build };
