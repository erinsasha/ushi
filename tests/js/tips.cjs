// Every tooltip text (data-tip) the web pages can show, expanded from their sources: a tool for
// tests (i18n.js must have a Russian string for each). Only what the pages use is understood:
// string literals and template literals, constants made of them, ternaries (one inside another
// too), || and +, esc(x) around any of them, an object or array literal and an entry of one,
// through any number of entries (LAYOUT_TIP.app, DESC_TITLE[1], EYE_TITLE[kind][h ? 1 : 0]: an
// index that is a variable means any of them), and a helper: an arrow whose body is one expression
// of these (stageLabel), or failing that, the text constants its body names (stageTip). A constant
// is one a script defines at the head of a line (const NAME = …): a line that reads so in the text
// of a string, or in the markup of a page, defines nothing. A tip set from the script is
// read the same way (control.title = …, control.dataset.tip = …; in a branch of a ternary too:
// ok ? control.title = '…' : 0; the window's own title is not a control's). What stands in a
// comment is not code (in the script a page carries inside its HTML either); a script whose
// comments, or whose text, cannot be told from its code is an error too, and so is "<!--" in the
// code of a script: a comment of JavaScript, which is not read. A text is read as the browser shows
// it: the entities of the page decoded, the escapes of the string around it off; a tip set from the
// script is shown as written (no HTML in between). Anything else in a data-tip is an error: a text
// that cannot be read cannot be checked. A text constant defined twice is an error too: which one
// the page uses is not told.
//
// Not read: i18n.js and tooltip.js themselves (the language switch that i18n.js adds picks its
// own translation; tooltip.js only puts a title back). A tip written in a form that is not read at
// all (setAttribute('title', …), Object.assign(el, {title: …}) and Reflect.set(el, 'title', …), a
// property set through brackets, whatever quote the key is in: el['title'] = …, an attribute in
// single quotes or with no quotes around its value, a text glued together with +, an operator other
// than "=" on a title or a data-tip: +=, ||= …) is an error as well: it must not slip by unchecked.
// Whitespace or a comment between the tokens of a form changes nothing: it is the same form. The
// attribute forms are looked for in the strings too (markup lives in a string); the code forms only
// in the code, never in a help text that mentions them. The forms a page uses are these; a tip
// reached in a way round about (an object taken out of its element and set through that, a key put
// together from parts, a method fetched through brackets) is neither read nor an error: this is not
// a parser of JavaScript.
//
// The same for a title, in a lenient mode: a title often mixes text with data (a name, a date,
// an error). What cannot be read stands for its data there, and the text comes back with the
// number 7 in its place: a count, a version, a date or a name in a rule. So the words around it
// are checked all the same. A title that is data alone (a path, a name, an error: no letters
// outside what could not be read) is not a text, and does not come back.
const fs = require('fs');
const path = require('path');

const DATA = '\u0000';   // data inside a text, as it is read
const STANDIN = '7';     // what it becomes in a title

// Where the next ${…} of a template's text opens, from `from`; -1 if none. One that a backslash
// escapes (\${…}) does not open: it is shown as it stands. Two backslashes are one shown, and the
// "${" after them opens.
function opening(tpl, from) {
  for (let at = tpl.indexOf('${', from); at >= 0; at = tpl.indexOf('${', at + 2)) {
    let k = at;
    while (k > 0 && tpl[k - 1] === '\\') k--;
    if ((at - k) % 2 === 0) return at;
  }
  return -1;
}

// A template literal, or an attribute's value: its parts, text and ${…} expressions in order. A
// "${" that a backslash escapes is text, as the browser shows it.
function parts(tpl) {
  const out = [];
  for (let i = 0; i < tpl.length;) {
    const at = opening(tpl, i);
    if (at < 0) { out.push({ text: tpl.slice(i) }); break; }
    if (at > i) out.push({ text: tpl.slice(i, at) });
    let depth = 0, q = null, j = at + 2;
    for (; j < tpl.length; j++) {                 // the expression's closing brace
      const c = tpl[j];
      if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
      if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
      if (c === '{') depth++;
      else if (c === '}') { if (depth === 0) break; depth--; }
    }
    out.push({ expr: tpl.slice(at + 2, j) });
    i = j + 1;
  }
  return out;
}

// Parts of an expression split at its top level by one operator. Quoted text and brackets nest.
function splitTop(expr, sep) {
  const list = [];
  let depth = 0, q = null, start = 0;
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (q) {
      if (c === '\\') { i++; continue; }
      if (c === q) q = null;
      continue;
    }
    if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (depth === 0 && expr.startsWith(sep, i)) { list.push(expr.slice(start, i)); i += sep.length - 1; start = i + 1; }
  }
  list.push(expr.slice(start));
  return list;
}

