
const test = require("node:test");
const assert = require("node:assert/strict");
const MiniPy = require("../js/python/minipy.js");

// Run a program to the end and return everything it printed.
// inputs holds what the user "types": one piece of text for each input().
function run(code, inputs) {
  const runner = new MiniPy.Runner(code, { inputs: inputs || [] });
  for (const step of runner.run()) { /* nothing to draw in a test */ }
  return runner.out;
}

test("a one-line program prints its line", () => {
  assert.equal(run('print("hello, world!")'), "hello, world!\n");
});

test("a program in the shape of the site's tasks runs main() once", () => {
  const code = [
    "from rover.marsrover import *",
    "",
    "# File: hello.py",
    "# --------------",
    "# Says hello.",
    "",
    "def main():",
    '    print("Hello")',
    "",
    "",
    "if __name__ == '__main__':",
    "    main()",
    ""
  ].join("\n");
  assert.equal(run(code), "Hello\n");
});

test("a loop repeats its block", () => {
  const code = [
    "for i in range(1, 4):",
    '    print(str(i) + " x 5 = " + str(i * 5))'
  ].join("\n");
  assert.equal(run(code), "1 x 5 = 5\n2 x 5 = 10\n3 x 5 = 15\n");
});

test("a mistake stops the program with a kind, a line number and a message", () => {
  assert.throws(() => run('print("Hi")\nprint(10 / 0)'), (error) => {
    assert.equal(error.kind, "ZeroDivisionError");
    assert.equal(error.line, 2);
    assert.equal(error.msg, "division by zero");
    return true;
  });
});
// ---------- the same answers as real Python ----------

function printed(lines) {
  const runner = new MiniPy.Runner(lines.join("\n"));
  Array.from(runner.run());
  return runner.out;
}

test("numbers print as in real Python", () => {
  assert.equal(printed(["print(round(2.5), round(3.5), round(2.675, 2), round(7, 1))"]), "2 4 2.67 7\n");
  assert.equal(printed(["print(0.00001, 0.1 % 3, 100000000000000000.0)"]), "1e-05 0.1 1e+17\n");
  assert.equal(printed(["x = 7", "x %= 4", "print(x)"]), "3\n");
});

test("text in triple quotes keeps all its lines, and a backslash stays", () => {
  assert.equal(printed(['print("""a', "", '  b""")']), "a\n\n  b\n");
  assert.equal(printed(['print("C:\\\\work \\d")']), "C:\\work \\d\n");
});

test("a variable may have a name that JavaScript uses", () => {
  assert.equal(printed(["constructor = 3", "toString = 4", "print(constructor + toString)"]), "7\n");
  assert.throws(() => printed(["print(valueOf)"]), (error) => error.kind === "NameError");
});

test("curly quotes, text that never ends and numbers that are too big are explained", () => {
  assert.throws(() => printed(["print(“hi”)"]), (error) => error.msg.includes("straight quotes"));
  assert.throws(() => printed(["s = \"ab\"", "while True:", "    s = s + s"]), (error) => error.msg.includes("characters"));
  assert.throws(() => printed(["print(99999999999 * 99999999999)"]), (error) => error.kind === "NotInMiniPy");
  assert.throws(() => printed(["print(abs(\"a\"))"]), (error) => error.kind === "TypeError");
});
