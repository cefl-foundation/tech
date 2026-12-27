
const ConsoleCheck = (function () {
  "use strict";

  // In the browser, MiniPy and Compare are already there: the page loaded
  // their files first. Node has no page, so this file asks for them itself.
  const inNode = typeof module !== "undefined";
  const Engine = inNode ? require("./minipy.js") : MiniPy;
  const Rules = inNode ? require("../compare.js") : Compare;
  // Only the page of the AI tasks loads the practice AI.
  const Assistant = inNode ? require("../ai/practice-ai.js") : (typeof PracticeAI === "undefined" ? null : PracticeAI);

  // The command ask_ai() for a task that has a practice AI. It takes one
  // value, and that has to be text.
  function aiCommands(ai) {
    return {
      ask_ai: {
        fn: function (args, named, line) {
          if (args.length !== 1) { throw new Engine.PyError("TypeError", "ask_ai() takes 1 argument, the prompt, but " + args.length + " were given", line); }
          if (typeof args[0] !== "string") { throw new Engine.PyError("TypeError", "ask_ai() needs text. Put quotes round the prompt, or use str() on a number.", line); }
          return ai.ask(args[0]);
        }
      }
    };
  }

  // Run a program to its end. `inputs` is a list of the answers that
  // input() will get, in order. Gives back:
  //   output   everything the program printed, typed answers included
  //   pieces   the same text in pieces: { text, typed }, where typed is
  //            true for an answer that came from `inputs`
  //   error    null, or the error that stopped the program (MiniPy's
  //            errors have a kind, a msg and a line)
  //   calls    what the program asked the practice AI: { prompt, reply }.
  //            Empty for a task without one. `script` is the task's "ai".
  function run(code, inputs, script) {
    const pieces = [];
    const ai = script ? Assistant.create(script) : null;
    const calls = ai ? ai.calls : [];
    let runner = null;
    try {
      runner = new Engine.Runner(code, {
        inputs: inputs,
        builtins: ai ? aiCommands(ai) : null,
        onPrint: function (text, typed) { pieces.push({ text: text, typed: typed }); }
      });
      const steps = runner.run();
      while (!steps.next().done) { /* a console program has nothing to draw between steps */ }
      return { output: runner.out, pieces: pieces, error: null, calls: calls };
    } catch (error) {
      return { output: runner ? runner.out : "", pieces: pieces, error: error, calls: calls };
    }
  }

  // Every program on the site starts in a function called main().
  function hasMain(code) {
    return /\bdef\s+main\s*\(/.test(code);
  }

  // The messages of the task's requires that this code does not meet.
  // A pattern is kept as text in the task file, because JSON cannot hold
  // a pattern: new RegExp() turns the text into one. A word in a comment
  // does not count, so the comments are taken out first.
  function missing(task, code) {
    const text = code.replace(/#.*$/gm, "");
    const messages = [];
    for (const rule of task.requires || []) {
      let met = false;
      try { met = new RegExp(rule.pattern).test(text); }
      catch (error) { met = false; }   // a broken pattern counts as not met; it does not crash the page
      if (!met) { messages.push(rule.message); }
    }
    return messages;
  }

  // A test can name something that must stay private: "neverSent". Gives
  // back a sentence if a prompt has it in it, and "" if none has.
  function leak(test, calls) {
    const sent = test.neverSent && calls.some((call) => call.prompt.includes(test.neverSent));
    return sent ? "Your program sent \"" + test.neverSent + "\" to the AI. That is private." : "";
  }

  // Run the program once for each of the task's tests. Gives back:
  //   tests     one result for each test: { test, output, pieces, error,
  //             passed, hint }
  //   missing   the messages of the requires that the code does not meet
  //   passed    true when every test passed and nothing is missing
  function check(task, code) {
    const tests = [];
    for (const test of task.tests || []) {
      const result = run(code, test.stdin || [], task.ai);   // a test with no stdin types nothing
      const leaked = leak(test, result.calls);
      const passed = result.error === null && leaked === "" && Rules.compare(test.match, test.expectedStdout, result.output);
      // The first difference is worth a sentence only for the hub's own
      // rule, which compares line by line.
      const hint = leaked !== "" ? leaked : !passed && result.error === null && test.match === undefined
        ? Rules.diffHint(test.expectedStdout, result.output)
        : "";
      tests.push({ test: test, output: result.output, pieces: result.pieces, calls: result.calls, error: result.error, passed: passed, hint: hint });
    }
    const unmet = missing(task, code);
    const allPassed = tests.length > 0 && tests.every(function (result) { return result.passed; });
    return { tests: tests, missing: unmet, passed: allPassed && unmet.length === 0 };
  }

  // Only these four names can be seen from outside this file.
  return { run: run, hasMain: hasMain, missing: missing, check: check };
})();

// In the browser there is no "module", so this line does nothing.
// In Node it hands ConsoleCheck to the tests.
if (typeof module !== "undefined") { module.exports = ConsoleCheck; }