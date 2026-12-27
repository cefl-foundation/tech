/*
  js/extra/work.js - the task type "work".

  A small job from a working day: something to read (a web page or a terminal),
  a few questions about it, and a short message to write. The tasks of
  "Working with AI" have the same three parts: js/ai/exhibits.js draws what
  is read there.
*/
(function () {
  "use strict";

  const make = Dom.make;

  // What the student reads, across the page above the two columns.
  function exhibitNode(exhibit) {
    if (exhibit.kind === "terminal") {
      const screen = make("pre", "py-terminal-screen", exhibit.text);
      screen.tabIndex = 0;   // it can be scrolled, so the keyboard must reach it
      screen.setAttribute("role", "region");
      screen.setAttribute("aria-label", exhibit.title);
      const terminal = make("div", "py-terminal work-terminal");
      terminal.append(make("div", "py-terminal-bar", exhibit.title), screen);
      return terminal;
    }
    if (exhibit.kind !== "page") { return Exhibits[exhibit.kind](exhibit); }
    const newTab = make("a", null, "Open in a new tab ↗");
    newTab.href = exhibit.sample;
    newTab.target = "_blank";
    newTab.rel = "noopener";
    const win = BrowserWindow.withPage({ url: exhibit.url, tools: [newTab], frameTitle: exhibit.title, className: "sample" });
    win.frame.src = exhibit.sample;
    return win.node;
  }

  // A list the student puts in order with two buttons on each line. order is
  // a list of option numbers, from the top down, and is changed in place.
  function orderList(options, order) {
    const node = make("ol", "order-list");

    function show() {
      Dom.clear(node);
      order.forEach(function (n, place) {
        const words = make("span");
        words.innerHTML = Dom.code(options[n]);
        const moves = make("span", "order-moves");
        moves.append(moveButton("↑", "Move up", place, -1), moveButton("↓", "Move down", place, 1));
        const item = make("li");
        item.append(words, moves);
        node.appendChild(item);
      });
    }

    function moveButton(sign, words, place, step) {
      const button = make("button", null, sign);
      button.type = "button";
      button.setAttribute("aria-label", words + ": " + options[order[place]].replace(/`/g, ""));
      const to = place + step;
      button.disabled = to < 0 || to >= order.length;
      button.addEventListener("click", function () {
        const moved = order[place];
        order[place] = order[to];
        order[to] = moved;
        show();
        // Stay on the line that moved, so that the keyboard can go on.
        const pair = node.children[to].querySelectorAll("button");
        const same = pair[step < 0 ? 0 : 1];
        (same.disabled ? pair[step < 0 ? 1 : 0] : same).focus();
        node.dispatchEvent(new Event("input", { bubbles: true }));
      });
      return button;
    }

    show();
    return node;
  }

  function draw(task, area) {
    const saved = Progress.getData(task.id);
    const answers = saved.answers || {};
    if (task.exhibit) { Shell.stage().appendChild(exhibitNode(task.exhibit)); }

    const form = make("form", "work-form");
    form.appendChild(make("h3", "web-heading", "Questions"));
    const rows = task.questions.map(questionBox);

    // ---------- one question ----------

    function questionBox(question, i) {
      const box = make("div", "quick-item");
      const name = "question-" + i;
      let read;   // gives back the answer as it is now

      if (question.kind === "type") {
        const label = make("label");
        label.innerHTML = Dom.code(question.q);   // safe: Dom.code() escapes the text
        label.htmlFor = name;
        const input = make("input");
        input.type = "text";
        input.id = name;
        input.autocomplete = "off";
        input.spellcheck = false;
        input.setAttribute("autocapitalize", "off");
        input.value = answers[i] || "";
        box.append(label, input);
        read = function () { return input.value; };
      } else if (question.kind === "order") {
        const order = answers[i] || question.options.map(function (option, n) { return n; });
        const words = make("p", "order-question");
        words.innerHTML = "<b>" + Dom.code(question.q) + "</b>";
        box.append(words, orderList(question.options, order));
        read = function () { return order; };
      } else {
        const many = question.kind === "many";
        const set = make("fieldset");
        const legend = make("legend");
        legend.innerHTML = Dom.code(question.q);
        set.appendChild(legend);
        const inputs = question.options.map(function (option, n) {
          const input = make("input");
          input.type = many ? "checkbox" : "radio";
          input.name = name;
          input.checked = many ? (answers[i] || []).includes(n) : answers[i] === n;
          const words = make("span");
          words.innerHTML = Dom.code(option);
          const label = make("label");
          label.append(input, " ", words);
          set.appendChild(label);
          return input;
        });
        box.appendChild(set);
        read = function () {
          const chosen = [];
          inputs.forEach(function (input, n) { if (input.checked) { chosen.push(n); } });
          return many ? chosen : chosen.length > 0 ? chosen[0] : null;
        };
      }

      const feedback = make("p", "quick-feedback");
      box.appendChild(feedback);
      form.appendChild(box);
      box.addEventListener("input", function () {
        answers[i] = read();
        feedback.className = "quick-feedback";
        Dom.text(feedback, "");
        Progress.saveData(task.id, task, { answers: answers });
      });
      return { question: question, read: read, feedback: feedback };
    }

    // ---------- the message ----------

    const write = task.write;
    const label = make("label", null, write.label);
    label.htmlFor = "work-message";
    const message = make("textarea");
    message.id = "work-message";
    message.rows = 6;
    message.value = saved.message || "";
    message.addEventListener("input", function () { Progress.saveData(task.id, task, { message: message.value }); });
    const model = make("div", "work-model");
    model.hidden = true;
    model.append(make("h4", null, "One good answer"), make("p", null, write.model));
    const writing = make("div", "work-writing");
    writing.append(make("h3", "web-heading", write.heading || "Your message"), label);
    if (write.sample) { writing.appendChild(make("pre", "predict-code", write.sample)); }
    writing.append(message, model);

    const check = make("button", "button primary", "Check my work");
    form.append(writing, check);
    area.appendChild(form);

    // ---------- checking ----------

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      Progress.recordAttempt(task.id, task);
      let right = 0;
      for (const row of rows) {
        const answer = row.read();
        const ok = Marking.isRight(row.question, answer);
        if (ok) { right += 1; }
        const words = ok ? row.question.why : Marking.answered(row.question, answer) ? row.question.look : "";
        row.feedback.className = "quick-feedback " + (ok ? "good" : "bad");
        row.feedback.innerHTML = "<b>" + (ok ? "Correct." : words ? "Not quite." : "Not answered yet.") + "</b> " + Dom.code(words);
      }

      const words = Marking.countWords(message.value);
      const avoid = Marking.wordsUsed(message.value, write.avoid || []);
      if (right < rows.length) {
        Shell.showVerdict("bad", right + " of " + rows.length + " questions are right. Read the notes under the others, then check again.");
      } else if (words < write.minWords) {
        Shell.showVerdict("bad", "The questions are all right. Your text has " + words + (words === 1 ? " word" : " words") + ": write at least " + write.minWords + ".");
      } else if (avoid.length > 0) {
        Shell.showVerdict("bad", "Almost. Your text still uses: " + avoid.join(", ") + ". Say it in words that everybody knows.");
      } else {
        // A computer cannot judge the message, so the student compares it.
        model.hidden = false;
        Shell.taskPassed(write.done || "All the questions are right. Now compare your message with the one above: did you leave anything out?");
      }
    });
  }

  Shell.addType("work", draw);
})();
