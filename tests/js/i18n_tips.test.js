// Every tooltip the pages can show has a Russian string in i18n.js, and every page loads the
// engine. A tooltip is its element's data-tip, with its title as the heading (tooltip.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { collect, unesc, uncomment } = require('./tips.cjs');
const { I18N, translator } = require('../../web/i18n.js');

const WEB = path.join(__dirname, '..', '..', 'web');
const pages = fs.readdirSync(WEB).filter(f => f.endsWith('.html'));
const page = name => fs.readFileSync(path.join(WEB, name), 'utf8');
const scratch = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ushi-tips-'));

test('tips.cjs follows the texts a page builds', () => {
  const dir = scratch();
  try {
    fs.copyFileSync(path.join(__dirname, 'fixtures', 'tips_page.txt'), path.join(dir, 'p.js'));
    assert.deepEqual(
      collect(dir),
      ['Describe', 'Describe Now.', 'Do not describe', 'Drag & drop <files> here.', 'Dash — here.', 'Dash:— done.', 'Needs A.', 'Needs B.', 'Needs X.\nA.', 'Needs X.\nB.', 'Nested X.', 'Nested Y.', 'Nested Z.', 'One.', 'Opens it.', 'Opens it. Keep it.', 'Same as `⌃⇧S`.', 'Script.&#10;Literal.', 'Tab here:\tend.', 'Tab:\tA.', 'Two.', 'Two lines.\nLine two.', 'Use C:\\new paths.', 'lit: &#10;'].sort((a, b) => a.localeCompare(b)),
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// A comment is told from code as JavaScript does: a // inside a string (a URL) is text, a /* inside
// a regular expression is not the start of one. What stands in a comment is not collected.
test('tips.cjs knows a comment from code, and keeps the text a string has', () => {
  const dir = scratch();
  try {
    fs.writeFileSync(path.join(dir, 'a.js'), [
      "const TIP = 'See https://example.com/a // not a comment';",
      "const CLEAN = /[&<>\"'/*]/g;   // a regular expression with quotes and slashes",
      "el.innerHTML = `<b data-tip=\"${TIP}\">`; /* a block comment",
      "   with a tip inside: data-tip=\"In a block.\" */",
      "if (x) /[\"']/; // a regular expression right after an if",
      "   // btn.title = 'Commented title';",
      "if (x) y / 2; // a division after an if: not a regular expression",
      "   // el.innerHTML = '<b data-tip=\"Commented after a division.\">';",
      "for (let i = 0; i < n; i++) { s += t.dur / 60; } // el.innerHTML = '<b data-tip=\"Commented after a loop.\">';",
      // a division after a property called like a keyword: the comment on the next line is a comment
      "const ratio = box.in / 2;",
      "// el.innerHTML = '<i data-tip=\"After a keyword division.\">';",
      "const g = obj.return / 2;",
      "   // el.innerHTML = '<i data-tip=\"After a return division.\">';",
      "el.innerHTML = '<i data-tip=\"After it.\">';",
    ].join('\n'));
    assert.deepEqual(collect(dir), ['After it.', 'See https://example.com/a // not a comment']);
    assert.deepEqual(collect(dir, 'title'), []);
    // the script a page carries inside its HTML: its comments are not code either; a property of the
    // script set in single quotes is read, not refused (an attribute in single quotes is)
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), [
      '<button data-tip="Static.">x</button>',
      "<script>// el.innerHTML = '<b data-tip=\"In a comment.\">';</script>",
      "<script>btn.title = 'Set inline.';</script>",
      "<script>btn.title='Tight inline.';</script>",
      '<!-- <button data-tip="In an HTML comment.">y</button> -->',
    ].join('\n'));
    assert.deepEqual(collect(dir), ['Static.']);
    assert.deepEqual(collect(dir, 'title'), ['Set inline.', 'Tight inline.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// An attribute as a page reads it: in capitals, with spaces around its "=" (HTML cares for
// neither). Another attribute whose name ends the same way is not a tip.
test('tips.cjs reads an attribute written in capitals, or with spaces around its "="', () => {
  const dir = scratch();
  try {
    fs.writeFileSync(path.join(dir, 'p.html'), [
      '<button TITLE="Upper title" DATA-TIP = "Upper tip.">x</button>',
      '<button title\n  = "Spaced title" data-tip="Static.">y</button>',
      '<a data-title="Not a tip" title="A tip.">z</a>',
    ].join('\n'));
    assert.deepEqual(collect(dir), ['Static.', 'Upper tip.']);
    assert.deepEqual(collect(dir, 'title'), ['A tip.', 'Spaced title', 'Upper title']);
    fs.writeFileSync(path.join(dir, 'p.html'), '<button data-tip = Unquoted>x</button>');
    assert.throws(() => collect(dir), /an attribute not in double quotes: data-tip = Unquoted/);
    fs.writeFileSync(path.join(dir, 'p.html'), "<button title = 'Single quotes'>x</button>");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: title = 'Single/);
    // markup built of pieces: an attribute can open a string of it
    fs.rmSync(path.join(dir, 'p.html'));
    fs.writeFileSync(path.join(dir, 'a.js'), 'el.innerHTML = `<button ${c ? `disabled title="Not available." data-tip="No."` : `title="Also with 7" data-tip="Runs."`}>x</button>`;');
    assert.deepEqual(collect(dir), ['No.', 'Runs.']);
    assert.deepEqual(collect(dir, 'title'), ['Also with 7', 'Not available.']);
    // capitals in a form the tool does not read, in a string of a script: refused all the same
    fs.writeFileSync(path.join(dir, 'a.js'), 'el.innerHTML = "<button TITLE=\'x\'>";');
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: TITLE='x'/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// What is not a tip set in a form the tool does not read is not refused: a read, a comparison, a
// parameter of a URL, a title that is the default value of a parameter, of an entry, of a variable.
test('tips.cjs does not refuse what is not a tip: a read, a comparison, a URL parameter, a default value', () => {
  const dir = scratch();
  try {
    fs.writeFileSync(path.join(dir, 'a.js'), [
      "const cur = el.dataset['tip'];",
      "const was = el['title'];",
      "if (el['title'] == x) y();",
      "function f(title = 'Fallback') { return title; }",
      "const { title = 'Fallback' } = o;",
      "let title = 'Fallback';",
      'el.innerHTML = \'<b data-tip="Real tip.">b</b>\';',
    ].join('\n'));
    assert.deepEqual(collect(dir), ['Real tip.']);
    assert.deepEqual(collect(dir, 'title'), []);
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), '<a href="https://example.com/?title=Main&amp;x=1" data-tip="A link.">x</a>');
    assert.deepEqual(collect(dir), ['A link.']);
    assert.deepEqual(collect(dir, 'title'), []);
    // the parameter of a URL in a string of a script is no attribute either. The same word as a
    // path is refused: a page reads <x/title=Main> as an attribute, and the tool cannot tell the two apart
    fs.rmSync(path.join(dir, 'p.html'));
    fs.writeFileSync(path.join(dir, 'a.js'), "const u = host + '/?q=x&title=Main';");
    assert.deepEqual(collect(dir, 'title'), []);
    fs.writeFileSync(path.join(dir, 'a.js'), "const u = host + '/title=Main';");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: title=Main/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// What stands in a page's style is not markup: a selector's [data-tip] names the attribute.
test('tips.cjs does not read a selector in a style as a tip', () => {
  const dir = scratch();
  try {
    fs.writeFileSync(path.join(dir, 'p.html'), [
      '<style>',
      '[data-tip="Styled tip."]:hover::after { content: ""; }',
      "[data-tip='x']:hover { opacity: 1; }",
      // markup in the text of a style is the style's too, not a tag of the page (a selector outside
      // a tag is not read as one in any case: it is this that the blanking of a style is for)
      '.tip::after { content: \'<i data-tip="In a style.">\'; }',
      '</style>',
      '<button data-tip="Real tip.">x</button>',
    ].join('\n'));
    assert.deepEqual(collect(dir), ['Real tip.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('tips.cjs keeps the words around data in a title, and drops a title that is data alone', () => {
  const dir = scratch();
  try {
    fs.copyFileSync(path.join(__dirname, 'fixtures', 'tips_page.txt'), path.join(dir, 'p.js'));
    // the helper's body: 'Import', or any entry of WHAT (through a variable index); two escaped pieces in one title
    const titles = ['7 task(s) in progress', '7 - see the Log', '7 and 7 - see the Log', '7 · built 7', '7: waiting for its turn', 'Describe', 'Do not describe', 'Hide the line', 'Hide the shot', 'Import', 'Main window', 'On hold', 'Show the line', 'Show the shot'];
    assert.deepEqual(collect(dir, 'title'), titles.sort((a, b) => a.localeCompare(b)));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('tips.cjs refuses what it cannot tell: a text in data-tip it cannot read, a text constant defined twice', () => {
  const dir = scratch();
  try {
    fs.copyFileSync(path.join(__dirname, 'fixtures', 'tips_page.txt'), path.join(dir, 'p.js'));
    fs.appendFileSync(path.join(dir, 'p.js'), '\nel.innerHTML = `<button data-tip="${esc(t.error)}: why">`;\n');
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of/);
    // the fixture whole again: what follows depends on the file it writes itself, not on the order the directory lists
    fs.copyFileSync(path.join(__dirname, 'fixtures', 'tips_page.txt'), path.join(dir, 'p.js'));
    // in a template literal, where a ${…} is an expression of its own
    fs.writeFileSync(path.join(dir, 'a.js'), "const TIP = 'One.';\nconst TIP = { a: 'A.' };\nel.innerHTML = `<button data-tip=\"${TIP.a}\">`;");
    assert.throws(() => collect(dir), /TIP is defined twice/);
    fs.writeFileSync(path.join(dir, 'a.js'), "const TIP = 'One.';\nel.innerHTML = `<button data-tip=\"${TIP.length}\">`;");
    assert.throws(() => collect(dir), /TIP\.length is not a text of TIP/);
    fs.writeFileSync(path.join(dir, 'a.js'), "const TIP = { a: ['One.', 'Two.'] };\nel.innerHTML = `<button data-tip=\"${TIP.a[2]}\">`;");
    assert.throws(() => collect(dir), /TIP\.a\[2\] is not a text of TIP/);
    // set from the script: read as strictly as the attribute
    fs.writeFileSync(path.join(dir, 'a.js'), 'btn.dataset.tip = t.error;');
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of: t\.error/);
    // a form that is not read at all is refused, not skipped
    fs.writeFileSync(path.join(dir, 'a.js'), "el.setAttribute('title', 'Set this way');");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: setAttribute/);
    fs.writeFileSync(path.join(dir, 'a.js'), "Object.assign(btn, { title: 'Set this way' });");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: Object\.assign/);
    // with a call of its own in the way: read to the end of the call all the same
    fs.writeFileSync(path.join(dir, 'a.js'), "Object.assign(btn, make(x), { title: 'Set this way' });");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: Object\.assign/);
    // with the key of a data-tip
    fs.writeFileSync(path.join(dir, 'a.js'), "Object.defineProperty(btn, 'data-tip', { value: 'Hidden.' });");
    assert.throws(() => collect(dir), /a form this tool does not read: Object\.defineProperty/);
    // through a bracket, whatever the operator sets it: "=" is looked at above, the others here
    fs.writeFileSync(path.join(dir, 'a.js'), 'el["title"] += \' Missed suffix.\';');
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: \["title"\] \+=/);
    fs.writeFileSync(path.join(dir, 'a.js'), "el['dataset'].tip ||= 'Or tip.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \['dataset'\]\.tip \|\|=/);
    // single quotes escaped inside a string of the script
    fs.writeFileSync(path.join(dir, 'a.js'), "el.innerHTML = '<b title=\\'In single quotes, escaped.\\'>b</b>';");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: title=\\'/);
    // an index followed by an operator is no chain of entries: said so, not read as a strange one
    fs.writeFileSync(path.join(dir, 'a.js'), "const A = ['One.', 'Two.'];\nel.innerHTML = `<b data-tip=\"${A[0] && A[1]}\">`;");
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of: A\[0\] && A\[1\]/);
    fs.writeFileSync(path.join(dir, 'a.js'), "btn['title'] = 'Set this way';");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: \['title'\]/);
    // the data-tip through a bracket after a dot; a dataset whole, with its tip among what is assigned
    fs.writeFileSync(path.join(dir, 'a.js'), "el.dataset['tip'] = 'Hidden.';");
    assert.throws(() => collect(dir), /a form this tool does not read: dataset\['tip'\] =/);
    fs.writeFileSync(path.join(dir, 'a.js'), "el['data-tip'] = 'Hidden.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \['data-tip'\] =/);
    fs.writeFileSync(path.join(dir, 'a.js'), "el['data-tip'] += 'More.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \['data-tip'\] \+=/);
    fs.writeFileSync(path.join(dir, 'a.js'), "Object.assign(btn.dataset, { tip: 'Hidden.' });");
    assert.throws(() => collect(dir), /a form this tool does not read: Object\.assign/);
    // an attribute of a page in single quotes (raw markup in a file of script is nothing the tool
    // reads: it is neither the markup of a page nor a string of the script)
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), "<a data-tip='In single quotes'>x</a>");
    assert.throws(() => collect(dir), /a form this tool does not read: data-tip=/);
    fs.rmSync(path.join(dir, 'p.html'));
    // markup in a string is markup all the same
    fs.writeFileSync(path.join(dir, 'a.js'), "el.innerHTML = `<b data-tip='In single quotes'>`;");
    assert.throws(() => collect(dir), /a form this tool does not read: data-tip='/);
    // the data-tip reached through brackets, as the title can be
    fs.writeFileSync(path.join(dir, 'a.js'), 'el["dataset"]["tip"] = \'Hidden.\';');
    assert.throws(() => collect(dir), /a form this tool does not read: \["dataset"\]\["tip"\]/);
    fs.writeFileSync(path.join(dir, 'a.js'), "el['dataset'].tip = 'Hidden.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \['dataset'\]\.tip/);
    // a text glued together out of several strings, in either quote of the script
    fs.writeFileSync(path.join(dir, 'a.js'), "el.innerHTML = '<b data-tip=\"Line ' + n + '.\">';");
    assert.throws(() => collect(dir), /a value no quote closes/);
    fs.writeFileSync(path.join(dir, 'a.js'), 'el.innerHTML = "<b data-tip=\\"" + TIP + "\\">";');
    assert.throws(() => collect(dir), /a form this tool does not read: data-tip=\\"/);
    fs.writeFileSync(path.join(dir, 'a.js'), 'el.innerHTML = "<b title=\\"" + t.name + "\\">";');
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: title=\\"/);
    // a tip set through a property it is not read from, or with an operator that is not "="
    fs.writeFileSync(path.join(dir, 'a.js'), "Object.defineProperty(btn, 'title', { value: 'Hidden.' });");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: Object\.defineProperty/);
    fs.writeFileSync(path.join(dir, 'a.js'), "btn.dataset.tip ||= 'Or.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \.dataset\.tip \|\|=/);
    fs.writeFileSync(path.join(dir, 'a.js'), "btn.title ??= 'Nullish.';");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: \.title \?\?=/);
    // an attribute of a page whose value is not in double quotes
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), '<button data-tip=Unquoted>x</button>');
    assert.throws(() => collect(dir), /an attribute not in double quotes: data-tip=Unquoted/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// The script a page carries inside its HTML is read where it stands in the page: after markup
// too, every position the page's own (it was read from the start of the page once, and the tip
// set after a line of markup was lost); in capitals, as a page may write them (a <STYLE> in
// capitals is not markup either). What stands in its strings is not code: a help text that
// mentions a form is left alone, as in any script.
test('tips.cjs reads the script a page carries inside its HTML where it stands', () => {
  const dir = scratch();
  const html = s => fs.writeFileSync(path.join(dir, 'p.html'), s);
  try {
    html('<p>hello</p><script>btn.dataset.tip = "Dropped tip.";</script><script>const s = "Long text";</script>');
    assert.deepEqual(collect(dir), ['Dropped tip.']);
    html('<SCRIPT>btn.dataset.tip = "Upper script.";</SCRIPT>\n<STYLE>[data-tip="Styled."]:hover::after { content: ""; }</STYLE>\n<button data-tip="Real.">x</button>');
    assert.deepEqual(collect(dir), ['Real.', 'Upper script.']);
    html("<p>x</p><script>const HELP = \"Call el.setAttribute('title', 'x')\";</script>");
    assert.deepEqual(collect(dir), []);
    assert.deepEqual(collect(dir, 'title'), []);
    html("<script>const MSG = \"el.title = 'Not a tip';\";</script>");
    assert.deepEqual(collect(dir, 'title'), []);
    html("<script>el.innerHTML = '<b data-tip=\"Line ' + n + '.\">';</script>");
    assert.throws(() => collect(dir), /a value no quote closes/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// The code of a script is not markup, and the text of a page is not an attribute: a constant, a
// variable or a default value called title is no tip (a tip set from the script is read as
// "control.title = …"), and "title=" in the text of a page or in the value of another attribute is
// none. (Each was refused as a form not read, or collected as a title.)
test('tips.cjs does not take the code of a script for markup, nor the text of a page for an attribute', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js('const title = "Not a tooltip 1"; const { title = "Not a tooltip 3" } = o;');
    assert.deepEqual(collect(dir, 'title'), []);
    js('let title = ""; if (ok) title = \'Reassigned local\'; const { name: title = \'Renamed destructuring\' } = o;');
    assert.deepEqual(collect(dir), []);
    assert.deepEqual(collect(dir, 'title'), []);
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), '<script>const title = x;</script>\n<p>Pass title=foo in the URL</p>\n<input placeholder="title=Main">');
    assert.deepEqual(collect(dir), []);
    assert.deepEqual(collect(dir, 'title'), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// A quote inside a regular expression literal does not open a string: the code goes on after it,
// and a comment further on is a comment. (The rest of the file was read as one string once, and a
// tip out of a comment was collected.) A regular expression right after the head of an if, and
// one inside the ${…} of a template literal, are told the same.
test('tips.cjs tells a comment from code around a quote inside a regular expression', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js('if (a[0]) /[/*]/.test(x);\nfunction g(b) { return `${/[/*]/.test(b) ? "Yes" : "No"}`; }');
    assert.deepEqual(collect(dir), []);
    js('if (a[0]) /\'/.test(x);\n// el.innerHTML = \'<b data-tip="Leaked from comment!"></b>\';\nconst z = \'close\';\nbtn.dataset.tip = "Real tip.";');
    assert.deepEqual(collect(dir), ['Real tip.']);
    js('function g(b) { return `${/\'/.test(b)}`; }\n// el.innerHTML = `<b data-tip="Commented tip!"></b>`;\nconst x = \'close\';\nbtn.dataset.tip = "Real tip.";');
    assert.deepEqual(collect(dir), ['Real tip.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// Markup in a template literal: an attribute right after a "}" of the template, with spaces
// around its "="; a value made of branches with quotes of their own (the value runs on to the
// quote that closes it, not to the first one met). Single quotes after a "}" are refused as
// anywhere else.
test('tips.cjs reads an attribute of markup in a template literal wherever it stands', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js('el.innerHTML = `<button ${disabled ? "disabled " : ""}data-tip="Saves the file.">`;');
    assert.deepEqual(collect(dir), ['Saves the file.']);
    js('el.innerHTML = `<button ${disabled ? "disabled " : ""}data-tip = "Spaced.">`;');
    assert.deepEqual(collect(dir), ['Spaced.']);
    js('el.innerHTML = `<button title="${on ? "Stop recording" : "Start recording"}">`;');
    assert.deepEqual(collect(dir, 'title'), ['Start recording', 'Stop recording']);
    js('el.innerHTML = `<button data-tip="${on ? "Turn off." : "Turn on."}">`;');
    assert.deepEqual(collect(dir), ['Turn off.', 'Turn on.']);
    js('el.innerHTML = `<button ${x}title="Save">`;');
    assert.deepEqual(collect(dir, 'title'), ['Save']);
    js("el.innerHTML = `<b ${x}data-tip='Single'>`;");
    assert.throws(() => collect(dir), /a form this tool does not read: data-tip='/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// An escaped double quote in a string is no attribute in a form not read: it is left alone in a
// help text, and an attribute's value that has one is read to the quote that closes the value.
// (Every string with one in it was refused once.)
test('tips.cjs is not put off by an escaped double quote in a string', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js('const HELP = "Press \\"Enter\\" to send";\nconst j = \'{"a": 1}\';\nconst k = "{\\"a\\": 1}";');
    assert.deepEqual(collect(dir), []);
    assert.deepEqual(collect(dir, 'title'), []);
    js('el.innerHTML = `<b data-tip="He said \\"hi\\"">x</b>`;');
    assert.deepEqual(collect(dir), ['He said "hi"']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// The index of a constant's entry, as JavaScript reads it: in parentheses, with spaces around it
// (inside the ${…} too), a ternary of indexes one inside another. One that names no entry is an
// error; a ternary of them names those entries, not every entry of the constant.
test('tips.cjs reads an index in parentheses or with spaces, and a ternary of indexes', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("const T = { a: 'A.' }; el.innerHTML = `<b data-tip=\"${T[('missing')]}\">`;");
    assert.throws(() => collect(dir), /T\[\('missing'\)\] is not a text of T/);
    js("const T = { a: 'A.' }; el.innerHTML = `<b data-tip=\"${T[ 'a' ]}\">`;");
    assert.deepEqual(collect(dir), ['A.']);
    js("const T = { a: 'A.' }; el.innerHTML = `<b data-tip=\"${ T.a }\">`;");
    assert.deepEqual(collect(dir), ['A.']);
    js("const T = { claude: 'C.', noClaude: 'N.', other: 'Unused.', api: 'A.' };\nel.innerHTML = `<b data-tip=\"${T[id === 'claude' ? (a.claude ? 'claude' : 'noClaude') : 'api']}\">`;");
    assert.deepEqual(collect(dir), ['A.', 'C.', 'N.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// What a statement assigns: up to its ";" or to the bracket that closes what stands before the
// statement (a set inside braces, inside a callback's arrow). "'' || x" is x: an empty text is no
// text. A helper's call with something after it, and a template literal that is not the whole
// expression, are not read: an error, not a silence.
test('tips.cjs reads what a statement assigns up to its end', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("if (x) { btn.title = 'Save file' }\nnext();");
    assert.deepEqual(collect(dir, 'title'), ['Save file']);
    js("arr.forEach(b => b.title = 'Save file');");
    assert.deepEqual(collect(dir, 'title'), ['Save file']);
    js("btn.dataset.tip = '' || 'Fallback.';");
    assert.deepEqual(collect(dir), ['Fallback.']);
    // the helper is one the page defines: the refusal is about what follows its call, not about a name unknown
    js("const tipOf = k => 'T.';\nbtn.dataset.tip = tipOf(k) ?? 'Fallback.';");
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of: tipOf\(k\) \?\? 'Fallback\.'/);
    js('btn.dataset.tip = `A.` ?? `B.`;');
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of: `A\.` \?\? `B\.`/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// An attribute's value inside a template literal ends at the template's backtick: a value still
// open there is glued to what follows the template, a form this tool does not read. (It was read
// as one text, the next string included.) A backtick of its own is text: escaped in a template,
// raw in a single-quoted string.
test('tips.cjs ends an attribute value at the backtick of its template, and reads a backtick as text', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js('el.innerHTML = `<b data-tip="A.` + `B.">x</b>`;');
    assert.throws(() => collect(dir), /a value no quote closes/);
    js('el.innerHTML = `<b title="A.` + \'B.">\';');
    assert.throws(() => collect(dir, 'title'), /a value no quote closes/);
    js('el.innerHTML = \'<b data-tip="A.\' + `B.">x</b>`;');
    assert.throws(() => collect(dir), /a value no quote closes|a form this tool does not read/);
    js('el.innerHTML = `<b data-tip="Same as \\`⌃⇧S\\`.">x</b>`;');
    assert.deepEqual(collect(dir), ['Same as `⌃⇧S`.']);
    js('el.innerHTML = \'<b data-tip="Same as `⌃⇧S`.">x</b>\';');
    assert.deepEqual(collect(dir), ['Same as `⌃⇧S`.']);
    js('el.innerHTML = `<b data-tip="A.">x</b>` + `<b data-tip="B.">y</b>`;');
    assert.deepEqual(collect(dir), ['A.', 'B.']);
    // the same in the script a page carries inside its HTML
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), '<script>el.innerHTML = `<b data-tip="A.` + `B.">x</b>`;</script>');
    assert.throws(() => collect(dir), /a value no quote closes/);
    // its backtick is text there too: raw in a string in quotes, escaped in a template. With the
    // escape it is read once, as the string's text: not a second time as the page's markup, where
    // the escape would still be in it
    fs.writeFileSync(path.join(dir, 'p.html'), "<script>el.innerHTML = '<b data-tip=\"Use ` here\">x</b>';</script>");
    assert.deepEqual(collect(dir), ['Use ` here']);
    fs.writeFileSync(path.join(dir, 'p.html'), '<script>el.innerHTML = `<b data-tip="Use \\` here">x</b>`;</script>');
    assert.deepEqual(collect(dir), ['Use ` here']);
    // a template in pieces: the value goes on from one piece to the next, over the expression
    fs.writeFileSync(path.join(dir, 'p.html'), "<script>\nconst N = 'X.';\nel.innerHTML = `<b data-tip=\"A.${N}B.\">y</b>`;</script>");
    assert.deepEqual(collect(dir), ['A.X.B.']);
    fs.writeFileSync(path.join(dir, 'p.html'), "<script>const t = 'x';</script>\n<button data-tip=\"Markup.\">y</button>");
    assert.deepEqual(collect(dir), ['Markup.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// Glued the classic way: the quote that opens the value is the string's own closing one, and the
// rest of the markup comes after a "+". (It was read as a text: " + x + ".) Or the value opens
// inside the string and closes only outside of it. (It was read across the code in between.)
test('tips.cjs refuses a value that does not lie inside its string', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js('el.innerHTML = "<b data-tip=" + x + ">";');
    assert.throws(() => collect(dir), /a value no quote closes/);
    js('el.innerHTML = "<b title=" + x + ">";');
    assert.throws(() => collect(dir, 'title'), /a value no quote closes/);
    js("el.innerHTML = '<b data-tip=\"A.'; const q = \"B.\";");
    assert.throws(() => collect(dir), /a value no quote closes/);
    js("el.innerHTML = '<b title=\"A.'; const q = \"B.\";");
    assert.throws(() => collect(dir, 'title'), /a value no quote closes/);
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), "<script>el.innerHTML = '<b data-tip=\"A.';</script><button data-tip=\"Real.\">x</button>");
    assert.throws(() => collect(dir), /a value no quote closes/);
    // a value whole inside its string is read, in either kind of quotes
    fs.rmSync(path.join(dir, 'p.html'));
    js('el.innerHTML = \'<b data-tip="A.">x</b>\';');
    assert.deepEqual(collect(dir), ['A.']);
    js('el.innerHTML = `<b data-tip="A.">x</b>`;');
    assert.deepEqual(collect(dir), ['A.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// An apostrophe beside a "+" is a character of the text ("Press '+' to add"), on a page and in a
// script alike. (In a script it was refused as glue: a guard in expand() saw the apostrophe next
// to the "+" and nothing else. Glue never came to that guard: its closing quote stands in the next
// string, or nowhere, and is refused before, in collect().)
test('tips.cjs reads an apostrophe beside a "+" as a character of the text', () => {
  const dir = scratch();
  const js = s => { fs.rmSync(path.join(dir, 'p.html'), { force: true }); fs.writeFileSync(path.join(dir, 'a.js'), s); };
  const html = s => { fs.rmSync(path.join(dir, 'a.js'), { force: true }); fs.writeFileSync(path.join(dir, 'p.html'), s); };
  try {
    js('el.innerHTML = `<b data-tip="Press \'+\' to add">x</b>`;');
    assert.deepEqual(collect(dir), ["Press '+' to add"]);
    js("el.innerHTML = '<b data-tip=\"Press \\' + \\' to add\">x</b>';");
    assert.deepEqual(collect(dir), ["Press ' + ' to add"]);
    js('el.innerHTML = `<b title="It\\\'s A + B">x</b>`;');
    assert.deepEqual(collect(dir, 'title'), ["It's A + B"]);
    js('el.innerHTML = \'<b title="It\\\'s A + B">x</b>\';');
    assert.deepEqual(collect(dir, 'title'), ["It's A + B"]);
    html('<b data-tip="Press \'+\' to add">x</b>');
    assert.deepEqual(collect(dir), ["Press '+' to add"]);
    html('<script>el.innerHTML = `<b data-tip="Press \'+\' to add">x</b>`;</script>');
    assert.deepEqual(collect(dir), ["Press '+' to add"]);
    html("<script>el.innerHTML = '<b data-tip=\"Press \\' + \\' to add\">x</b>';</script>");
    assert.deepEqual(collect(dir), ["Press ' + ' to add"]);
    html("<script>el.innerHTML = `<b title=\"It's A + B\">x</b>`;</script>");
    assert.deepEqual(collect(dir, 'title'), ["It's A + B"]);
    // glue is refused all the same: its closing quote stands in the next string, or nowhere
    js("el.innerHTML = '<b data-tip=\"A' + n + ' files\">x</b>';");
    assert.throws(() => collect(dir), /a value no quote closes/);
    js("el.innerHTML = '<b title=\"A' + n + ' files\">x</b>';");
    assert.throws(() => collect(dir, 'title'), /a value no quote closes/);
    html("<script>el.innerHTML = `${c ? '<b data-tip=\"' + T + '\">' : ''}`;</script>");
    assert.throws(() => collect(dir), /a value no quote closes/);
    // an expression in a template that is no text is an error, not a character of the text
    js('el.innerHTML = `<b data-tip="A${n} files">x</b>`;');
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of: n/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// A page takes a "/" between a tag's name and its attribute for a whitespace (<b/data-tip="…"> is
// read like <b data-tip="…">): the tool reads it there too, and once (it was skipped in a script
// file, and in a page's own script it was read a second time, as the page's markup, escapes whole).
// A regular expression is not looked into at all: markup in one is code, not a page (in the script
// a page carries inside its HTML too: there a title in one was refused, and a data-tip read as a text).
test('tips.cjs reads an attribute written after a solidus, and nothing inside a regular expression', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("el.innerHTML = '<b/data-tip=\"A.\">x</b>';");
    assert.deepEqual(collect(dir), ['A.']);
    js("el.innerHTML = '<b/title=\"T.\">x</b>';");
    assert.deepEqual(collect(dir, 'title'), ['T.']);
    js("el.innerHTML = '<b/data-tip=\"A.';");
    assert.throws(() => collect(dir), /a value no quote closes/);
    js("el.innerHTML = \"<b/data-tip='A'>x</b>\";");
    assert.throws(() => collect(dir), /a form this tool does not read: data-tip='A'/);
    js("el.innerHTML = '<b/data-tip=A>x</b>';");
    assert.throws(() => collect(dir), /a form this tool does not read: data-tip=A/);
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), "<script>el.innerHTML = '<b/data-tip=\"L1\\nL2\">x</b>';</script>");
    assert.deepEqual(collect(dir), ['L1\nL2']);
    // a regular expression: neither read nor refused for the markup it holds
    fs.rmSync(path.join(dir, 'p.html'));
    js('if (/title=([^&]+)/.test(location.search)) x();');
    assert.deepEqual(collect(dir, 'title'), []);
    js('const RE = /<b title="([^"]+)">/;');
    assert.deepEqual(collect(dir, 'title'), []);
    js('const RE = /<b title="Names ([^"]+)">/;');
    assert.deepEqual(collect(dir, 'title'), []);
    js("const RE = /<div data-tip='x'>/;");
    assert.deepEqual(collect(dir), []);
    // with real markup in a string next to it; a bare dollar sign in a text is text
    js("const RE = /<div data-tip='x'>/; el.innerHTML = '<b data-tip=\"Costs $5 and $10.\">x</b>';");
    assert.deepEqual(collect(dir), ['Costs $5 and $10.']);
    // the same in the script a page carries inside its HTML, with the page's own markup next to it
    fs.rmSync(path.join(dir, 'a.js'));
    const html = s => fs.writeFileSync(path.join(dir, 'p.html'), s);
    html("<script>const RE = /<b title='y'>/;</script>");
    assert.deepEqual(collect(dir, 'title'), []);
    html('<script>const RE = /<b data-tip="From a regular expression.">/;</script>');
    assert.deepEqual(collect(dir), []);
    html('<script>s = s.replace(/<b data-tip=\'x\' title="y">/g, \'\');</script>\n<button data-tip="Real." title="A title.">y</button>');
    assert.deepEqual(collect(dir), ['Real.']);
    assert.deepEqual(collect(dir, 'title'), ['A title.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// A regular expression can start with "=" (s.split(/=/)): a regular expression all the same. (The
// "/" was taken for a division when "=" followed, and the "/" that closes the regular expression
// opened one: it ran on to the next "/" of the script, and a tip written in between was lost, or
// the script was refused.)
test('tips.cjs reads a regular expression that starts with "=" as one', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("const a = s.split(/=/);\nel.innerHTML = '<b data-tip=\"Late tip.\">x';");
    assert.deepEqual(collect(dir), ['Late tip.']);
    js("el.innerHTML = '<b data-tip=\"Early tip.\">x';\nconst a = s.split(/=/);\nel.innerHTML = '<b data-tip=\"Late tip.\">x</b>';");
    assert.deepEqual(collect(dir), ['Early tip.', 'Late tip.']);
    js("x(replace(/=/g, s), y);\nel.innerHTML = '<b data-tip=\"T.\">x</b>';");
    assert.deepEqual(collect(dir), ['T.']);
    js("const eq = /^==/;\nbtn.dataset.tip = 'After.';");
    assert.deepEqual(collect(dir), ['After.']);
    // what is broken after such a regular expression is refused as before, not hidden
    js("const a = s.split(/=/);\nel.innerHTML = '<b data-tip=\"A.';");
    assert.throws(() => collect(dir), /a value no quote closes/);
    js("const a = s.split(/=/);\nbtn.dataset.tip = later;");
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of: later/);
    // the "/=" of a division divides: after a name, an index, a call, "++" and "--"
    js("for (let i = 0; i < n; i /= 2) el.innerHTML = '<b data-tip=\"T.\">x</b>';");
    assert.deepEqual(collect(dir), ['T.']);
    js("a[0] /= 2; o.k /= f(n); el.innerHTML = '<b data-tip=\"T.\">x</b>';");
    assert.deepEqual(collect(dir), ['T.']);
    js("a++; b--;\nconst r = a++ / b-- / 2; el.innerHTML = '<b data-tip=\"T.\">x</b>';");
    assert.deepEqual(collect(dir), ['T.']);
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), "<script>const a = s.split(/=/); el.innerHTML = '<b title=\"T.\">x</b>';</script>");
    assert.deepEqual(collect(dir, 'title'), ['T.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// A ${…} is an expression in a template literal alone. In the markup of a page and in a string in
// quotes it is text, shown as it stands. (It was read as an expression there too: a text became
// another one, a constant's or the stand-in for data, or was refused.)
test('tips.cjs reads a ${…} as an expression in a template literal alone', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("const TIP = 'One.';\nel.innerHTML = '<b data-tip=\"${TIP}\">x</b>';");
    assert.deepEqual(collect(dir), ['${TIP}']);
    js("el.innerHTML = '<b data-tip=\"Costs ${5} now.\">x</b>' + y;");
    assert.deepEqual(collect(dir), ['Costs ${5} now.']);
    // set from the script, in a string in quotes
    js("const TIP = 'One.';\nbtn.title = 'Was ${TIP}.';");
    assert.deepEqual(collect(dir, 'title'), ['Was ${TIP}.']);
    // in a page: its markup, and a string of its own script
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), "<b data-tip=\"Use ${name} for the name.\">x</b>");
    assert.deepEqual(collect(dir), ['Use ${name} for the name.']);
    fs.writeFileSync(path.join(dir, 'p.html'), "<script>const TIP = 'One.';\nel.innerHTML = '<b data-tip=\"${TIP}\">x</b>';</script>");
    assert.deepEqual(collect(dir), ['${TIP}']);
    fs.rmSync(path.join(dir, 'p.html'));
    // in a template literal it is an expression; one that a backslash escapes is text
    js("const TIP = 'One.';\nel.innerHTML = `<b data-tip=\"A. ${TIP} B.\">x</b>`;");
    assert.deepEqual(collect(dir), ['A. One. B.']);
    js("const TIP = 'One.';\nel.innerHTML = `<b data-tip=\"\\${TIP}\">x</b>`;");
    assert.deepEqual(collect(dir), ['${TIP}']);
    js("const TIP = 'One.';\nel.innerHTML = `<b data-tip=\"a\\\\${TIP} end.\">x</b>`;");
    assert.deepEqual(collect(dir), ['a\\One. end.']);
    // inside an expression of a template, a string in quotes keeps its ${…} as text
    js("el.innerHTML = `<b data-tip=\"${ok ? 'x ${y} z' : 'q'}\">x</b>`;");
    assert.deepEqual(collect(dir), ['q', 'x ${y} z']);
    // what is not a text is refused in a template, as before
    js("el.innerHTML = `<b data-tip=\"${btn.length}\">`;");
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of/);
    // a title: its text keeps a literal ${…}, where an expression becomes the stand-in for data
    js("el.innerHTML = '<b title=\"Costs ${5} now.\">x</b>';");
    assert.deepEqual(collect(dir, 'title'), ['Costs ${5} now.']);
    js("el.innerHTML = `<b title=\"Costs ${n} now.\">x</b>`;");
    assert.deepEqual(collect(dir, 'title'), ['Costs 7 now.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// A "/" after "of", "await" or "yield": in the head of a for, in an async function, in a
// generator they are keywords, and a regular expression follows; as names ("const of = 5", outside
// an async function and a generator) the "/" divides. (All three were read as keywords: the
// "regular expression" ran on to a "/", and a tip set on that line was lost, or one out of a
// comment collected.)
test('tips.cjs reads "of", "await" and "yield" before a "/" as JavaScript does', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("const of = 5;\nconst r = of / 2; btn.dataset.tip = 'Same line.'; // tail");
    assert.deepEqual(collect(dir), ['Same line.']);
    js("const of = 5;\nconst r = of / 2; // btn.title = 'Commented.';");
    assert.deepEqual(collect(dir, 'title'), []);
    js("const of = 5;\nconst r = of / 2; // el.setAttribute('title', 'No.');");
    assert.deepEqual(collect(dir, 'title'), []);
    js("for (const m of /[a-z]+/.exec(s)) { use(m); }\nbtn.dataset.tip = 'After the loop.';");
    assert.deepEqual(collect(dir), ['After the loop.']);
    js("for (const m of /[a-z]+/.exec(s)) btn.dataset.tip = 'In the loop.';");
    assert.deepEqual(collect(dir), ['In the loop.']);
    js("const await = 1;\nconst r = await / 2; btn.dataset.tip = 'Same line.'; // tail");
    assert.deepEqual(collect(dir), ['Same line.']);
    js("const yield = 1;\nconst r = yield / 2; btn.dataset.tip = 'Same line.'; // tail");
    assert.deepEqual(collect(dir), ['Same line.']);
    js("async function f() { if (await /a/.test(s)) g(); }\nbtn.dataset.tip = 'After await.';");
    assert.deepEqual(collect(dir), ['After await.']);
    js("function* g() { yield /a/.exec(s); }\nbtn.dataset.tip = 'After yield.';");
    assert.deepEqual(collect(dir), ['After yield.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// What is taken for a regular expression must be one. A division taken for one runs on to the
// next "/" (the first one of a "//" comment too): with a name in the place of the "regular
// expression" the code no longer compiles. Refused, not read. A regular expression of the page's
// own can end there as well, the second "/" dividing: that one is read as JavaScript reads it.
test('tips.cjs refuses a division that it took for a regular expression', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("const x = {} / 2; btn.dataset.tip = 'Never read.'; const s = a / b;");
    assert.throws(() => collect(dir), /cannot tell its text from its code/);
    js("const x = {} / 2;\nbtn.dataset.tip = 'Never read.'; // tail");
    assert.throws(() => collect(dir), /cannot tell its text from its code/);
    js("function f() {}\n/ 2; y = 1 // tail\nbtn.dataset.tip = 'After.';");
    assert.deepEqual(collect(dir), ['After.']);
    // a regular expression followed by a comment with no space in between, by its flags
    js("const re = /a/// comment\n; btn.dataset.tip = 'After.';");
    assert.deepEqual(collect(dir), ['After.']);
    js("const re = /a/gi/* c */;\nbtn.dataset.tip = 'After.';");
    assert.deepEqual(collect(dir), ['After.']);
    js("const r = /a/g / 2;\nbtn.dataset.tip = 'Flags.';");
    assert.deepEqual(collect(dir), ['Flags.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// What was taken for a comment must be a comment. With a "/*" that nothing closes the script is
// no code at all, and what stands after it is inside that comment: refused, not read as if the
// tips there were code. (The refusal stood, and no test asked for it.)
test('tips.cjs refuses a script whose comments cannot be told from its code', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("btn.dataset.tip = 'Before.';\n/* never closed\nbtn.dataset.tip = 'After.';");
    assert.throws(() => collect(dir), /cannot tell its comments from its code/);
    js("btn.title = 'Before.';\n/* never closed\nbtn.title = 'After.';");
    assert.throws(() => collect(dir, 'title'), /cannot tell its comments from its code/);
    // in a page's own script; the markup after it is not read in its place
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), "<script>btn.dataset.tip = 'Before.'; /* never closed</script><b data-tip=\"Page tip.\">x</b>");
    assert.throws(() => collect(dir), /cannot tell its comments from its code/);
    // a comment that is closed takes nothing with it
    fs.writeFileSync(path.join(dir, 'p.html'), "<script>btn.dataset.tip = 'Before.'; /* a comment */ btn.dataset.tip = 'After.';</script>");
    assert.deepEqual(collect(dir), ['After.', 'Before.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// A page is read as a browser reads it. An HTML comment belongs to the markup alone: inside a
// script "<!--" is a comment of JavaScript, to the end of its line. Blanked as if it were the
// page's, it took code with it, and the tips with that, quietly: a script between its marks, a
// closing tag, the script after. (Found by a reviewer in cycle 21; no page had it.)
test('tips.cjs reads a page as a browser does: an HTML comment is the markup\'s alone', () => {
  const dir = scratch();
  const page = s => { fs.rmSync(path.join(dir, 'a.js'), { force: true }); fs.writeFileSync(path.join(dir, 'p.html'), s); };
  const js = s => { fs.rmSync(path.join(dir, 'p.html'), { force: true }); fs.writeFileSync(path.join(dir, 'a.js'), s); };
  const refused = /cannot tell its comments from its code/;
  try {
    // in the text of a string of a script it is text: read like any markup in a string
    page('<script>const h = \'<!-- <b data-tip="In a string."> -->\'; el.innerHTML = \'<b data-tip="After it.">x</b>\';</script>');
    assert.deepEqual(collect(dir), ['After it.', 'In a string.']);
    // the idiom that hid a script from old browsers
    page('<script><!--\nbtn.dataset.tip = \'Hidden idiom.\';\n//--></script>');
    assert.throws(() => collect(dir), refused);
    assert.throws(() => collect(dir, 'title'), refused);
    // a comment in the code that nothing in the script closes: the closing tag and the page after
    // it must not be eaten with it
    page('<script>\n<!--\nbtn.dataset.tip = \'A.\';\n</script>\n<button data-tip="B.">x</button>');
    assert.throws(() => collect(dir), refused);
    // "-->" at the head of a line of code is a comment too
    page('<script>\n  --> el.title = \'Head of a line.\';\n</script>');
    assert.throws(() => collect(dir, 'title'), refused);
    // in a comment of JavaScript it is nothing, and in a string that runs over lines it is text
    page('<script>// <!-- in a line comment\nbtn.dataset.tip = \'After a comment.\'; /* <!-- and in one that closes */ btn.dataset.tip = `line one\n--> text of a string\n`;</script>');
    assert.deepEqual(collect(dir), ['After a comment.', 'line one\n--> text of a string']);
    // in a script of its own file, the same
    js('<!-- btn.dataset.tip = \'Hidden idiom.\';');
    assert.throws(() => collect(dir), refused);
    js('  --> btn.title = \'Head of a line.\';');
    assert.throws(() => collect(dir, 'title'), refused);
    js('const s = \'<!-- and --> are text in a string\'; btn.dataset.tip = \'In a file.\';');
    assert.deepEqual(collect(dir), ['In a file.']);
    // what an HTML comment holds is not looked at, a script inside it too; one that nothing closes
    // runs to the end of the page
    page('<!-- <script>el.innerHTML = \'<b data-tip="Commented out.">x</b>\';</script> -->\n<button data-tip="Real.">y</button>\n<!-- never closed\n<button data-tip="After it.">z</button>');
    assert.deepEqual(collect(dir), ['Real.']);
    assert.deepEqual(collect(dir, 'title'), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// Whitespace or a comment may stand between the tokens of a form: it is the form written loose,
// read like the tight one and refused like it where that one is refused. (A newline between
// "dataset" and ".tip" hid a tip from both: it was neither read nor refused.)
test('tips.cjs reads a form written loose like the tight one, and refuses it like the tight one', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    // read: through a dot
    js("btn.dataset\n  .tip = 'Spaced tip.';");
    assert.deepEqual(collect(dir), ['Spaced tip.']);
    js("btn.dataset . tip = 'Dotted.';");
    assert.deepEqual(collect(dir), ['Dotted.']);
    js("btn /* a comment */ . /* another */ title = 'Titled.';");
    assert.deepEqual(collect(dir, 'title'), ['Titled.']);
    js("el.dataset\n  .tip = ok ? 'A.' : 'B.';");
    assert.deepEqual(collect(dir), ['A.', 'B.']);
    // the window's own title is not a control's, wherever its tokens stand
    js("document\n  .title = 'Window.';");
    assert.deepEqual(collect(dir, 'title'), []);
    for (const w of ['window', 'self', 'top', 'parent', 'globalThis']) {
      js(`${w}.title = 'Window.';`);
      assert.deepEqual(collect(dir, 'title'), [], w);
    }
    js("window\n  .title = 'Window.';");
    assert.deepEqual(collect(dir, 'title'), []);
    // …as a bare name: at the end of a longer chain it is a control's
    js("a.window.title = 'Chained.';");
    assert.deepEqual(collect(dir, 'title'), ['Chained.']);
    // …and a name is not one of them by its dots and spaces being taken out
    js("win.dow.title = 'Two names.';");
    assert.deepEqual(collect(dir, 'title'), ['Two names.']);
    // refused: an operator other than "=", every one JavaScript has
    js("btn.dataset\n  .tip += 'More.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \.dataset\s*\.\s*tip \+=/);
    js("btn\n  .title ||= 'Or.';");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: \.title \|\|=/);
    for (const [code, form] of [['btn.title', '.title'], ['btn.dataset.tip', '.dataset.tip'], ["el['title']", "['title']"], ["el['data-tip']", "['data-tip']"], ['btn[`title`]', '[`title`]']]) {
      for (const op of ['-=', '|=', '&=', '*=', '^=', '<<=', '%=', '**=', '/=', '>>=', '>>>=', '+=', '||=', '&&=', '??=']) {
        js(`${code} ${op} 'Changed.';`);
        assert.throws(() => collect(dir, 'title'), e => e.message.includes(`does not read: ${form} ${op} 'Changed.'`), `${code} ${op}`);
      }
    }
    // refused: through brackets, whatever quote the key is in
    js("btn.dataset\n  ['tip'] = 'Bracket.';");
    assert.throws(() => collect(dir), /a form this tool does not read: dataset\s*\['tip'\] =/);
    js("el.dataset[`tip`] = 'Backtick tip.';");
    assert.throws(() => collect(dir), /a form this tool does not read: dataset\s*\[`tip`\] =/);
    js("btn['dataset']\n  .tip = 'Bracket dot.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \['dataset'\]\s*\.\s*tip =/);
    js("btn[`dataset`].tip = 'Backtick dot.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \[`dataset`\]\s*\.\s*tip =/);
    js("btn[`dataset`][`tip`] = 'Backtick both.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \[`dataset`\]\s*\[\s*`tip`\s*\] =/);
    js("el['data-tip'] = 'Bracket key.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \['data-tip'\] =/);
    js("btn[`title`] = 'Backtick key.';");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: \[`title`\] =/);
    js("btn[`data-tip`] = 'Backtick attribute.';");
    assert.throws(() => collect(dir), /a form this tool does not read: \[`data-tip`\] =/);
    // refused: a dataset taken out of its element
    js("const { dataset } = btn;\ndataset.tip = 'Taken out.';");
    assert.throws(() => collect(dir), /a form this tool does not read: dataset\.tip =/);
    js("dataset\n  .tip = 'Taken out.';");
    assert.throws(() => collect(dir), /a form this tool does not read: dataset\s*\.\s*tip =/);
    // refused: setAttribute, its "(" on another line or after a comment
    js("btn.setAttribute\n  ('title', 'Call.');");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: setAttribute\s*\(/);
    js("btn.setAttribute /* c */ ('data-tip', 'Call.');");
    assert.throws(() => collect(dir), /a form this tool does not read: setAttribute\s*\(/);
    js("btn.setAttribute(`title`, 'Backtick call.');");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: setAttribute\s*\(/);
    // refused: Object.assign, its name on two lines; Object.defineProperty and Reflect too
    js("Object\n.assign(btn, { title: 'Given.' });");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: Object\s*\.\s*assign/);
    js("Object.defineProperty(btn, 'title', { value: 'Defined.' });");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: Object\s*\.\s*defineProperty/);
    js("Object.defineProperties(btn, { title: { value: 'Defined.' } });");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: Object\s*\.\s*defineProperties/);
    js("Reflect.set(btn, 'title', 'Reflected.');");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: Reflect\.set\(btn, 'title'/);
    js("Reflect.set(btn.dataset, 'tip', 'Reflected.');");
    assert.throws(() => collect(dir), /a form this tool does not read: Reflect\.set\(btn\.dataset, 'tip'/);
    js("Reflect\n  .set(btn, 'title', 'Reflected.');");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: Reflect\s*\.\s*set/);
    js("Reflect.defineProperty(btn, 'title', { value: 'Defined.' });");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: Reflect\s*\.\s*defineProperty/);
    // a comparison is no assignment: nothing is read, nothing is refused
    js("if (el.dataset.tip === 'x') y();");
    assert.deepEqual(collect(dir), []);
    js("if (el.title == 'x') y();");
    assert.deepEqual(collect(dir, 'title'), []);
    // what only looks like these forms is nothing of the kind, loose as tight
    js("const s = 'btn.dataset\\n.tip = Not code.';");
    assert.deepEqual(collect(dir), []);
    js("el.innerHTML = '<b data-tip=\"T.\">x</b>'; o.title === 'Compared.';");
    assert.deepEqual(collect(dir), ['T.']);
    js("el.dataset.tip = 'Fine.'; mydataset.tip = 'Look-alike.'; el.setAttribute('aria-label', 'Not a tip.'); Reflect.set(btn, 'tabIndex', 1); Object.assign(btn, { className: 'a' }); Object.defineProperties(btn, { className: { value: 'b' } });");
    assert.deepEqual(collect(dir), ['Fine.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// A tip set in a branch of a ternary is read like any other: the expression assigned ends at the
// ":" that closes the ternary, as it ends at the ";" of the statement.
test('tips.cjs reads a tip set in a branch of a ternary', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("ok ? btn.dataset.tip = 'T1.' : 0;");
    assert.deepEqual(collect(dir), ['T1.']);
    js("ok ? a.dataset.tip = 'A.' : b.dataset.tip = 'B.';");   // both branches
    assert.deepEqual(collect(dir), ['A.', 'B.']);
    js("ok ? a.title = 'A.' : b.title = 'B.';");
    assert.deepEqual(collect(dir, 'title'), ['A.', 'B.']);
    js("ok ? (el.dataset.tip = 'In brackets.') : 0;");
    assert.deepEqual(collect(dir), ['In brackets.']);
    js("a ? b ? el.dataset.tip = 'One in another.' : 0 : 0;");
    assert.deepEqual(collect(dir), ['One in another.']);
    js("ok ? btn\n  .dataset /* a comment */ .tip = 'Loose.' : 0;");
    assert.deepEqual(collect(dir), ['Loose.']);
    js("ok ? el.dataset.tip = (isFile ? 'File.' : 'Sound.') : 0;");   // a ternary of its own inside
    assert.deepEqual(collect(dir), ['File.', 'Sound.']);
    js("ok ? el.dataset.tip = ({ a: 'Obj.' }.a) : 0;");   // an object literal's ":" inside brackets
    assert.deepEqual(collect(dir), ['Obj.']);
    js("ok ? el.dataset.tip = isFile ? esc('File.') : 'Sound.' : 0;");   // a ternary at the top, a call in its branch
    assert.deepEqual(collect(dir), ['File.', 'Sound.']);
    js("ok ? el.dataset.tip = isFile ? 'File.' : esc('Sound.') : 0;");
    assert.deepEqual(collect(dir), ['File.', 'Sound.']);
    // the statement after it is read as before, and the window's title is not a control's here either
    js("ok ? document.title = 'Window.' : 0;\nok2 ? el.dataset.tip = 'In it.' : 0;\nel.dataset.tip = 'After.';\nz.dataset.tip = 'Last.';");
    assert.deepEqual(collect(dir), ['After.', 'In it.', 'Last.']);
    js("ok ? document.title = 'Window.' : 0;\nok2 ? el.title = 'In it.' : 0;\nel.title = 'After.';\nz.title = 'Last.';");
    assert.deepEqual(collect(dir, 'title'), ['After.', 'In it.', 'Last.']);
    // what is no ternary before the statement leaves it alone: an optional chain, "??", a ternary inside
    // a template literal, an object literal's ":", a regular expression, a "?" of a string, a comment's
    js("a?.b ? btn.dataset.tip = 'Chain.' : 0;");
    assert.deepEqual(collect(dir), ['Chain.']);
    js("a ?? b ? btn.dataset.tip = 'Nullish.' : 0;");
    assert.deepEqual(collect(dir), ['Nullish.']);
    js("`x${a ? 1 : 2}` ? btn.dataset.tip = 'Template.' : 0;");
    assert.deepEqual(collect(dir), ['Template.']);
    js("({ a: 1 }) ? btn.dataset.tip = 'Object.' : 0;");
    assert.deepEqual(collect(dir), ['Object.']);
    js("/a?b/.test(s) ? btn.dataset.tip = 'Regexp.' : 0;");
    assert.deepEqual(collect(dir), ['Regexp.']);
    js("'?' ? btn.dataset.tip = 'String.' : 0;");
    assert.deepEqual(collect(dir), ['String.']);
    js("a /* ? */ ? btn.dataset.tip = 'Comment.' : 0;");
    assert.deepEqual(collect(dir), ['Comment.']);
    js("switch (a) { case 1: b ? btn.dataset.tip = 'Case.' : 0; }");
    assert.deepEqual(collect(dir), ['Case.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// A constant is defined by the code of a script, not by the text of a string or by the markup of a
// page: a line that reads "const NAME = …" there defines nothing. (A help text may well show one.)
test('tips.cjs does not take the text of a string, or the markup of a page, for the definition of a constant', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("const HELP = `How to write a helper:\nconst TIP = 'In text.';\nand use it.`;\nconst TIP = 'Real.';\nel.dataset.tip = TIP;\nel.dataset.tip = HELP;");
    assert.deepEqual(collect(dir), ['How to write a helper:\nconst TIP = \'In text.\';\nand use it.', 'Real.']);
    // with no real one the name is no text: refused, not read out of the string
    js("const HELP = `How to write a helper:\nconst TIP = 'In text.';\nand use it.`;\nel.dataset.tip = TIP;");
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of: TIP/);
    js("const HELP = 'a line:\\nconst TIP = 1;';\nconst TIP = 'Real.';\nel.dataset.tip = TIP;");
    assert.deepEqual(collect(dir), ['Real.']);
    // the markup of a page is shown to the user; the script it carries is code
    fs.writeFileSync(path.join(dir, 'p.html'), "<pre>\nconst TIP = 'In text.';\n</pre>\n<script>\nel.dataset.tip = TIP;\n</script>");
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of: TIP/);
    fs.writeFileSync(path.join(dir, 'p.html'), "<pre>\nconst TIP = 'In text.';\n</pre>\n<script>\nconst TIP = 'Real.';\nel.dataset.tip = TIP;\n</script>");
    assert.deepEqual(collect(dir), ['Real.']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// An arrow inside the text of a constant is a character of the text: the constant is a text, not a
// helper. (It was taken for one: the "body" was cut out of the middle of the string, could not be
// read, and the first use of the constant was refused, or in a title silently dropped.)
test('tips.cjs reads a constant whose text has an arrow in it', () => {
  const dir = scratch();
  const js = s => { fs.rmSync(path.join(dir, 'p.html'), { force: true }); fs.writeFileSync(path.join(dir, 'a.js'), s); };
  const html = s => { fs.rmSync(path.join(dir, 'a.js'), { force: true }); fs.writeFileSync(path.join(dir, 'p.html'), s); };
  try {
    js("const HELP = 'run x => y first';\nel.dataset.tip = HELP;");
    assert.deepEqual(collect(dir), ['run x => y first']);
    js("const HELP = 'run x => y first';\nbtn.title = HELP;");
    assert.deepEqual(collect(dir, 'title'), ['run x => y first']);
    js('const T = `Press => to send`;\nel.dataset.tip = T;');
    assert.deepEqual(collect(dir), ['Press => to send']);
    js("const k = '⇧↵';\nconst T = `Press ${k} => to send`;\nel.dataset.tip = T;");
    assert.deepEqual(collect(dir), ['Press ⇧↵ => to send']);
    js("const T = cond ? 'a => b' : 'c';\nel.dataset.tip = T;");
    assert.deepEqual(collect(dir), ['a => b', 'c']);
    // the same in the script a page carries inside its HTML (a constant is defined at the head of a line)
    html("<script>\nconst HINT = 'a => b';\nbtn.dataset.tip = HINT;\n</script>");
    assert.deepEqual(collect(dir), ['a => b']);
    html("<script>\nconst HINT = 'a => b';\nbtn.title = HINT;\n</script>");
    assert.deepEqual(collect(dir, 'title'), ['a => b']);
    // a helper is one still: its arrow stands in the code of its definition
    js("const STAGE_LABEL = { download: 'Downloading', recognize: 'Transcribing' };\nconst stageLabel = (t, n) => (n === 'recognize' && t.kind === 'transcript' ? 'Import' : STAGE_LABEL[n]);\nel.innerHTML = `<b data-tip=\"${stageLabel(t, n)}\">x</b>`;");
    assert.deepEqual(collect(dir), ['Downloading', 'Import', 'Transcribing']);
    js("const STAGE_TIP = { a: 'One.', b: 'Two.' };\nconst stageTip = s => STAGE_TIP[s];\nel.innerHTML = `<b data-tip=\"${stageTip(x)}\">x</b>`;");
    assert.deepEqual(collect(dir), ['One.', 'Two.']);
    // the arrow of a hole is code: a template that computes is no text
    js('const T = `${xs.map(x => x)}`;\nel.dataset.tip = T;');
    assert.throws(() => collect(dir), /cannot tell the tooltip texts of: T/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// An attribute with no quotes around its value is not read in a string of a script either (as it
// is not in the markup of a page): refused, not skipped. What only looks like it is nothing of
// the kind: a parameter of a URL, a name of the code, an attribute with no value at all.
test('tips.cjs refuses an attribute with no quotes around its value in a string, and nothing that only looks like one', () => {
  const dir = scratch();
  const js = s => fs.writeFileSync(path.join(dir, 'a.js'), s);
  try {
    js("el.innerHTML = '<b data-tip=Loose.>x</b>';");
    assert.throws(() => collect(dir), /a form this tool does not read: data-tip=Loose/);
    js('el.innerHTML = `<b data-tip = Loose. hidden>x</b>`;');
    assert.throws(() => collect(dir), /a form this tool does not read: data-tip = Loose/);
    js("el.innerHTML = '<b title=Untip.>x</b>';");
    assert.throws(() => collect(dir, 'title'), /a form this tool does not read: title=Untip/);
    js('el.innerHTML = `<b data-tip=\\`x\\`>x</b>`;');
    assert.throws(() => collect(dir), /a form this tool does not read: data-tip=/);
    js("el.innerHTML = '<b data-tip=>x</b>';");
    assert.deepEqual(collect(dir), []);
    js("const u = location.origin + '/?title=Main&x=1';");
    assert.deepEqual(collect(dir, 'title'), []);
    js('const u = `${host}/?title=Main`;');
    assert.deepEqual(collect(dir, 'title'), []);
    js("const q = 'a=1&title=Main';");
    assert.deepEqual(collect(dir, 'title'), []);
    fs.rmSync(path.join(dir, 'a.js'));
    fs.writeFileSync(path.join(dir, 'p.html'), '<a href="/?title=Main">x</a>');
    assert.deepEqual(collect(dir, 'title'), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// The scripts of each page, in order: the engine, then i18n.js where the page has it, then the
// page itself.
test('every page loads the tooltip engine, once, first', () => {
  const expected = {
    'index.html': ['tooltip.js', 'i18n.js', 'app.js'],
    'batch.html': ['tooltip.js', 'batch.js'],
    'manage.html': ['tooltip.js', 'i18n.js', 'manage.js'],
    'projects.html': ['tooltip.js', 'i18n.js', 'projects.js'],
    'prompts.html': ['tooltip.js', 'prompts.js'],
  };
  assert.deepEqual([...pages].sort(), Object.keys(expected).sort(), 'a page was added or removed: give it the engine');
  for (const p of pages) {
    const scripts = [...page(p).matchAll(/<script src="\/static\/([^"]+)"><\/script>/g)].map(m => m[1]);
    assert.deepEqual(scripts, expected[p], p);
  }
});

test('i18n.js lists data-tip among the attributes it translates', () => {
  assert.match(page('i18n.js'), /const ATTRS = \[[^\]]*'data-tip'/);
});

// What i18n.js knows: a string of the Russian table, or a pattern the text matches.
const RU = I18N.ru;
const norm = s => String(s).replace(/\s+/g, ' ').trim();
const KEYS = new Set(Object.keys(RU.strings).map(norm));
const known = s => KEYS.has(s) || RU.patterns.some(([re]) => re.test(s));

// The words of a text that i18n.js would leave in English: none when the whole text is known,
// or when every " · "-separated part with letters is (tr() translates such a text part by
// part). A part without letters (the stand-in of data in a title) is no word.
function english(t) {
  const s = norm(t);
  if (known(s)) return [];
  return s.split(/\s*·\s*/).filter(p => /[A-Za-z]/.test(p) && !known(p));
}

test('every tooltip text has a Russian string', () => {
  const tips = collect(WEB);
  assert.ok(tips.length > 200, `only ${tips.length} tooltip texts found`);
  const missing = tips.filter(t => english(t).length);
  assert.deepEqual(missing, [], 'tooltips with words i18n.js does not know');
});

// A title stands as the heading of its control's tooltip: in Russian too. One built with data
// comes from tips.cjs with the data as a stand-in.
test('every title a page can have has a Russian string', () => {
  const titles = collect(WEB, 'title');
  assert.ok(titles.length > 40, `only ${titles.length} titles found`);
  const missing = titles.filter(t => english(t).length);
  assert.deepEqual(missing, [], 'titles with words i18n.js does not know');
});

// The Russian interface must not show an English tooltip: a string nobody translated passes the
// two tests above (it happened: the tool of one round wrote the English under the key). A text
// with Latin letters in it has to come out with Cyrillic; a name or a number alone is not looked at.
test('no tooltip is left in English in the Russian interface', () => {
  const tr = translator('ru');
  const left = [...collect(WEB), ...collect(WEB, 'title')].filter(t => /[A-Za-z]{2,}/.test(t) && !/[А-Яа-яЁё]/.test(tr(t)));
  assert.deepEqual(left, [], 'tooltips whose Russian is still English');
});

test('a title built with a number or a name is translated by its rule', () => {
  const tr = translator('ru');
  for (const [en, ru] of [
    ['Speaker 3, recognized by voice', 'Спикер 3, распознан по голосу'],
    ['2 task(s) in progress', '2 задачи в работе'],
    ['5 task(s) in progress', '5 задач в работе'],
    ['Also recognize with Parakeet v3 (RU+EN)', 'Также распознавать: Parakeet v3 (RU+EN)'],
    ['The exact prompt sent for v7', 'Точный промпт для v7'],
    ['Log of the last run (v8, cancelled)', 'Лог последнего запуска (v8, отменено)'],
    // The heading of a version: the AI's own title of the document stays as it is (no string of the table);
    // a title the page writes itself ("Beautified transcript"), or one that happens to be a known word, is translated
    ['Meeting notes — Q3 · built 2026-12-01 10:00', 'Meeting notes — Q3 · собрано 2026-12-01 10:00'],
    ['Beautified transcript · built 2026-12-01 10:00', 'Оформленный транскрипт · собрано 2026-12-01 10:00'],
    ['Notes · built 2026-12-01 10:00', 'Заметки · собрано 2026-12-01 10:00'],
    // the minutes of the "Heard in:" line reach the translator on their own
    ['(1.5 min)', '(1.5 мин)'],
    ['(40 s),', '(40 с),'],
    ['Heard in:', 'Звучал на встречах:'],
    ['no recording to listen to', 'записи для прослушивания нет'],
    // glued to the minutes, as on the page
    [' (40 s) · no recording to listen to', '(40 с) · записи для прослушивания нет'],
    ['+1 short', '+1 короткий'],
    ['+2 short', '+2 коротких'],
    ['+11 short', '+11 коротких'],
    ['+21 short', '+21 короткий'],
    // the page always writes "frames", even for one. The count that is the subject ("<b>1</b>") stands
    // before this text in a node of its own: a verb could not agree with it, so there is none.
    ['of 1 frames go to Beautify', 'из 1 кадра — в оформление'],
    ['of 2 frames go to Beautify', 'из 2 кадров — в оформление'],
    ['of 21 frames go to Beautify', 'из 21 кадра — в оформление'],
    ['of 11 frames go to Beautify', 'из 11 кадров — в оформление'],
    ['Extracted from the transcript “Standup”', 'Извлечено из транскрипта «Standup»'],
    // the heading of the player's track: the click moves the player to that moment, it does not "go" there
    ['Click to move the player here', 'Щёлкните, чтобы перемотать к этому моменту'],
    // a count with a thousands separator takes its own plural form
    ['Screen notes: 2 images → 1,211 characters', 'Заметки об экране: 2 картинки → 1,211 символов'],
    ['Screen notes: 1 images → 21 characters', 'Заметки об экране: 1 картинка → 21 символ'],
    ['Screen notes: 3 images → 1,234 characters', 'Заметки об экране: 3 картинки → 1,234 символа'],
    // the toast of an imported voice bank: the count of samples takes its own plural form
    ['Imported: 0 added, 0 merged, 1 samples', 'Импортировано: добавлено 0, слито 0, 1 образец'],
    ['Imported: 2 added, 0 merged, 3 samples', 'Импортировано: добавлено 2, слито 0, 3 образца'],
    ['Imported: 0 added, 1 merged, 5 samples', 'Импортировано: добавлено 0, слито 1, 5 образцов'],
    ['Imported: 0 added, 0 merged, 21 samples', 'Импортировано: добавлено 0, слито 0, 21 образец'],
    ['Imported: 0 added, 0 merged, 11 samples', 'Импортировано: добавлено 0, слито 0, 11 образцов'],
    // the label of an auto frame in the transcript is one text node: its parts are translated one by one
    // around " · " (the pattern of the first part took the whole node, and the rest stayed English)
    ['on screen 1m 05s', 'на экране 1 мин 05 с'],
    ['on screen 1m 05s · shown 3× · still', 'на экране 1 мин 05 с · показан 3× · статично'],
    ['on screen 90s · shown 2×', 'на экране 90 с · показан 2×'],
    ['on screen 5s · moving', 'на экране 5 с · движение'],
    // server messages the toasts show, three of a kind: the reason inside is translated by its own
    // string (without its rule the third stayed English in the Russian interface: master's gap)
    ['Beautify is not set up: Set the API host (base URL) (Settings → AI)', 'Оформление не настроено: Укажите хост API (base URL) (Настройки → ИИ)'],
    ['Chat is not set up: Choose a model (Settings → AI)', 'Чат не настроен: Выберите модель (Настройки → ИИ)'],
    ['AI is not set up: Choose a model (Settings → AI)', 'ИИ не настроен: Выберите модель (Настройки → ИИ)'],
    ['AI is not set up: Claude Code (the claude CLI) is not installed (Settings → AI)', 'ИИ не настроен: Claude Code (CLI claude) не установлен (Настройки → ИИ)'],
  ]) assert.equal(tr(en), ru, en);
});

test('a text with one part translated is not translated: the check looks at every part', () => {
  assert.deepEqual(english('Toggle theme'), []);
  assert.deepEqual(english('Notes · built 2026-12-01 10:00'), []);
  assert.deepEqual(english('Notes · made up 2026-12-01'), ['made up 2026-12-01']);
  assert.deepEqual(english('7 · built 7'), []);
  assert.deepEqual(english('Made up 7'), ['Made up 7']);
});

test('no tooltip text is translated into nothing, and the paragraphs survive', () => {
  const tr = translator('ru');
  let multi = 0;
  for (const t of collect(WEB)) {
    const out = tr(t);
    assert.ok(out.trim(), t);
    assert.equal(out.split('\n').length, t.split('\n').length, t);
    if (t.includes('\n')) multi++;
  }
  assert.ok(multi > 10, 'few multi-line tooltips');
});

// The keys of the dictionary as they stand in the file, escapes off: on one line each, or on a
// line of their own with the Russian under it.
const sourceKeys = text => [...text.matchAll(/^\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"):/gm)].map(m => unesc(m[1].slice(1, -1)));

// The same English twice in the dictionary: the later copy wins quietly, and the earlier one is
// a trap for whoever edits it (the loaded table cannot tell them apart). The table knows a text
// by its words: two keys that differ only in spacing are one string there.
test('no string is defined twice in i18n.js', () => {
  const keys = sourceKeys(page('i18n.js')).map(norm);
  const seen = new Set(), twice = [];
  for (const k of keys) { if (seen.has(k)) twice.push(k); seen.add(k); }
  assert.ok(keys.length > 1000, `only ${keys.length} strings found`);
  assert.deepEqual(twice, []);
});

// A string of the tooltip section that no page can show is left over by a wording that changed.
// ('cancelled' and 'failed' are the status word inside "Log of the last run (vN, status)", which
// the tool reads with a stand-in in its place.)
test('every string of the tooltip section is a text a page can show', () => {
  const section = page('i18n.js').split('// ── Tooltips:')[1].split('\n      },')[0];
  const shown = new Set([...collect(WEB), ...collect(WEB, 'title')].map(norm));
  const keys = sourceKeys(section);
  assert.ok(keys.length > 300, `only ${keys.length} strings in the section`);
  const dead = keys.filter(k => !['cancelled', 'failed'].includes(k) && !shown.has(norm(k)) && !RU.patterns.some(([re]) => re.test(norm(k))));
  assert.deepEqual(dead, []);
});

// The same for the main table, where the visible labels and the server's messages stand. A text is
// shown when a source holds it: as the page shows it (the entities of a page and the escapes of a
// script taken off), as a source writes it, or as Python writes it (one string on two lines, as
// two literals one after the other); as the translator sees it (the whitespace of a text between
// two tags made one); or as a script puts it together at run time out of what it holds ("Summary
// ready" and "Facts ready" are one template, `${label} ready`, with "Summary" and "Facts" written
// in the script). What no source shows was left over by a wording that changed: the short titles
// that the detailed tooltips replaced (31 of them) were found so. Shown by no source since before
// this work are the strings below: they are left as they are, and named here so that they are not
// mistaken for new ones.
const UNUSED_SINCE_BEFORE = [
  'Manage projects: rename, delete, open',
  'request in this project: who\'s who, the client, what was wrong last time.',
  'Extraction prompt…',
  'Extraction prompt',
  'This project has its own version.',
  'The default prompt.',
  'Video / transcript',
  'Each project keeps its own transcripts, screenshots and documents in',
  '(no text recognized)',
  'OCR is not available.',
  'vLLM, llama.cpp, any OpenAI-style API',
  'Decoding the audio file',
  'Learn from Beautify’s speaker names without asking',
];

// The template literals of a script, each cut where a tag or a " · " cuts its text: its text token
// by token, and what each hole (a ${…}) may be filled with. (The lexer of tips.cjs tells a
// template's text from its code, a template inside a template included.) The translator looks a
// text up whole before it translates it part by part around its " · ": a template with a " · "
// beside a hole is kept whole too, cut at its tags alone.
function templatesOf(src, f) {
  const { text: out, spans } = uncomment(src, f);
  const quoted = spans.filter(([a, b, q]) => q === '\'' || q === '"' || q === '`');
  const value = ([a, b]) => norm(unesc(out.slice(a + 1, b - 1))).toLowerCase();
  const inside = (from, to) => quoted.filter(([a]) => a >= from && a < to).map(value).filter(Boolean);
  // What a ${…} may hold: a string written in the hole itself, or a template literal with nothing
  // put into it (one with a hole of its own gives its texts one by one, which is less than it can
  // hold); or, for a name, or a property read (name[k].prop, with .toLowerCase() allowed), the
  // strings of the statement that defines the name, or the values the script gives a property of
  // that name. Anything else: nothing known.
  const fills = (expr, from, to) => {
    const m = /^([\w$]+(?:\s*\[[^\]]*\]|\s*\.\s*[\w$]+)*)(\s*\.\s*toLowerCase\(\))?$/.exec(expr.trim());
    if (!m) return inside(from, to);
    const names = m[1].replace(/\s*\[[^\]]*\]/g, '').split(/\s*\.\s*/);
    let vals = inside(from, to);
    if (names.length === 1) {
      const d = new RegExp(`(?:^|\\n)\\s*(?:const|let|var)\\s+${names[0]}\\s*=`).exec(out), end = d && out.indexOf(';', d.index);
      if (d && end > d.index) vals = vals.concat(inside(d.index, end));
    } else {
      const prop = new RegExp(`\\b${names[names.length - 1]}\\s*:\\s*$`);
      for (const [a, b] of quoted) if (prop.test(out.slice(Math.max(0, a - 60), a))) vals = vals.concat([value([a, b])]);
    }
    return vals;
  };
  const stack = [], list = [];
  for (const [a, b, q] of spans) {
    if (q !== '`') continue;
    const seq = out[a] === '`' ? [] : stack.pop();   // a template that begins here, or the rest of one that is open
    if (!seq) continue;
    if (seq.length) seq.push({ fill: fills(out.slice(seq.end + 1, a), seq.end + 1, a) });
    seq.push({ text: unesc(out.slice(a + 1, b - 1)) });
    seq.end = b;
    if (out[b - 1] === '`') list.push(seq); else stack.push(seq);
  }
  const templates = [];
  for (const seq of list) {
    const cuts = [/(<[^>]*>| · )/];   // a tag, and a " · ": the translator translates the parts one by one
    if (seq.some(p => 'text' in p && p.text.includes(' · '))) cuts.push(/(<[^>]*>)/);   // and whole: a text found whole is not split
    for (const cut of cuts) {
      const pieces = [[]];   // each: the text of the template up to a cut, and its holes in order
      for (const p of seq) {
        if ('fill' in p) { pieces[pieces.length - 1].push({ fill: p.fill }); continue; }
        const [head, ...rest] = p.text.split(cut);
        pieces[pieces.length - 1].push({ text: head });
        for (let i = 0; i < rest.length; i += 2) pieces.push([{ text: rest[i + 1] || '' }]);   // what stands after each cut
      }
      for (const p of pieces) {
        if (!p.some(t => 'fill' in t)) continue;   // no hole: its text is a run of text, looked at as such
        const toks = p.map(t => 'fill' in t ? null : t.text.replace(/\s+/g, ' '));   // its text, token by token: a string, or null for a hole
        if (toks[0] != null) toks[0] = toks[0].replace(/^ /, '');
        if (toks[toks.length - 1] != null) toks[toks.length - 1] = toks[toks.length - 1].replace(/ $/, '');
        templates.push({ toks, fills: p.filter(t => 'fill' in t).map(t => t.fill) });
      }
    }
  }
  return templates;
}
// Every way a template fits a text: what each of its holes took, in order. A hole takes any text
// but a " · ", where the translator cuts a text. (A regular expression gave one way only, the
// first it found: "Extracting facts two now" came out "Extracting" + "facts two", shown by
// nothing, while "Extracting facts" + "two" is what the script puts together.)
function fits(toks, text) {
  if (!toks.length) return text ? [] : [[]];
  const [t, ...rest] = toks;
  if (t != null) return text.startsWith(t) ? fits(rest, text.slice(t.length)) : [];
  const out = [], stop = text.includes(' · ') ? text.indexOf(' · ') : text.length;
  for (let i = 0; i <= stop; i++) out.push(...fits(rest, text.slice(i)).map(f => [text.slice(0, i), ...f]));
  return out;
}

// What the sources under `root` (its web/ and its Python files) can show: `shown(text)` tells
// whether a text is among them, `how(text)` by which of the ways above (or 'nothing').
function shownBy(root) {
  const web = path.join(root, 'web'), raw = [], runs = new Set(), templates = [];
  // A source as it stands, and as it shows its text: both are kept, the runs of text between two tags apart.
  const hold = (s, text) => { raw.push(s, text); for (const r of text.split(/<[^>]*>/)) runs.add(norm(r)); };
  for (const f of fs.readdirSync(web).filter(f => /\.(html|js)$/.test(f) && f !== 'i18n.js')) {
    const s = fs.readFileSync(path.join(web, f), 'utf8'), html = f.endsWith('.html');
    hold(s, html ? decode(s) : glued(unesc(s)));
    if (!html) templates.push(...templatesOf(s, f));
  }
  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.py'))) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    hold(s, glued(s));
  }
  const together = k => templates.some(t => fits(t.toks, norm(k)).some(f => f.every((v, i) => !v || t.fills[i].includes(norm(v).toLowerCase()))));
  const how = k => raw.some(s => s.includes(k)) ? 'whole' : [...runs].some(r => r.includes(norm(k))) ? 'a run of text' : together(k) ? 'put together' : 'nothing';
  return { shown: k => how(k) !== 'nothing', how };
}
const decode = s => s.replace(/&#10;/g, '\n').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const glued = s => s.replace(/"\s*\n\s*"/g, '').replace(/'\s*\n\s*'/g, '');

// The ways of showing a text, one by one, on a script written for it: what a page does with the
// texts its script puts together, and what is not enough to call a text shown.
test('a text a script puts together at run time is found by its parts, and nothing else is', () => {
  const root = scratch(), web = path.join(root, 'web');
  fs.mkdirSync(web);
  const js = s => fs.writeFileSync(path.join(web, 'a.js'), s);
  js([
    "const INS = { summary: { label: 'Summary', verb: 'Summarizing' }, facts: { label: 'Facts', verb: 'Extracting facts' } };",
    "toast(`<b>${INS[m.kind].verb}…</b>`, 'ok');",
    "toast(`${INS[m.kind].label} ready`, 'ok');",
    "openModal(`<h2>Edit the ${INS[kind].label.toLowerCase()}</h2>`);",
    "const other = bank === 'project' ? 'personal' : 'project';",
    "`<option>Move to the ${other} bank</option>`;",
    "`<p>Answers come from the ${isLive() ? 'live' : 'saved'} transcript${shots ? ' and its screenshots' : ''}.</p>`;",
    "`<p>Build it\n     now?\n Hidden lines are left out.</p>`;",
    "`${w}/${h}`; `${a} ${b}`;",
    // a template inside a hole; a " · " beside a hole, and in a tag
    "toast(`${INS[m.kind].verb} ${a ? `one` : `two`} now`, 'ok');",
    "const v = 'mid';",
    "toast(`first · ${v} last`, 'ok');",
    "toast(`<b>${v} · ${INS[m.kind].label}</b>`, 'ok');",
    "const u = pick ? 'x' : 'x · y';",
    "`${u} · end`;",
  ].join('\n'));
  const { shown, how } = shownBy(root);
  for (const [text, way] of [
    ['Summarizing…', 'put together'],
    ['Extracting facts…', 'put together'],
    ['Summary ready', 'put together'],
    ['Facts ready', 'put together'],
    ['Edit the summary', 'put together'],
    ['Move to the personal bank', 'put together'],
    ['Move to the project bank', 'put together'],
    ['Answers come from the live transcript.', 'put together'],
    ['Answers come from the saved transcript and its screenshots.', 'put together'],
    ['Summarizing one now', 'put together'],
    ['Extracting facts two now', 'put together'],   // the second way to cut it: the first gives "Extracting" + "facts two"
    ['first · mid last', 'put together'],
    ['mid · Summary', 'put together'],   // the text between the tags of the last template
    ['Build it now? Hidden lines are left out.', 'a run of text'],
    ['Summary', 'whole'],
    // a hole holds no such string; a template of holes alone says nothing; a word of the script is not a text
    ['Nonsense ready', 'nothing'],
    ['Edit the nonsense', 'nothing'],
    ['Move to the other bank', 'nothing'],
    ['Answers come from the deleted transcript.', 'nothing'],
    ['Summarizing three now', 'nothing'],
    ['first · late last', 'nothing'],
    ['late · Summary', 'nothing'],
    ['x · end', 'put together'],
    ['x · y · end', 'nothing'],   // a hole takes no " · ": where the translator cuts a text, no fill reaches over
    ['Video / transcript', 'nothing'],
    ['Picked', 'nothing'],
  ]) assert.equal(how(text), way, text);
  assert.ok(UNUSED_SINCE_BEFORE.every(k => how(k) === 'nothing'));
  fs.rmSync(root, { recursive: true, force: true });
});

test('no string of the main table is left over by this work', () => {
  const { shown } = shownBy(path.join(__dirname, '..', '..'));
  const main = sourceKeys(page('i18n.js').split('// ── Tooltips:')[0]);
  assert.ok(main.length > 600, `only ${main.length} strings in the main table`);
  assert.ok(UNUSED_SINCE_BEFORE.every(k => main.includes(k)), 'a string of the list is not in the table any more: take it off the list');
  assert.ok(UNUSED_SINCE_BEFORE.every(k => !shown(k)), 'a string of the list is shown now: take it off the list');
  assert.deepEqual(main.filter(k => !shown(k) && !UNUSED_SINCE_BEFORE.includes(k)), []);
});