// The expression a statement assigns, from "=" to its ";" (quotes and brackets nest). A ":" at the
// top that closes a "?" standing before the "=" ends it too (open: how many stand open there): in
// "ok ? el.title = 'A.' : 0" the expression assigned is 'A.'. The ternaries the expression opens
// are counted at each depth of brackets, so that the ":" of one inside brackets closes that one,
// and the ":" that follows closes what stood before: "ok ? el.title = (a ? 'A.' : 'B.') : 0".
function exprAfter(src, at, open = 0) {
  let depth = 0, q = null;
  const tern = [0];
  for (let i = at; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '\\') { i++; continue; }
      if (c === q) q = null;
      continue;
    }
    if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
    if (c === '(' || c === '[' || c === '{') { depth++; tern[depth] = 0; }
    // A bracket that closes what stands before the statement ends it: "if (x) { btn.title = '…' }" has no ";".
    else if (c === ')' || c === ']' || c === '}') { if (depth === 0) return src.slice(at, i); depth--; }
    else if (c === '?' && src[i + 1] !== '.' && src[i + 1] !== '?') tern[depth]++;
    // Inside brackets a ":" with no "?" of its own is an object literal's ("{a: 1}").
    else if (c === ':' && src[i + 1] !== ':' && src[i - 1] !== ':') { if (tern[depth] > 0) tern[depth]--; else if (depth === 0 && open > 0) return src.slice(at, i); }
    else if (c === ';' && depth === 0) return src.slice(at, i);
  }
  return src.slice(at);
}
// How many ternaries stand open at `at` among the brackets around it, counted over the code before
// it: strings and regular expressions are skipped by their spans; "?.", "??" and a label's ":" are
// no ternaries. Their ":" ends an expression that begins at `at`.
function openTernaries(src, spans, at) {
  const open = [0];
  let depth = 0, s = 0;
  for (let i = 0; i < at; i++) {
    while (s < spans.length && i >= spans[s][1]) s++;
    if (s < spans.length && i >= spans[s][0]) { i = spans[s][1] - 1; continue; }
    const c = src[i];
    if (c === '(' || c === '[' || c === '{') { depth++; open[depth] = open[depth] || 0; }
    else if (c === ')' || c === ']' || c === '}') { open[depth] = 0; depth = Math.max(0, depth - 1); }
    else if (c === '?' && src[i + 1] !== '.' && src[i + 1] !== '?') open[depth]++;
    else if (c === ':' && open[depth] > 0 && src[i + 1] !== ':' && src[i - 1] !== ':') open[depth]--;
  }
  return open[depth];
}

// The escapes of a string as JavaScript reads them, in one pass from the left: "\\n" is a
// backslash and an n, not a newline.
const ESC = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', '0': '\0' };
const unesc = s => s.replace(/\\u\{([0-9a-fA-F]+)\}|\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})|\\([\s\S])/g, (all, up, u, x, c) =>
  up != null ? String.fromCodePoint(parseInt(up, 16)) : u != null ? String.fromCharCode(parseInt(u, 16)) : x != null ? String.fromCharCode(parseInt(x, 16)) : ESC[c] !== undefined ? ESC[c] : c);
// The text of a string literal, quotes and escapes off.
const unq = lit => unesc(lit.slice(1, -1));
const LIT = /^(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")$/s;

// The index of the bracket closing the one at `from` (quotes skip, brackets nest); -1 if none.
function closing(expr, from) {
  let depth = 0, q = null;
  for (let i = from; i < expr.length; i++) {
    const c = expr[i];
    if (q) {
      if (c === '\\') { i++; continue; }
      if (c === q) q = null;
      continue;
    }
    if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') { if (--depth === 0) return i; }
  }
  return -1;
}

// The end of the template literal that starts at `from` (its closing backtick, outside its ${…});
// -1 if none closes it.
function templateEnd(expr, from) {
  for (let i = from + 1; i < expr.length; i++) {
    const c = expr[i];
    if (c === '\\') { i++; continue; }
    if (c === '`') return i;
    if (c === '$' && expr[i + 1] === '{') { const j = closing(expr, i + 1); if (j < 0) return -1; i = j; }
  }
  return -1;
}

// A conditional expression as a whole: its condition and its two branches, or null when it is not
// one. A ternary inside a branch stays in that branch (a ? b : c ? d : e, and a ? b ? c : d : e
// as well: its ":" closes with the "?" before it, as a bracket does); "?." and "??" are not
// ternaries. Quoted text and brackets nest, and the ${…} of a template literal is code of its own.
function ternary(expr) {
  let depth = 0, q = null, ask = -1, inner = 0;
  const groups = [];                      // an open ${…}: the brace depth at which its } closes
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (q) {
      if (c === '\\') { i++; continue; }
      if (c === q) { q = null; continue; }
      if (q === '`' && c === '$' && expr[i + 1] === '{') { groups.push(depth); depth++; q = null; i++; }
      continue;
    }
    if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') {
      depth--;
      if (groups[groups.length - 1] === depth) { groups.pop(); q = '`'; }   // back into the template literal
    } else if (depth === 0) {
      if (c === '?' && expr[i + 1] !== '.' && expr[i + 1] !== '?') { if (ask < 0) ask = i; else inner++; }
      else if (c === ':' && ask >= 0) {
        if (inner > 0) inner--;
        else return [expr.slice(0, ask), expr.slice(ask + 1, i), expr.slice(i + 1)];
      }
    }
  }
  return null;
}

