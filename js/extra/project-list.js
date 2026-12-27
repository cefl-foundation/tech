/*
  js/extra/project-list.js - the checklist of a mini project.

  A project has no single right answer, so the student ticks the items. The
  ticks are saved in this browser with the rest of the student's work.
*/
const ProjectList = (function () {
  "use strict";

  const make = Dom.make;

  // Gives back the checklist, and left(): how many items are not ticked.
  function create(task) {
    const ticks = Progress.getData(task.id).ticks || {};
    const node = make("section", "project");
    const list = make("ul", "problems");

    task.checklist.forEach(function (words, i) {
      const tick = make("input");
      tick.type = "checkbox";
      tick.id = "item-" + i;
      tick.checked = ticks[i] === true;
      const label = make("label");
      label.htmlFor = tick.id;
      label.innerHTML = Dom.code(words);   // safe: Dom.code() escapes the text
      const row = make("div", "problem-top");
      row.append(tick, label);
      const item = make("li", "problem");
      item.appendChild(row);
      list.appendChild(item);
      tick.addEventListener("change", function () {
        ticks[i] = tick.checked;
        Progress.saveData(task.id, task, { ticks: ticks });
      });
    });

    node.append(
      make("h3", null, "Checklist"),
      make("p", "extra-note", "There is no single right answer. Try your program, then tick what it really does."),
      list
    );
    return {
      node: node,
      left: function () { return task.checklist.filter(function (words, i) { return ticks[i] !== true; }).length; }
    };
  }

  return { create: create };
})();
