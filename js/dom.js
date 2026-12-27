
const Dom = (function () {
  "use strict";

// Make a new element.
// make("p", "intro", "Hello") gives <p class="intro">Hello</p>.
// The content goes in as plain text, so < and > in it are shown as
// they are and never read as HTML.
  function make(tag, className, content) {
    const node = document.createElement(tag);
    if (className) { node.className = className; }
    if (content != null) { node.textContent = content; }
    return node;
  }

    // Empty an element: take out everything that is inside it.
  function clear(node) {
    while (node && node.firstChild) { node.removeChild(node.firstChild); }
  }

  // Change the text of an element. A missing element is left alone.
  function text(node, value) {
    if (node) { node.textContent = value; }
  }

    // Make text safe to put into a string of HTML.
  // esc("<b>") gives "&lt;b&gt;", which the browser shows as <b>.
  function esc(value) {
    const swaps = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return swaps[character];
    });
  }

  // Make text safe, as esc() does, and show the text between two ` marks
  // as code: code("Use `print()` here") gives "Use <code>print()</code> here".
  // `between` can be left out. If it is given, it is a function, and the
  // safe text outside the code goes through it on the way: the task page
  // uses it to put the words of the word bank in bold.
  function code(value, between) {
    const parts = String(value == null ? "" : value).split("`");
    let html = "";
    parts.forEach(function (part, i) {
      if (i % 2 === 1) {
        html += "<code>" + esc(part) + "</code>";   // every second part was between two ` marks
      } else {
        html += between ? between(esc(part)) : esc(part);
      }
    });
    return html;
  }

  // Type text into a text box at the cursor, in place of anything selected.
  // insertText is the browser's own way of typing. It tells the listeners,
  // and it keeps the list of steps that Undo (Cmd+Z or Ctrl+Z) goes back
  // through. setRangeText() breaks that list, so it is only the reserve.
  function typeInto(box, words) {
    if (document.execCommand("insertText", false, words)) { return; }
    box.setRangeText(words, box.selectionStart, box.selectionEnd, "end");
    box.dispatchEvent(new Event("input"));
  }

  // Tab with several lines selected moves them all in by one level, and
  // Shift+Tab moves them (or the line of the cursor) out by one. Nothing is
  // lost, and one Undo takes it back. indent is the spaces of one level.
  // Gives back false when nothing changed.
  function shiftLines(box, indent, out) {
    const text = box.value;
    const from = box.selectionStart;
    const to = box.selectionEnd;
    const first = text.lastIndexOf("\n", from - 1) + 1;
    // A selection that ends at the start of a line does not hold that line.
    const until = to > from && text[to - 1] === "\n" ? to - 1 : to;
    const next = text.indexOf("\n", until);
    const last = next === -1 ? text.length : next;

    const lines = text.slice(first, last).split("\n");
    const moved = lines.map(function (line) {
      if (!out) { return line === "" ? line : indent + line; }
      let spaces = 0;
      while (spaces < indent.length && line[spaces] === " ") { spaces++; }
      return line[0] === "\t" ? line.slice(1) : line.slice(spaces);
    });
    const after = moved.join("\n");
    if (after === text.slice(first, last)) { return false; }

    box.setSelectionRange(first, last);
    typeInto(box, after);
    if (from === to) {
      // The cursor stays beside the same letter.
      const place = Math.max(first, from + moved[0].length - lines[0].length);
      box.setSelectionRange(place, place);
    } else {
      box.setSelectionRange(first, first + after.length);
    }
    return true;
  }

  // Only these seven names can be seen from outside this file.
  return { make: make, clear: clear, text: text, esc: esc, code: code, typeInto: typeInto, shiftLines: shiftLines };
})();