// A constant followed by its entries one after another: NAME.key[k][a ? 1 : 0]. Each entry is
// { k: 'key' } or { expr: 'what stands in the brackets' }, each bracket to its own close. Not such
// a chain (an operator stands in the way, A[0] && A[1]): null.
function chain(expr) {
  const name = /^\w+/.exec(expr);
  if (!name) return null;
  const out = [{ name: name[0] }];
  let i = name[0].length;
  while (i < expr.length) {
    if (expr[i] === '.') {
      const k = /^\.\w+/.exec(expr.slice(i));
      if (!k) return null;
      out.push({ k: k[0].slice(1) });
      i += k[0].length;
    } else if (expr[i] === '[') {
      const j = closing(expr, i);                 // the bracket closing this one
      if (j < 0) return null;
      out.push({ expr: expr.slice(i + 1, j) });
      i = j + 1;
    } else return null;
  }
  return out;
}
// The entries an index can be: a literal, or a ternary of them (on ? 1 : 0, one inside another
// too). Anything else, a variable above all, is any of them: null.
function indexKeys(expr) {
  expr = expr.trim();
  while (expr[0] === '(' && closing(expr, 0) === expr.length - 1) expr = expr.slice(1, -1).trim();   // in parentheses
  if (LIT.test(expr)) return [unq(expr)];
  if (/^\d+$/.test(expr)) return [expr];
  const cond = ternary(expr);
  if (cond) {
    const a = indexKeys(cond[1].trim()), b = indexKeys(cond[2].trim());
    return a && b ? [...a, ...b] : null;
  }
  return null;
}
// The entries of a value that an accessor picks: those its keys name, or (a variable: no keys)
// all of them. A text has no entries; none picked is an error, under the message given.
function entries(value, acc, message) {
  const keys = acc.expr == null ? [acc.k] : indexKeys(acc.expr);
  const out = [];
  if (value.keys) for (const [k, e] of value.keys) if (!keys || keys.includes(k)) out.push(e);
  if (!out.length) throw new Error(message);
  return out;
}

