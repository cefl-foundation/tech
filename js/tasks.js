
const Tasks = (function () {
  "use strict";

  // Where tasks/ is, worked out from the address of this file:
  // js/tasks.js -> ../tasks/. Right on GitHub Pages (/tech/), on the Mac,
  // and from a page in any folder.
  const TASKS_BASE = new URL("../tasks/", document.currentScript.src).href;

  let indexCache = null;   // the index, once it has arrived
  const taskCache = new Map();   // each task file, once it has arrived

  // A page opened with a double click has no server, and the browser does not
  // let it fetch files. It may load a script, so there every task comes from
  // one script: tasks/all-tasks.js, made by tasks/make-all-tasks.js.
  const NO_SERVER = window.location.protocol === "file:";
  let allTasks = null;   // the promise of that script, once it is asked for

  function loadAllTasks() {
    if (!allTasks) {
      allTasks = new Promise(function (resolve, reject) {
        const script = document.createElement("script");
        script.src = TASKS_BASE + "all-tasks.js";
        script.onload = function () { resolve(window.ALL_TASKS); };
        script.onerror = function () { reject(new Error("Could not load tasks/all-tasks.js.")); };
        document.head.appendChild(script);
      });
    }
    return allTasks;
  }

  // Get a JSON file as an object. The web server sends it, or, when there is
  // no server, it is looked up in all-tasks.js.
  function fetchJson(url) {
    if (NO_SERVER) {
      const name = url.slice(TASKS_BASE.length);   // "extra/fix-1.json"
      return loadAllTasks().then(function (all) {
        if (!all[name]) { throw new Error(name + " is not in tasks/all-tasks.js. Run: node tasks/make-all-tasks.js"); }
        return all[name];
      });
    }
    return fetch(url, { cache: "no-cache" }).then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load " + url + " (" + response.status + ")");
      }
      return response.json();
    });
  }

  // The index. Fetched once; after that the saved copy is used.
  function loadIndex() {
    if (indexCache) { return Promise.resolve(indexCache); }
    return fetchJson(TASKS_BASE + "index.json").then(function (index) {
      indexCache = index;
      return index;
    });
  }

  // Every task of every week in one list, in the order of the index, and
  // after them the extra practice.
  // Each entry also says which week it belongs to.
  function flatList(index) {
    const list = [];
    for (const week of index.weeks || []) {
      for (const entry of week.tasks || []) {
                list.push({ id: entry.id, type: entry.type, world: entry.world, set: entry.set, file: entry.file, title: entry.title, concept: entry.concept, week: week.week });
      }
    }
    // The extra practice is not grouped by week, so each entry names its own
    // week and the set it belongs to, such as "fix" or "predict".
    for (const entry of index.extra || []) {
      list.push({ id: entry.id, type: entry.type, world: entry.world, set: entry.set, file: entry.file, title: entry.title, concept: entry.concept, week: entry.week });
    }
    return list;
  }

  // The tasks just before and just after one task, in the whole list.
  // null where there is none: the first task has no previous one.
  function neighbours(index, id) {
    const list = flatList(index);
    const at = list.findIndex(function (entry) { return entry.id === id; });
    return {
      prev: at > 0 ? list[at - 1] : null,
      next: at >= 0 && at < list.length - 1 ? list[at + 1] : null
    };
  }

  // One task's own file, found through the index.
  function loadTask(id) {
    if (taskCache.has(id)) { return Promise.resolve(taskCache.get(id)); }
    return loadIndex().then(function (index) {
      const entry = flatList(index).find(function (e) { return e.id === id; });
      if (!entry) { throw new Error("There is no task called " + id + "."); }
      return fetchJson(TASKS_BASE + entry.file);
    }).then(function (task) {
      taskCache.set(id, task);
      return task;
    });
  }

  // The questions of the quick vocabulary practice. A page asks for them
  // once, so no copy is kept.
  function loadQuiz() {
    return fetchJson(TASKS_BASE + "quiz.json");
  }

  // Only these five names can be seen from outside this file.
  return { loadIndex: loadIndex, flatList: flatList, neighbours: neighbours, loadTask: loadTask, loadQuiz: loadQuiz };
})();