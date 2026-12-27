
(function () {
  "use strict";

  const clearButton = document.getElementById("clear-work");
  const message = document.getElementById("saved-message");

  // Write "3 of 13 done" on each card, adding up the weeks it names.
  function showCounts(index) {
    const rows = Progress.summary(index);   // one row per week
    for (const card of document.querySelectorAll(".card[data-weeks]")) {
      const weeks = card.getAttribute("data-weeks").split(",").map(Number);   // "6,7" -> [6, 7]
      let done = 0;
      let total = 0;
      for (const row of rows) {
        if (weeks.includes(row.week)) {
          done += row.done;
          total += row.total;
        }
      }
      // A card whose weeks have no tasks yet keeps the words it was typed with.
      if (total > 0) {
        Dom.text(card.querySelector(".count"), done + " of " + total + " done");
      }
    }
  }

  function isPassed(id) {
    const saved = Progress.get(id);
    return Boolean(saved) && saved.status === "passed";
  }

  // Write "0 of 6 done" on each card of the extra practice.
  function showExtraCounts(index) {
    for (const card of document.querySelectorAll(".extra[data-set]")) {
      const mine = (index.extra || []).filter((entry) => entry.set === card.getAttribute("data-set"));
      const done = mine.filter((entry) => isPassed(entry.id));
      Dom.text(card.querySelector(".count"), done.length + " of " + mine.length + " done");
    }
  }

  // Write "Done" on each job in the black band that is finished, and its
  // week on the others.
  function showJobs(index) {
    for (const job of document.querySelectorAll(".job[data-task]")) {
      const entry = (index.extra || []).find((one) => one.id === job.getAttribute("data-task"));
      if (!entry) { continue; }
      Dom.text(job.querySelector(".state"), isPassed(entry.id) ? "Done" : "Week " + entry.week);
    }
  }

  // Load the task list, then count. If it cannot load, the cards stay as typed.
  function refresh() {
    Tasks.loadIndex().then(function (index) {
      showCounts(index);
      showExtraCounts(index);
      showJobs(index);
    }).catch(function (error) {
      console.error("The task counts could not be shown.", error);
    });
  }

  // Ask first: clearing cannot be undone.
  function clearWork() {
    const sure = window.confirm("Clear all your saved work in this browser?\n\nYour code, your answers and your finished tasks will be removed. This cannot be undone.");
    if (!sure) { return; }
    if (Progress.clearAll()) {
      Dom.text(message, "Cleared. Nothing of yours is saved in this browser now.");
    } else {
      Dom.text(message, "Nothing was cleared: this browser did not allow it.");
    }
    refresh();
  }

  if (Progress.available()) {
    refresh();
    clearButton.addEventListener("click", clearWork);
  } else {
    // Nothing can be saved, so there is nothing to count and nothing to clear.
    clearButton.hidden = true;
    Dom.text(message, "This browser does not allow saving, so your work will be lost when you close the page.");
  }
})();