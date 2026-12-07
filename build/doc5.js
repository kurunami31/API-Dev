/* Colour JSON specimens without touching the source text. */
(function () {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  document.querySelectorAll('pre.json').forEach((pre) => {
    const raw = pre.textContent;
    let out = '';
    let last = 0;

    raw.replace(
      /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?)/g,
      (match, str, colon, kw, num, offset) => {
        out += esc(raw.slice(last, offset));
        if (str) {
          out += colon
            ? '<span class="tk-k">' + esc(str) + '</span>' + esc(colon)
            : '<span class="tk-s">' + esc(str) + '</span>';
        } else if (kw) {
          out += '<span class="tk-b">' + kw + '</span>';
        } else {
          out += '<span class="tk-n">' + num + '</span>';
        }
        last = offset + match.length;
        return match;
      }
    );

    out += esc(raw.slice(last));
    pre.innerHTML = out;
  });
})();
