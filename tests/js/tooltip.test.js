// The tooltip engine's maths and text rules (tooltip.js needs no page for them).
//
// One flat list, no describe blocks: when a suite's callback throws (a require inside it, say), the
// suite is reported as failed, yet none of its tests counts as failed: "# fail" says 0. The exit
// code does not always tell either: Node 22 exits with 0 when the throw comes before any test of
// the suite is registered (Node 18 and 20 exit with 1; checked on 18.17, 20.18, 22.20 and 22.22).
// (A file that throws as it loads, a missing import at the top, does exit with 1.) Here every test
// stands on its own, so one that cannot run is one that fails.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { place, lines, parts, tipped, capped, rows, following, markOf, DELAY, SEL, MAX } = require('../../web/tooltip.js');

// Only the constant: that the engine really waits needs a page, and is looked at in the browser.
test('the delay is 2 seconds', () => {
  assert.equal(DELAY, 2000);
});

test('a control is found by data-tip or by title', () => {
  assert.equal(SEL, '[data-tip],[title]');
});

// The engine takes a control's title off while the pointer is on it (so the browser's own tooltip
// doesn't come up first). That must not make the control lose its tooltip on the next look.
test('tipped asks the element for the tooltip selector, and the stash for a title taken off it', () => {
  let asked = '';
  const control = { matches: sel => (asked = sel) === '[data-tip],[title]' };
  assert.equal(tipped(control, new WeakMap()), true);
  assert.equal(asked, SEL);
  const stashed = new WeakMap();
  const untitled = { matches: () => false };   // no data-tip, its title is gone
  assert.equal(tipped(untitled, stashed), false);
  stashed.set(untitled, 'Taken off meanwhile');
  assert.equal(tipped(untitled, stashed), true);
});

// A tooltip cannot be scrolled (it lets the pointer through): a long one is cut, not lost whole.
test('a long text ends in an ellipsis at MAX lines, a short one is whole', () => {
  const twelve = Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`);
  assert.equal(MAX, 12);
  assert.deepEqual(capped(twelve), twelve);
  assert.deepEqual(capped([...twelve, 'Line 13', 'Line 14']), [...twelve.slice(0, 11), '…']);
  assert.deepEqual(capped([]), []);
});

// The title is the heading of the tooltip when there is a text under it; alone, it is the text.
test('rows puts the title above the text as a heading, and a title alone as plain text', () => {
  assert.deepEqual(rows('Title', 'Text'), [['Title', 'tip-h'], ['Text', '']]);
  assert.deepEqual(rows('Title\nSecond line of it', 'Text\n\nMore\n  '), [['Title', 'tip-h'], ['Second line of it', 'tip-h'], ['Text', ''], ['More', '']]);
  assert.deepEqual(rows('Only a title', ''), [['Only a title', '']]);
  assert.deepEqual(rows('Only a title', '  \n\t '), [['Only a title', '']]);   // whitespace is no text: not a heading over nothing
  assert.deepEqual(rows(null, 'Only a text'), [['Only a text', '']]);
  assert.deepEqual(rows('', ''), []);
});

// A tooltip cannot be scrolled (it lets the pointer through): the heading and the text together
// are cut at MAX lines, so the cut falls on the text.
test('a long heading and text together end in an ellipsis at MAX lines', () => {
  const head = 'First line of the title\nSecond line of the title', text = Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`).join('\n');
  assert.deepEqual(rows(head, text), [['First line of the title', 'tip-h'], ['Second line of the title', 'tip-h'], ...Array.from({ length: 9 }, (_, i) => [`Line ${i + 1}`, '']), ['…', '']]);
});

test('place centers the tooltip under the control', () => {
  assert.deepEqual(place({ left: 100, top: 100, width: 50, height: 20 }, { w: 200, h: 60 }, 1000, 800), { left: 25, top: 128 });
});