// { texts: Set of strings the expression can be, keys: Map of an object or array literal's
// entries, by key }. Lenient, what is not understood is data (DATA) rather than an error.
function evalExpr(expr, consts, lenient) {
  expr = expr.trim();
  while (expr[0] === '(' && closing(expr, 0) === expr.length - 1) expr = expr.slice(1, -1).trim();   // in parentheses
  const m = LIT.exec(expr);
  if (m) return { texts: new Set([unq(m[0])]), keys: null };
  // The pages' escaper around a value: the value is what is shown (esc(a) + esc(b) is a sum of two)
  if (expr.startsWith('esc(') && closing(expr, 3) === expr.length - 1) return evalExpr(expr.slice(4, -1), consts, lenient);
  const cond = ternary(expr);
  if (cond) {
    const then = evalExpr(cond[1], consts, lenient).texts, els = evalExpr(cond[2], consts, lenient).texts;
    return { texts: new Set([...then, ...els]), keys: null };
  }
  const or = splitTop(expr, '||');
  if (or.length > 1) {
    // "A." || x is "A." always: what follows a plain text cannot be shown. An empty text is no text: what follows can be shown.
    const out = [];
    for (const p of or) { const t = p.trim(); out.push(...evalExpr(p, consts, lenient).texts); if (LIT.test(t) && unq(t)) break; }
    return { texts: new Set(out), keys: null };
  }
  const sum = splitTop(expr, '+');
  if (sum.length > 1) {
    let texts = [''];
    for (const p of sum) { const vs = [...evalExpr(p, consts, lenient).texts]; texts = texts.flatMap(a => vs.map(b => a + b)); }
    return { texts: new Set(texts), keys: null };
  }
  if (expr[0] === '`' && templateEnd(expr, 0) === expr.length - 1) {   // a template literal of one piece
    let texts = [''];
    for (const p of parts(expr.slice(1, -1))) {
      const vs = p.text != null ? [unq('`' + p.text + '`')] : [...evalExpr(p.expr, consts, lenient).texts];
      texts = texts.flatMap(a => vs.map(b => a + b));
    }
    return { texts: new Set(texts), keys: null };
  }
  if (expr[0] === '{' || expr[0] === '[') {             // an object or array literal, maybe indexed
    const end = closing(expr, 0);
    const body = expr.slice(1, end).trim(), index = expr.slice(end + 1).trim();
    const keys = new Map();
    for (const entry of splitTop(body, ',').map(s => s.trim()).filter(Boolean)) {
      const k = splitTop(entry, ':');
      const named = expr[0] === '{' && k.length > 1;   // an object's entry is named, an array's is positional
      keys.set(named ? k[0].trim().replace(/^['"]|['"]$/g, '') : String(keys.size), evalExpr(named ? k.slice(1).join(':').trim() : entry, consts, lenient));
    }
    const all = { texts: new Set([...keys.values()].flatMap(v => [...v.texts])), keys };
    if (!index) return all;
    const picked = entries(all, { expr: index.replace(/^\[|\]$/g, '') }, `${expr} has no such entry`);   // {a: 'x'}[k]
    return { texts: new Set(picked.flatMap(v => [...v.texts])), keys: null };
  }
  // A constant, maybe through its entries one after another: LAYOUT_TIP.app, DESC_TITLE[1],
  // EYE_TITLE[kind][h ? 1 : 0]. A name that is not an entry (T.length) is not a text.
  let m2;
  if ((m2 = chain(expr)) && consts[m2[0].name]) {
    let values = [consts[m2[0].name]];
    for (const acc of m2.slice(1)) values = values.flatMap(v => entries(v, acc, `${expr} is not a text of ${m2[0].name}`));
    return { texts: new Set(values.flatMap(v => [...v.texts])), keys: null };
  }
  // A helper whose call is the whole expression (with something after it, it is not read).
  if ((m2 = /^(\w+)\(/.exec(expr)) && closing(expr, m2[1].length) === expr.length - 1 && consts[m2[1]] && consts[m2[1]].texts) return { texts: consts[m2[1]].texts, keys: null };
  if (/^\w+$/.test(expr) && consts[expr]) return consts[expr];
  if (lenient) return { texts: new Set([DATA]), keys: null };
  throw new Error(`cannot tell the tooltip texts of: ${expr}`);
}

// The constants a page defines, as far as they are made of the expressions above. Only those of
// a text are kept: the others (a number, a module) are left alone. A text defined twice refuses.
// A line that reads "const NAME = …" in the text of a string, or in the markup of a page, defines
// nothing: only the code of a script does. Nor does an arrow there make a helper: the arrow of one
// stands in the code of its definition, not in a string of it (a text may speak of an arrow:
// 'run x => y first').
function readConsts(src, inCode = () => true, inString = () => false) {
  const consts = {};
  for (const m of src.matchAll(/(?:^|\n)const (\w+) = /g)) {
    if (!inCode(m.index)) continue;
    if (consts[m[1]]) throw new Error(`${m[1]} is defined twice: which one the page uses is not told`);
    try {
      const from = m.index + m[0].length, expr = exprAfter(src, from), end = from + expr.length;
      let arrow = -1;                     // the first "=>" of the definition that stands in its code
      for (let i = src.indexOf('=>', from); i >= 0 && i < end; i = src.indexOf('=>', i + 1)) if (!inString(i)) { arrow = i; break; }
      if (arrow >= 0) {
        // A helper. Its body, one expression, is read like any other: stageLabel gives 'Import'
        // or an entry of STAGE_LABEL. One that cannot be read as a whole gives the text constants
        // its body names (stageTip: STAGE_TIP).
        let body = src.slice(arrow + 2, end).replace(/^\{|\}$/g, '').trim();
        while (body[0] === '(' && closing(body, 0) === body.length - 1) body = body.slice(1, -1).trim();
        let texts;
        try { texts = [...evalExpr(body, consts, false).texts]; }
        catch (_) { texts = [...body.matchAll(/\b([A-Z][A-Z_]+)\b/g)].map(x => x[1]).filter(n => consts[n]).flatMap(n => [...consts[n].texts]); }
        if (texts.length) consts[m[1]] = { texts: new Set(texts), keys: null };
      } else consts[m[1]] = evalExpr(expr, consts, false);
    } catch (_) { /* not a text, or not understood */ }
  }
  return consts;
}

// The texts a reading gave, as the tests compare them: in a lenient reading one with no letters
// outside its data is not a text, and the data becomes the stand-in.
function finish(texts, lenient) {
  if (lenient) texts = texts.filter(t => /[A-Za-z]/.test(t.split(DATA).join(''))).map(t => t.split(DATA).join(STANDIN));
  return [...new Set(texts.map(t => t.trim()).filter(Boolean))];
}

// An attribute's value: its template expanded into every text it can become, as the browser shows
// it (the entities of the page decoded). In a script the text sits inside a string of its own,
// whose escapes (\n, \`, \') are not part of the text. (A value glued together out of several
// strings with + is not read at all, and does not get here: collect refuses it first, as a value
// no quote closes or as a form it does not read. An apostrophe beside a "+" inside a value is a
// character of the text, as it is on a page.) A ${…} is an expression of its own in a template
// literal alone (interpolated): in the markup of a page and in a string in quotes it is text,
// shown as it stands.
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026', middot: '\u00b7', times: '\u00d7' };
const entities = s => s.replace(/&(amp|lt|gt|quot|apos|nbsp|mdash|ndash|hellip|middot|times|#[0-9]+|#x[0-9a-fA-F]+);/g,
  (all, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENTITY[e]));
function expand(value, consts, inScript, lenient, interpolated) {
  let texts = [''];
  for (const p of interpolated ? parts(value) : [{ text: value }]) {
    let vs;
    if (p.text != null) vs = [entities(inScript ? unesc(p.text) : p.text)];
    else {
      try { vs = [...evalExpr(p.expr, consts, lenient).texts]; }
      catch (e) { if (!lenient) throw new Error(`${e.message} (in data-tip="${value.slice(0, 120)}")`); vs = [DATA]; }
      vs = vs.map(entities);
    }
    texts = texts.flatMap(a => vs.map(b => a + b));
  }
  return finish(texts, lenient);
}

// The script with its comments blanked, character for character (every position stays where it
// was): a // comment to the end of its line, and a /* */ one. Strings, template literals with
// their ${…} and regular expression literals are gone over as they are: a // or a /* inside them
// is not a comment. A regular expression is told from a division by what stands before it; "of"
// is a keyword in the head of a for alone; whether "await" and "yield" are keywords here (an
// async function, a generator) or names is asked of the compiler, for a keyword stands its own
// repetition ("await await x") and a name does not. Two things are checked, and a script that
// fails either is an error, not a guess: what comes out compiles as the original did; and what was
// taken for text (a string, a template's text, a regular expression) is no more than that, for
// with something plain of its kind in its place the code compiles all the same. (A regular
// expression seen where a "/" divides ran on to the next "/" once, and took the code between for
// text: the first check is blind to that, for what became of a comment is still a comment.)
const compiles = s => { try { new Function(s); return true; } catch (_) { return false; } };
const KEYWORDS = new Set(['return', 'typeof', 'case', 'in', 'of', 'instanceof', 'new', 'delete', 'void', 'throw', 'else', 'do', 'yield', 'await']);

function uncomment(src, name) {
  let out = '', q = null, cls = false, depth = 0, last = '', prev = '', head = false, srcCompiles = null;
  const groups = [];                      // an open ${…}: the brace depth at which its } closes
  const opens = [];                       // where each open ( and [ of the code stands
  const spans = [];                       // [from, to, quote] of every piece of a string (by its quote), a template's text (a backtick) or a regular expression (a slash)
  let from = -1;                          // where the string we are in began; -1 in the code
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q === '/') {                      // a regular expression literal
      if (c === '\\') { out += c + src[i + 1]; i++; continue; }
      out += c;
      if (c === '[') cls = true; else if (c === ']') cls = false;
      else if (c === '/' && !cls) { q = null; last = 'x'; prev = ''; spans.push([from, i + 1, '/']); from = -1; }
      continue;
    }
    if (q) {
      if (c === '\\') { out += c + src[i + 1]; i++; continue; }
      out += c;
      if (c === q) { spans.push([from, i + 1, q]); q = null; last = 'x'; prev = ''; from = -1; }
      else if (q === '`' && c === '$' && src[i + 1] === '{') { out += src[++i]; groups.push(depth); depth++; q = null; spans.push([from, i, '`']); from = -1; last = '{'; prev = ''; head = false; }   // an expression of its own starts here: after "return `${/re/…`" the "/" is a regular expression
      continue;
    }
    if (c === '\'' || c === '"' || c === '`') { q = c; out += c; from = i; continue; }
    if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') { out += ' '; i++; }
      if (i < src.length) out += '\n';
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2), stop = end < 0 ? src.length : end + 2;
      for (; i < stop; i++) out += src[i] === '\n' ? '\n' : ' ';
      i--;
      continue;
    }
    if (c === '/') {
      // After what can be divided it is a division: a value, "++", a closing bracket that is not
      // the head of an if, a for or a while; after a keyword or another operator it is a regular
      // expression. (That is how JavaScript reads it.)
      const value = /[)\]\w$]/.test(last) || (last === '+' && prev === '+') || (last === '-' && prev === '-');
      // The keyword is a word of its own: a property can be called .in or .return, and after it a "/" divides.
      let k = out.length;
      while (k > 0 && /\s/.test(out[k - 1])) k--;        // the whitespace before the "/"
      let j = k;
      while (j > 0 && /[\w$]/.test(out[j - 1])) j--;      // the word that stands there
      const word = out.slice(j, k);
      // "of" is a keyword in the head of a for alone (for (x of y)); as a name anywhere else, it divides.
      const inFor = opens.length > 0 && /\bfor\s+(?:await\s+)?\($/.test(out.slice(Math.max(0, opens[opens.length - 1] - 12), opens[opens.length - 1] + 1));
      // "await" and "yield" are keywords in an async function, a generator; elsewhere they are
      // names, and a "/" after them divides. The compiler tells the two apart: a keyword stands
      // its own repetition ("await await x"), a name does not ("await await").
      const keyword = KEYWORDS.has(word) && out[j - 1] !== '.' && (word !== 'of' || inFor)
        && ((word !== 'await' && word !== 'yield') || (srcCompiles ??= compiles(src)) === false || compiles(`${src.slice(0, j)}${word} ${src.slice(j)}`));
      if (!(value && !head && !keyword)) { q = '/'; cls = false; out += c; from = i; continue; }
    }
    out += c;
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (groups[groups.length - 1] === depth) { groups.pop(); q = '`'; last = 'x'; prev = ''; from = i; }   // back into the template literal
    } else if (c === '(') opens.push(i);   // only a "(" opens the head of an if, a for or a while: a "[" in it is not one
    else if (c === ')') head = /\b(?:if|for|while|with)\s*\($/.test(out.slice(0, opens.pop() + 1));
    // The head of an if, a for or a while counts for the "/" that comes right after it, and for
    // nothing else: the next thing is a statement of its own, where a "/" divides.
    if (!/\s/.test(c)) { prev = last; last = c; if (c !== ')') head = false; }
  }
  // What comes out must be the same code: it compiles when the original did, and when the
  // original did not, the rest of the tool speaks about that.
  if (compiles(src) !== compiles(out)) throw new Error(`${name}: cannot tell its comments from its code`);
  // And what was taken for text must be no more than text: with something plain of its kind in
  // the place of each piece, the code compiles as it did. A regular expression gives way to a
  // name (JavaScript reads a "/" by what stands before it: left as it is, a division taken for a
  // regular expression would go on dividing); a string keeps its quotes, a template's text its
  // ends. A piece that runs over code does not: the code is gone from it, or stands there broken.
  let plain = '', at = 0;
  for (const [a, b, k] of [...spans].sort((x, y) => x[0] - y[0])) {
    plain += out.slice(at, a) + (k === '/' ? 'x' : b - a < 3 ? out.slice(a, b) : out[a] + 'x'.repeat(b - a - 2) + out[b - 1]);
    at = b;
  }
  plain += out.slice(at);
  if (compiles(plain) !== compiles(out)) throw new Error(`${name}: cannot tell its text from its code`);
  return { text: out, spans };
}

