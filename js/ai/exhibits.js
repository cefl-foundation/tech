/*
  js/ai/exhibits.js - what the student reads or tries in "Working with AI".

  js/extra/work.js draws the questions and the message of these tasks. This
  file draws the part above them: a chat, a program, two answers side by side,
  or a set of prompts to compare.

  No AI is connected. Every answer is saved in the task's own file.
*/
const Exhibits = (function () {
  "use strict";

  const make = Dom.make;

  // Text with blank lines in it, as paragraphs. `code` marks work too.
  function paragraphs(text) {
    return text.split("\n\n").map(function (words) {
      const node = make("p");
      node.innerHTML = Dom.code(words);   // safe: Dom.code() escapes the text
      return node;
    });
  }

  let count = 0;   // each program box needs an id of its own

  // A program with a Run button. The student may change what is typed in.
  function runner(code, inputs) {
    count += 1;
    const box = make("div", "ai-program");
    const typed = make("textarea");
    typed.id = "ai-typed-" + count;
    typed.rows = Math.max(1, inputs.length);
    typed.spellcheck = false;
    typed.value = inputs.join("\n");
    const label = make("label", null, "Keyboard input - what the user types, one answer per line");
    label.htmlFor = typed.id;
    const typing = make("div", "py-inputs");
    typing.append(label, typed);

    const button = make("button", "button primary", "Run");
    button.type = "button";
    const screen = make("pre", "py-terminal-screen");
    screen.setAttribute("role", "status");
    const terminal = make("div", "py-terminal");
    terminal.append(make("div", "py-terminal-bar", "Terminal"), screen);
    terminal.hidden = true;

    button.addEventListener("click", function () {
      const answers = typed.value === "" ? [] : typed.value.replace(/\n$/, "").split("\n");
      const result = ConsoleCheck.run(code, answers);
      const error = result.error ? (result.error.kind || "Error") + ": " + (result.error.msg || result.error.message) : "";
      terminal.hidden = false;
      Dom.text(screen, result.output + (error && result.output && !result.output.endsWith("\n") ? "\n" : "") + error);
    });

    box.append(make("pre", "predict-code", code), typing, button, terminal);
    return box;
  }

  // One message of a chat. who is "you" or "ai".
  function bubble(turn) {
    const node = make("div", "ai-turn " + turn.who);
    node.append(make("p", "ai-who", turn.who === "you" ? "You" : "AI"), ...paragraphs(turn.text));
    if (turn.code) { node.appendChild(turn.inputs ? runner(turn.code, turn.inputs) : make("pre", "predict-code", turn.code)); }
    if (turn.after) { node.append(...paragraphs(turn.after)); }
    return node;
  }

  function chat(exhibit) {
    const node = make("section", "ai-chat");
    node.setAttribute("aria-label", exhibit.title);
    node.append(...exhibit.turns.map(bubble));
    return node;
  }

  function program(exhibit) {
    const node = make("section", "ai-chat");
    node.setAttribute("aria-label", exhibit.title);
    node.append(make("h2", "ai-title", exhibit.title), runner(exhibit.code, exhibit.inputs));
    return node;
  }

  // One question, two answers.
  function answers(exhibit) {
    const node = make("section", "ai-chat");
    node.setAttribute("aria-label", "One question, two answers");
    const pair = make("div", "ai-pair");
    for (const answer of exhibit.answers) {
      const one = make("div", "ai-turn ai");
      one.append(make("h2", "ai-title", answer.title), ...paragraphs(answer.text));
      pair.appendChild(one);
    }
    node.append(bubble({ who: "you", text: exhibit.question }), pair);
    return node;
  }

  // Several prompts. The one that is pressed shows the answer it got.
  function prompts(exhibit) {
    const node = make("section", "ai-chat");
    node.setAttribute("aria-label", exhibit.title);
    const list = make("div", "ai-prompts");
    const answer = make("div");
    answer.setAttribute("aria-live", "polite");
    const buttons = exhibit.tries.map(function (one, i) {
      const button = make("button", "ai-prompt");
      button.type = "button";
      button.append(make("b", null, "Prompt " + (i + 1)), make("span", null, one.prompt));
      button.addEventListener("click", function () { show(i); });
      list.appendChild(button);
      return button;
    });

    function show(chosen) {
      buttons.forEach(function (button, i) { button.setAttribute("aria-pressed", String(i === chosen)); });
      const one = exhibit.tries[chosen];
      Dom.clear(answer);
      const turn = bubble({ who: "ai", text: one.answer, code: one.code, after: one.after });
      Dom.text(turn.querySelector(".ai-who"), "AI, answer to prompt " + (chosen + 1));
      answer.appendChild(turn);
    }

    show(0);
    node.append(list, answer);
    return node;
  }

  return { chat: chat, program: program, answers: answers, prompts: prompts };
})();
