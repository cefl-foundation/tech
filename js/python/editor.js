
const Editor = (function () {
  "use strict";

  const make = Dom.make;
  const INDENT = "    ";   // four spaces: one level of indentation in Python

  // "helloworld.py" from the line "File: helloworld.py" at the top of a
  // starter, or "program.py" when the starter has no such line.
  function fileName(starter) {
    const found = /File: (\S+)/.exec(starter);
    return found ? found[1] : "program.py";
  }

  function create(options) {
    // ---------- the parts of the box ----------

    // The black bar: the file's name, and the Reset button.
    const reset = make("button", null, "Reset to starter code");
    reset.type = "button";
    const tools = make("span", "py-editor-tools");
    tools.append(reset);
    const bar = make("div", "py-editor-bar");
    bar.append(make("span", "py-editor-name", fileName(options.starter)), tools);

    // The line numbers, and the box the code is typed in.
    const gutter = make("div", "py-editor-gutter");
    gutter.setAttribute("aria-hidden", "true");
    const code = make("textarea", "py-editor-code");
    code.value = options.code;
    code.spellcheck = false;
    code.setAttribute("autocapitalize", "off");
    code.setAttribute("autocomplete", "off");
    code.setAttribute("aria-label", "Your code");
    const body = make("div", "py-editor-body");
    body.append(gutter, code);

    const node = make("div", "py-editor");
    node.append(bar, body);
    const note = make("p", "py-note", "Tab moves the code in by four spaces, Shift + Tab moves it out. To leave the code box with the keyboard, press Escape, then Tab.");

    // ---------- line numbers ----------

    let errorLine = 0;   // the line shown in red, or 0 for none

    // One number for each line of code, scrolled level with the code.
    function renumber() {
      const count = code.value.split("\n").length;
      Dom.clear(gutter);
      for (let n = 1; n <= count; n++) {
        gutter.appendChild(make("span", n === errorLine ? "error" : null, n));
      }
      gutter.scrollTop = code.scrollTop;
    }

    function markLine(n) {
      errorLine = n || 0;
      renumber();
    }

    // The box is as tall as its code, so the code should never scroll up
    // or down inside it. If a browser lets it, the numbers follow.
    code.addEventListener("scroll", function () {
      gutter.scrollTop = code.scrollTop;
    });

    // ---------- the locked lines ----------

    const lock = EditorLock.lockRegions(options.starter);
    // Saved code that has lost a locked line gets it back.
    code.value = EditorLock.repair(lock, code.value);
    if (lock.head || lock.tail) {
      code.setAttribute("aria-label", "Your code (the first and last lines are locked)");
    }

    // A grey band behind the locked lines at the top, and one behind those
    // at the bottom. The bands lie under the numbers and the code.
    const headBand = make("div", "py-editor-band");
    const tailBand = make("div", "py-editor-band");
    body.append(headBand, tailBand);

    // Put the bands where the locked lines are now: the code may have been
    // scrolled, and the student's part may have grown or shrunk.
    function placeBands() {
      const style = window.getComputedStyle(code);
      const lineHeight = parseFloat(style.lineHeight);
      const padding = parseFloat(style.paddingTop);
      const free = code.value.length - lock.tail.length;                  // where the tail begins
      const linesAbove = code.value.slice(0, free).split("\n").length;    // lines above the tail
      headBand.hidden = !lock.head;
      headBand.style.top = `${-code.scrollTop}px`;
      headBand.style.height = `${padding + lock.headLines * lineHeight}px`;
      tailBand.hidden = !lock.tail;
      tailBand.style.top = `${padding + linesAbove * lineHeight - code.scrollTop}px`;
    }

    // Say why nothing happened. The words are for screen readers too.
    const lockNote = make("span", "py-editor-locknote");
    lockNote.setAttribute("role", "status");
    tools.prepend(lockNote);
    let noteTimer = null;

    function refuse() {
      Dom.text(lockNote, "Grey lines are locked - write inside main()");
      node.classList.add("refused");
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () {
        Dom.text(lockNote, "");
        node.classList.remove("refused");
      }, 3000);
    }

    // Would a change at the cursor, or to the selected text, touch a locked line?
    function locked(kind) {
      return EditorLock.isLocked(lock, code.value, code.selectionStart, code.selectionEnd, kind);
    }

    // The browser says what it is about to do, before it does it:
    // "insertText", "deleteContentBackward", "insertFromPaste" and so on.
    // preventDefault() stops it.
    code.addEventListener("beforeinput", function (event) {
      const type = event.inputType || "";
      // Undo, redo and dragging do not change the text at the cursor, so
      // the cursor says nothing about them. The safety net below judges them.
      if (/^(history|insertFromDrop|deleteByDrag)/.test(type)) { return; }
      let kind = "insert";
      if (/^delete.*Backward$/.test(type)) { kind = "back"; }
      if (/^delete.*Forward$/.test(type)) { kind = "forward"; }
      if (locked(kind)) {
        event.preventDefault();
        refuse();
      }
    });

    // The safety net. Whatever got past the listener above (undo, text
    // dragged with the mouse), a change that damaged a locked line is
    // taken back.
    let lastWhole = code.value;
    code.addEventListener("input", function () {
      if (!EditorLock.isWhole(lock, code.value)) {
        const cursor = code.selectionStart;
        code.value = lastWhole;
        const firstFree = lock.head.length;
        const lastFree = lastWhole.length - lock.tail.length;
        code.selectionStart = code.selectionEnd = Math.max(firstFree, Math.min(cursor, lastFree));
        refuse();
      }
      lastWhole = code.value;
    });

    code.addEventListener("scroll", placeBands);
    code.addEventListener("input", placeBands);
    // The bands can be placed only when the box is on the page and has a
    // size. A ResizeObserver calls placeBands() when that happens, and
    // again whenever the size changes.
    new ResizeObserver(placeBands).observe(code);

    // ---------- what the keys do ----------

    // Put text in at the cursor, in place of anything selected.
    function insert(text) {
      if (locked("insert")) { refuse(); return; }
      Dom.typeInto(code, text);
    }

    // Move the selected lines in or out by one level.
    function shift(out) {
      if (locked("insert")) { refuse(); return; }
      Dom.shiftLines(code, INDENT, out);
    }

    // Tab puts in four spaces, or moves the selected lines in. Shift+Tab
    // moves them out. Escape, then Tab, leaves the box, so nobody
    // who uses the keyboard is trapped in it. Enter starts the new line
    // with the indentation of the old one, and four spaces more after a colon.
    let leaving = false;
    code.addEventListener("keydown", function (event) {
      if (event.key === "Escape") { leaving = true; return; }
      if (event.key === "Shift") { return; }   // Escape, then Shift+Tab, leaves the box backwards
      if (event.key === "Tab" && !leaving) {
        event.preventDefault();
        const selected = code.value.slice(code.selectionStart, code.selectionEnd);
        if (event.shiftKey || selected.includes("\n")) { shift(event.shiftKey); } else { insert(INDENT); }
      }
      if (event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        const before = code.value.slice(0, code.selectionStart);
        const line = before.slice(before.lastIndexOf("\n") + 1);   // the line the cursor is on, up to the cursor
        let indent = /^[ \t]*/.exec(line)[0];
        if (/:\s*(#.*)?$/.test(line)) { indent += INDENT; }
        insert("\n" + indent);
      }
      leaving = false;
    });

    // After every change: no line is marked any more, the numbers are
    // counted again, and the page is told.
    code.addEventListener("input", function () {
      errorLine = 0;
      renumber();
      options.onChange(code.value);
    });

    reset.addEventListener("click", function () {
      if (!window.confirm("Put the starter code back? Your changes in this task will be lost.")) { return; }
      code.value = options.starter;
      code.dispatchEvent(new Event("input"));
    });

    renumber();
    return {
      node: node,
      note: note,
      getCode: function () { return code.value; },
      markLine: markLine
    };
  }

  // Only create() can be seen from outside this file.
  return { create: create };
})();