// The attributes of a page's own markup, tag by tag: { name, at, eq, value } each, value being
// [start, end, quote] where the value stands (quote "" when it is in none). Styles and comments are
// blanked before: what is left is markup, text, and the page's own script, whose strings are
// sorted out by the caller (an attribute in one is read once, as the string's text). A "<" that
// opens no tag is text.
function attributes(markup) {
  const out = [];
  let i = 0;
  const ws = () => { while (i < markup.length && /\s/.test(markup[i])) i++; };
  while (i < markup.length) {
    if (markup[i] !== '<' || !/[a-zA-Z/!?]/.test(markup[i + 1])) { i++; continue; }
    i++;
    if (markup[i] !== '/') { while (i < markup.length && /[\w:-]/.test(markup[i])) i++; }   // the tag's name; a closing tag has none to read
    for (;;) {
      ws();
      if (i >= markup.length || markup[i] === '>') { i++; break; }
      if (markup[i] === '/') { i++; continue; }           // the "/" of "/>"
      if (markup[i] === '<') break;                       // a "<" inside a tag: the markup is broken; read on from it
      const at = i;
      while (i < markup.length && !/[\s=/>]/.test(markup[i])) i++;
      const a = { name: markup.slice(at, i).toLowerCase(), at, eq: -1, value: null };
      const save = i;
      ws();
      if (markup[i] === '=') {
        a.eq = i;
        i++; ws();
        const q = markup[i] === '"' || markup[i] === "'" ? markup[i++] : '';
        const start = i;
        if (q) { while (i < markup.length && markup[i] !== q) i++; if (i < markup.length) i++; }
        else while (i < markup.length && !/[\s>]/.test(markup[i])) i++;
        a.value = [start, q ? i - 1 : i, q];
      } else i = save;
      out.push(a);
    }
  }
  return out;
}

