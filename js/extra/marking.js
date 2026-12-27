/*
  js/extra/marking.js - decides whether an answer in "Tech at work" or in "Working
  with AI" is right.

  It has no page in it, so the tests can use it too (tests/extra.test.js).
*/
const Marking = (function () {
  "use strict";

  // A typed answer in small letters, without the spaces, quote marks and full
  // stop that people add at the ends. What is inside stays: "payslip.py" keeps
  // its dot and "weight_g" its line.
  function tidy(text) {
    return String(text).toLowerCase().replace(/\s+/g, " ").replace(/^[\s"'`‘’“”]+|[\s"'`‘’“”.]+$/g, "");
  }

  // Has the student answered at all?
  //   "one"   the number of the chosen option, or null
  //   "many"  a list of the numbers of the ticked options
  //   "type"  the typed text
  //   "order" the numbers of the options, from the top of the list down
  function answered(question, answer) {
    if (question.kind === "many") { return answer.length > 0; }
    if (question.kind === "one") { return answer !== null; }
    if (question.kind === "order") { return true; }   // the list always has some order
    return tidy(answer) !== "";
  }

  function isRight(question, answer) {
    if (question.kind === "one") { return answer === question.answer; }
    if (question.kind === "many") {
      return answer.length === question.answer.length && question.answer.every(function (n) { return answer.includes(n); });
    }
    if (question.kind === "order") {
      return question.answer.every(function (n, place) { return answer[place] === n; });
    }
    return question.accept.some(function (words) { return tidy(words) === tidy(answer); });
  }

  function countWords(text) {
    return String(text).trim().split(/\s+/).filter(Boolean).length;
  }

  // The words from a list that a text uses, whatever their capitals.
  function wordsUsed(text, words) {
    const used = String(text).toLowerCase().match(/[a-z]+/g) || [];
    return words.filter(function (word) { return used.includes(word); });
  }

  return { tidy: tidy, answered: answered, isRight: isRight, countWords: countWords, wordsUsed: wordsUsed };
})();

// In the browser there is no "module", so this line does nothing.
// In Node it hands Marking to the tests.
if (typeof module !== "undefined") { module.exports = Marking; }
