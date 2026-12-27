/*
  js/extra/save-file.js - lets a student keep what they made.

  The file is put together in the browser and goes straight to the Downloads
  folder. Nothing is sent anywhere.
*/
const SaveFile = (function () {
  "use strict";

  // A button that downloads one text file. getText is a function, so the file
  // holds what is in the code box when the button is pressed.
  function button(words, fileName, type, getText) {
    const node = Dom.make("button", "button", words);
    node.type = "button";
    node.addEventListener("click", function () {
      const address = URL.createObjectURL(new Blob([getText()], { type: type }));
      const link = Dom.make("a");
      link.href = address;
      link.download = fileName;
      link.click();
      setTimeout(function () { URL.revokeObjectURL(address); }, 1000);
    });
    return node;
  }

  return { button: button };
})();