// The value of an attribute written in a string of a script: from its opening quote (right before
// `at`) to the one that closes it, over the ${…} of a template, quotes inside them included. The
// text of a template ends at its backtick: an attribute still open there is glued to what follows
// the template, and is not read. null when no quote closes it.
function attrValue(src, at, quote) {
  for (let i = at; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') { i++; continue; }
    if (c === '$' && src[i + 1] === '{') { const j = closing(src, i + 1); if (j < 0) return null; i = j; continue; }
    if (c === quote && quote === '`') return null;
    if (c === '"') return [at, i];
  }
  return null;
}

// Tips written in a form that is not read at all: a tip set through one of these never reaches the
// checks, so each is an error rather than a silence. Three are the places a thing can stand in:
//   - the code of a script (a page's own included): the code forms are looked for here, never in a
//     string, so a help text that mentions them is left alone;
//   - the string of a script: markup lives there. The attribute forms are looked for here only, so
//     a variable of the code named title is nothing of the kind. An attribute's name is read as a
//     page reads it: in any case, with spaces around its "=", and where an attribute stands: after
//     a whitespace, after the quote that opens the markup, after a "}" of the template, or after
//     the "/" that a page takes for a whitespace between a tag and its attributes (<b/data-tip="…">;
//     a "/title=" in the path of a URL is refused all the same, a page would read it so). A regular
//     expression is not looked into: markup in one is code, not a page;
//   - the markup of a page itself: read attribute by attribute (function attributes), so a
//     parameter of a URL or a text that looks like a tag is nothing of the kind either.
// Object.assign and Object.defineProperty are looked at to the end of their call, below.
const START = names => `(?<=[\\s'"\`}/])(?:${names})\\s*=\\s*`;
// (after its "=": a single quote, a backslash-escaped one, an escaped double quote, a backslash
// before anything else, or the first character of a value that has no quotes at all. All after the
// attribute's name, never apart from it: an escaped quote in any other string is nothing of the kind.)
const UNREAD_MARKUP = new RegExp(`${START('data-tip|title')}(?:(?:\\\\)?'|\\\\"|\\\\(?!")|[^\\s"'\\\\>])`, 'gi');
// A tip set through a bracket is not read, whatever the operator; through a dot, "=" is read and
// the others are not: every operator of assignment JavaScript has but "=". Whitespace may stand
// between the tokens of a form, a comment too (it is blanked by then): btn.dataset + a newline +
// .tip += … is the form written loose, and is refused like the tight one. A dataset taken out of
// its element (const { dataset } = btn; dataset.tip = …) is refused like a bracket.
const OP = String.raw`(?:\*\*=|>>>=|<<=|>>=|&&=|\|\|=|\?\?=|[+\-*/%&^|]=)`;
const SET = String.raw`(?:${OP}|=(?!=))`;
// The objects that are the window: their "title" is no control's. (frames is not among them: here
// a variable of that name would hold a transcript's frames sooner than the window.)
const WINDOW = new Set(['document', 'window', 'self', 'top', 'parent', 'globalThis']);
// The quotes a name may be written in where it is read as a name: single, double, or those of a
// template literal with nothing put into it.
const QUOTE = String.raw`['"\x60]`;
const UNREAD_CODE = new RegExp([
  String.raw`setAttribute\s*\(\s*(${QUOTE})(?:data-tip|title)\1`,
  String.raw`(?<![\w$.])dataset\s*\.\s*tip\s*${SET}`,
  String.raw`dataset\s*\[\s*(${QUOTE})tip\2\s*\]\s*${SET}`,
  String.raw`\[\s*(${QUOTE})(?:title|data-tip)\3\s*\]\s*${SET}`,
  String.raw`\[\s*(${QUOTE})dataset\4\s*\]\s*\.\s*tip\s*${SET}`,
  String.raw`\[\s*(${QUOTE})dataset\5\s*\]\s*\[\s*(${QUOTE})tip\6\s*\]\s*${SET}`,
  String.raw`\.\s*(?:title|dataset\s*\.\s*tip)\s*${OP}`,
].join('|'), 'g');