test('place keeps the tooltip off the left and the right edges of the window', () => {
  assert.equal(place({ left: 0, top: 100, width: 50, height: 20 }, { w: 200, h: 60 }, 1000, 800).left, 8);
  assert.equal(place({ left: 900, top: 100, width: 50, height: 20 }, { w: 200, h: 60 }, 1000, 800).left, 792);
});

test('place puts the tooltip above the control when there is no room below', () => {
  assert.deepEqual(place({ left: 100, top: 770, width: 50, height: 20 }, { w: 200, h: 60 }, 1000, 800), { left: 25, top: 702 });
  // room below exactly to the window's edge (less EDGE): it stays below
  assert.deepEqual(place({ left: 100, top: 700, width: 50, height: 20 }, { w: 200, h: 64 }, 1000, 800), { left: 25, top: 728 });
});

test('place, with no room above either, fits the tooltip into the window as far as it goes', () => {
  assert.deepEqual(place({ left: 100, top: 100, width: 50, height: 20 }, { w: 200, h: 780 }, 1000, 800), { left: 25, top: 12 });
  // a tooltip too high for above, but not for the window: below the control, cut by the window's bottom edge, not stuck to its top
  assert.deepEqual(place({ left: 100, top: 403, width: 50, height: 20 }, { w: 200, h: 390 }, 1000, 800), { left: 25, top: 402 });
});

test('lines splits the text at newlines and drops empty lines', () => {
  assert.deepEqual(lines('What it does.\n\n  Why it matters.  \n'), ['What it does.', 'Why it matters.']);
});

test('lines gives nothing for no text', () => {
  assert.deepEqual(lines(''), []);
  assert.deepEqual(lines(null), []);
});

test('parts tells the keys in backticks from the text around them', () => {
  assert.deepEqual(parts('Same as `⌃⇧S` here'), [{ t: 'Same as ' }, { t: '⌃⇧S', k: true }, { t: ' here' }]);
  // several keys in a line, one of them a combination
  assert.deepEqual(parts('`↵` saves · `⇧↵` adds a new line · `esc` cancels'), [
    { t: '↵', k: true }, { t: ' saves · ' }, { t: '⇧↵', k: true }, { t: ' adds a new line · ' }, { t: 'esc', k: true }, { t: ' cancels' },
  ]);
});

test('a label finds its control after it: the first with a tip that is shown, up to the next label', () => {
  const e = (tip, more = {}) => ({ tip, shown: tip, ...more });
  const field = { el: 'select', tip: true, label: false, inside: false, shown: true };
  const pick = after => { const f = following(after); return f ? f.el : null; };
  assert.equal(pick([e(false), field]), 'select');                        // a wrapper in between is nothing
  assert.equal(pick([e(true, { shown: false }), field]), 'select');      // a hidden one with a tip is passed over
  assert.equal(pick([e(true, { off: true }), field]), 'select');         // one opted out with data-no-tip too
  assert.equal(pick([e(false, { label: true }), field]), null);          // another label: the row ends here
  assert.equal(pick([e(true, { label: true, el: 'switch' }), field]), 'switch');   // a label with a tip is the control itself
  assert.equal(pick([e(false, { inside: true }), e(true, { label: true, inside: true }), field]), 'select');   // what is inside our label is not looked at
  assert.equal(pick([]), null);
  assert.equal(pick([e(false), e(false)]), null);
});

// A switch's tip is written on its label; Tab lands on the checkbox inside. A screen reader reads
// the description of the focused control, so that is what the tooltip describes, not the label.
test('what the tooltip describes: the one focused inside the control, else the control itself', () => {
  const checkbox = {}, label = { contains: e => e === checkbox }, other = { contains: () => false };
  assert.equal(markOf(label, checkbox), checkbox);
  assert.equal(markOf(label, other), label);      // the focus is elsewhere
  assert.equal(markOf(label, null), label);       // nothing is focused
});

test('parts is plain text without backticks, or with a lone one', () => {
  assert.deepEqual(parts('No keys'), [{ t: 'No keys' }]);
  assert.deepEqual(parts('A lone ` backtick'), [{ t: 'A lone ` backtick' }]);
});
