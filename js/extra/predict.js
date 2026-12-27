/*
  js/extra/predict.js - the task type "predict".

  The student reads a short program and types what it will print. The site
  works out the right answer by running the program in MiniPy, so a task file
  never holds an answer that could be wrong.
*/
(function () {
  "use strict";

  const make = Dom.make;
  const TRIES = 2;   // after this many wrong tries the student may run the program

  function draw(task, area) {
    const saved = Progress.getData(task.id).answers || {};
    const rounds = task.programs.map(function (program, i) { return roundBox(program, i); });
    for (const round of rounds) { area.appendChild(round.node); }

    // One program: the code, a box for the prediction, and the feedback.
    function roundBox(program, i) {
      const output = ConsoleCheck.run(program.code, []).output;
      const round = { node: make("form", "predict"), right: false };
      let tries = 0;

      const answer = make("textarea");
      answer.id = "answer-" + i;
      answer.rows = 5;
      answer.spellcheck = false;
      answer.setAttribute("autocapitalize", "off");
      answer.setAttribute("autocorrect", "off");
      answer.value = saved[i] || "";
      const label = make("label", null, "What will it print? Start a new line for each line of output.");
      label.htmlFor = answer.id;

      const check = make("button", "button primary", "Check");
      const run = make("button", "button", "Run the program");
      run.type = "button";
      run.hidden = true;
      const buttons = make("div", "predict-buttons");
      buttons.append(check, run);

      const feedback = make("p", "quick-feedback");
      feedback.setAttribute("role", "status");
      const terminal = make("div", "py-terminal");
      terminal.append(make("div", "py-terminal-bar", "Terminal"), make("pre", "py-terminal-screen", output));
      terminal.hidden = true;

      round.node.append(
        make("h3", null, "Program " + (i + 1) + " of " + task.programs.length),
        make("pre", "predict-code", program.code),
        label, answer, buttons, feedback, terminal
      );

      function isRight() { return Compare.compare(undefined, output, answer.value); }

      function say(kind, title, words) {
        feedback.className = "quick-feedback " + kind;
        feedback.innerHTML = "<b>" + Dom.esc(title) + "</b> " + Dom.code(words);   // safe: both escape the text
      }

      function showRight() {
        round.right = true;
        run.hidden = true;
        terminal.hidden = false;
        say("good", "Correct.", program.why);
      }

      round.node.addEventListener("submit", function (event) {
        event.preventDefault();
        if (answer.value.trim() === "") {
          say("", "Type your prediction first.", "A wrong guess teaches you more than no guess.");
          return;
        }
        saved[i] = answer.value;
        Progress.saveData(task.id, task, { answers: saved });
        Progress.recordAttempt(task.id, task);
        if (isRight()) {
          showRight();
          finish();
          return;
        }
        round.right = false;
        tries += 1;
        if (tries >= TRIES) { run.hidden = false; }
        say("bad", "Not quite.", Compare.diffHint(output, answer.value) + (tries >= TRIES ? " Try again, or run the program and compare." : " Go through the program line by line and try again."));
      });

      run.addEventListener("click", function () {
        terminal.hidden = false;
        say("", "Here is the output.", program.why + " Now correct your answer and press Check.");
        answer.focus();
      });

      if (answer.value !== "" && isRight()) { showRight(); }
      return round;
    }

    function finish() {
      const right = rounds.filter(function (round) { return round.right; }).length;
      if (right === rounds.length) {
        Shell.taskPassed("You can say what all " + rounds.length + " programs print. That is reading code.");
      }
    }
  }

  Shell.addType("predict", draw);
})();