const blank = s => s.replace(/[^\n]/g, ' ');   // nothing left but the line breaks: every position kept

// A page as a browser reads it, in one pass. In the markup an HTML comment runs to its "-->" (or to
// the end of the page), and a script inside one is not a script of the page. What a script or a
// style of the page holds is not markup: a "<!--" in a script is JavaScript's own, a comment to the
// end of its line, and takes nothing else with it. Out comes the page with its comments, the text of
// its styles and the comments of its scripts blanked, every position kept; with it the strings of
// its scripts, and where the code of each stands. A script or a style that never ends is neither.
function readPage(raw, name) {
  let out = '', at = 0;
  const spans = [], scripts = [];
  const opens = /<!--|<(script|style)\b[^>]*>/gi;
  for (let m; (m = opens.exec(raw));) {
    if (m.index < at) continue;   // inside a script or a style taken already
    out += raw.slice(at, m.index);
    if (m[0] === '<!--') {
      const end = raw.indexOf('-->', m.index + 4), stop = end < 0 ? raw.length : end + 3;
      out += blank(raw.slice(m.index, stop));
      at = stop;
      continue;
    }
    const from = m.index + m[0].length, close = raw.toLowerCase().indexOf(`</${m[1].toLowerCase()}>`, from);
    if (close < 0) { out += m[0]; at = from; continue; }
    if (m[1].toLowerCase() === 'script') {
      const inner = uncomment(raw.slice(from, close), name);
      noHtmlLikeComments(inner.text, inner.spans, name);
      spans.push(...inner.spans.map(([a, b, k]) => [a + from, b + from, k]));
      scripts.push([from, close]);
      out += raw.slice(m.index, from) + inner.text;
    } else out += raw.slice(m.index, from) + blank(raw.slice(from, close));
    at = close;
  }
  return { text: out + raw.slice(at), spans, scripts };
}

// "<!--" in the code of a script is a comment of JavaScript, to the end of its line, and "-->" at the
// head of a line of code is one too: this tool reads neither, so a script with one is refused. (In
// the text of a string they are text, and in a comment they are nothing: it is blanked already.)
function noHtmlLikeComments(text, spans, name) {
  for (const m of text.matchAll(/<!--|^[ \t]*-->/gm)) {
    if (!spans.some(([a, b]) => m.index >= a && m.index < b)) throw new Error(`${name}: cannot tell its comments from its code: ${m[0].trim()}`);
  }
}

function collect(webDir, attr = 'data-tip') {
  const lenient = attr !== 'data-tip';
  const all = new Set();
  for (const f of fs.readdirSync(webDir).filter(f => /\.(html|js)$/.test(f))) {
    if (f === 'i18n.js' || f === 'tooltip.js') continue;
    const script = f.endsWith('.js');
    // What stands in a comment is not code: blanked, every position kept, in a page's own script
    // too. A page is read as a browser reads it (readPage): an HTML comment runs to its "-->" in the
    // markup alone, so a script inside one is not looked at, and one inside a script is not the
    // page's. What stands in a page's style is not markup either: a selector's [data-tip="…"] names
    // the attribute, it is no text.
    let src, spans = [], scripts = [];   // scripts: where the code of a page's own scripts stands
    if (script) {
      ({ text: src, spans } = uncomment(fs.readFileSync(path.join(webDir, f), 'utf8'), f));
      noHtmlLikeComments(src, spans, f);
    } else ({ text: src, spans, scripts } = readPage(fs.readFileSync(path.join(webDir, f), 'utf8'), f));
    // Where a thing stands: in a string (of a quote of its own), or in the code of a script.
    const stringAt = i => spans.find(([a, b]) => i >= a && i < b);
    const inString = i => !!stringAt(i);
    const inCode = i => !inString(i) && (script || scripts.some(([a, b]) => i >= a && i < b));
    // In the text of a string, a template's text included: where markup can live. A regular
    // expression is a string to inCode (it is not code either), but no place for an attribute.
    const inText = i => { const s = stringAt(i); return !!s && s[2] !== '/'; };
    const unread = (at, why) => { throw new Error(`${f}: ${why}: ${src.slice(at, at + 40)}`); };
    for (const m of src.matchAll(UNREAD_MARKUP)) if (inText(m.index)) unread(m.index, 'a tip in a form this tool does not read');
    for (const m of src.matchAll(UNREAD_CODE)) if (inCode(m.index)) unread(m.index, 'a tip in a form this tool does not read');
    for (const m of src.matchAll(/\b(?:Object\s*\.\s*(?:assign|defineProperties|defineProperty)|Reflect\s*\.\s*(?:set|defineProperty))\s*\(/g)) {
      if (!inCode(m.index)) continue;
      const end = closing(src, m.index + m[0].length - 1);   // through the calls inside the call
      if (/\b(?:title|dataset|data-tip)\b/.test(src.slice(m.index, end < 0 ? src.length : end))) unread(m.index, 'a tip in a form this tool does not read');
    }
    const consts = readConsts(src, inCode, inString);
    // In the strings of a script: the attribute's value, to the quote that closes it (in a
    // template: to the backtick that ends its text, if that comes first). In a string in quotes
    // the value closes inside the string: one that opens where the string itself ends ("<b
    // data-tip=" + x + ">"), or that closes only outside of it ('<b data-tip="A.'; const q = "B.";),
    // is glued to what is not the string's own, and is not read.
    for (const m of src.matchAll(new RegExp(`${START(attr)}"`, 'gi'))) {
      if (!inText(m.index)) continue;
      const span = stringAt(m.index);
      const v = attrValue(src, m.index + m[0].length, span[2]);
      if (!v || (span[2] !== '`' && v[1] >= span[1] - 1)) unread(m.index, 'a value no quote closes');
      expand(src.slice(v[0], v[1]), consts, true, lenient, span[2] === '`').forEach(t => all.add(t));
    }
    // The markup of a page: attribute by attribute. What stands in a string of the page's own
    // script is not the page's markup: markup in one was read above, as the string's text, its
    // escapes off (read again here, an escape would count for two characters, and come out as a
    // second, wrong text). Nor is what stands in a regular expression of the script: markup in one
    // is code, not a page.
    if (!script) for (const a of attributes(src)) {
      if (a.name !== attr.toLowerCase() || a.eq < 0) continue;   // another attribute, or one with no value: no text
      if (stringAt(a.at)) continue;   // in a string of the script, or in a regular expression of it
      if (a.value[2] !== '"') unread(a.at, a.value[2] ? 'a tip in a form this tool does not read' : 'an attribute not in double quotes');
      expand(src.slice(a.value[0], a.value[1]), consts, false, lenient, false).forEach(t => all.add(t));
    }
    // The same tip set from the script: control.title = …, control.dataset.tip = … (whitespace or a
    // comment may stand between the tokens: control.dataset + a newline + .tip = …). The title of
    // the window itself is not a control's (document, window, self, top, parent, globalThis: as a
    // bare name, not as the end of a longer chain).
    for (const m of src.matchAll(/((?:\w+\s*\.\s*)*\w*)\s*\.\s*(title|dataset\s*\.\s*tip)\s*=(?!=)/g)) {
      if (WINDOW.has(m[1].replace(/\s+/g, '')) || !inCode(m.index)) continue;
      if ((m[2][0] === 'd') !== !lenient) continue;
      let texts;
      try { texts = [...evalExpr(exprAfter(src, m.index + m[0].length, openTernaries(src, spans, m.index)), consts, lenient).texts]; }
      catch (e) { if (!lenient) throw e; texts = [DATA]; }
      finish(texts, lenient).forEach(t => all.add(t));
    }
  }
  return [...all].sort((a, b) => a.localeCompare(b));
}

module.exports = { collect, STANDIN, unesc, uncomment };

if (require.main === module) {
  const tips = collect(process.argv[2] || path.join(__dirname, '..', '..', 'web'), process.argv[3] || 'data-tip');
  process.stdout.write(JSON.stringify(tips, null, 1) + '\n');
}
