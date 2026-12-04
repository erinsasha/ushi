/* ushi - tooltips.
 *
 * Keep the pointer on a control for 2 s and a tooltip explains it. The explanation is the
 * element's data-tip; its title is the heading above it. An element with only a title shows that
 * (so the browser's own tooltip never comes up first, at its own shorter delay; nor for a titled
 * element around the control: those are off while the pointer is on the control). A label with no
 * tooltip of its own shows the tooltip of its control: the one it names, or the one that follows
 * it in its row. Newlines split the text into paragraphs; `backticks` mark keys, shown like
 * <kbd>. A control reached with Tab gets the same after 2 s of focus; any key press hides it, and
 * it comes back once the pointer moves on the control, or the focus arrives there again.
 *
 * Nothing is bound per element: pointer moves are hit-tested on the document, so whatever the
 * pages render later works too, disabled controls included (Chromium does send pointer moves from
 * disabled form controls, and the hit test finds them). A control rendered again under the
 * pointer (the pipeline status, a job line) counts as the same one while it shows the same tip,
 * so its 2 seconds are not reset. While a pointer button is held (a click, a drag, a selection
 * of text) nothing shows, and the 2 seconds start over where it is released. A tooltip shows at
 * most MAX lines: it cannot be scrolled (it lets the pointer through), so what does not fit
 * ends in an ellipsis.
 *
 * While it is shown, the tooltip describes its control for a screen reader too (aria-describedby).
 * The tip of a switch stands on its label, and Tab lands on the checkbox inside: the description
 * goes to the control focused inside the one shown, never to the label around it.
 *
 * i18n.js translates data-tip like title; the tooltip itself is left alone (data-no-i18n).
 * data-no-tip on an element opts it (and what's inside it) out; iframes never get one.
 */
(function () {
  'use strict';

  const DELAY = 2000;   // ms the pointer rests on a control (or it stays focused) before its tooltip shows
  const GAP = 8;        // px between the control and the tooltip
  const EDGE = 8;       // px the tooltip keeps from the window's edges
  const MOVE = 30;      // ms between looks at a moving pointer (it moves far more often than that)
  const WATCH = 500;    // ms between looks at the control under the pointer: it can be rendered again,
                        // move, or have its title changed, all under a pointer that stands still
  const TAB = 1000;     // ms after a Tab press in which a change of focus counts as the keyboard's doing
  const SEL = '[data-tip],[title]';
  const ID = 'ushi-tip';
  const MAX = 12;        // lines a tooltip shows; what does not fit ends in "…" (it cannot be scrolled)

  // Where the tooltip goes: centered under the control, above it when there is no room below,
  // kept off the window's edges.
  function place(r, size, vw, vh) {
    const left = Math.max(EDGE, Math.min(r.left + (r.width - size.w) / 2, vw - size.w - EDGE));
    const below = r.top + r.height + GAP;
    let top = below;
    if (top + size.h > vh - EDGE) top = r.top - GAP - size.h;
    if (top < EDGE) top = below;               // no room above either: below, as far as it goes
    return { left, top: Math.max(EDGE, Math.min(top, vh - size.h - EDGE)) };
  }

  // The text of a tip, line by line; empty lines are dropped.
  const lines = s => String(s || '').split('\n').map(l => l.trim()).filter(Boolean);
  // A line of tip text: runs of text and of `keys` (in backticks).
  function parts(line) {
    const out = [];
    const re = /`([^`]+)`/g;
    let last = 0, m;
    while ((m = re.exec(line))) {
      if (m.index > last) out.push({ t: line.slice(last, m.index) });
      out.push({ t: m[1], k: true });
      last = m.index + m[0].length;
    }
    if (last < line.length) out.push({ t: line.slice(last) });
    return out;
  }

  // The lines of a tooltip, at most MAX: an ellipsis closes it in place of the rest.
  const capped = ls => (ls.length > MAX ? [...ls.slice(0, MAX - 1), '…'] : ls);
  // The lines of a tooltip, heading and text together: at most MAX. Each is [text, class]; the
  // heading's lines are marked. A title alone is the text, not a heading.
  function rows(title, body) {
    const text = lines(body);   // whitespace only is no text: a title alone is the text, not a heading
    const head = text.length && title ? lines(title).map(l => [l, 'tip-h']) : [];
    return capped([...head, ...(text.length ? text : lines(title))]).map(l => (Array.isArray(l) ? l : [l, '']));
  }

  // What has a tip: data-tip, or a title. The title is taken off a control while the pointer is
  // on it (so the browser's own tooltip doesn't come up first): such a control still has one.
  const tipped = (el, stashed) => el.matches(SEL) || stashed.has(el);

  // The control of a label, among what comes after the label in its row, in order. Each is
  // { tip: has a tip of its own, label: is a label, inside: is inside our label, shown: takes
  // room on the page, off: is opted out with data-no-tip }: the first with a tip that is shown
  // and not opted out. Another label ends the row (what follows it is that label's business),
  // unless it has a tip of its own: then it is the control, a switch say.
  function following(after) {
    for (const e of after) {
      if (e.inside) continue;
      if (e.tip) { if (e.shown && !e.off) return e; continue; }
      if (e.label) return null;
    }
    return null;
  }

  // What the tooltip describes while it is shown (aria-describedby): the control itself, or the
  // one thing focused inside it. A label is where the pointer rests and where the tip is written,
  // but it is its checkbox that Tab lands on and that a screen reader speaks of: the description
  // read is the one of the focused control, never of the label around it.
  const markOf = (cur, active) => (active && cur.contains(active) ? active : cur);

  // Node (tests): the maths and the text rules, nothing that needs a page.
  if (typeof module === 'object' && module.exports) module.exports = { place, lines, parts, tipped, capped, rows, following, markOf, DELAY, SEL, MAX };
  if (typeof document === 'undefined') return;

  const stashed = new WeakMap();   // element → the title taken off it, while the pointer is on it or inside it
  const described = new WeakMap(); // control → the aria-describedby it had before the tooltip's
  let cur = null;                  // the control the tooltip is about: the one under the pointer, or the focused one
  let under = null;                // the control under the pointer
  let off = [];                    // the elements whose titles are off now: `under`, and the titled ones around it
  let byFocus = false;             // cur was reached with the keyboard, not the pointer
  let timer = 0, moved = 0, watch = 0, x = 0, y = 0;
  let held = false;                // a pointer button is down: a drag, a selection, not a hover
  let tabbed = 0;                  // when Tab was last pressed: the focus that follows is the keyboard's doing
  let stirred = false;             // the pointer moved since the last look (not only the timer ticked)
  let outOfView = false;           // the focused control was scrolled out of the window: back in, its count starts over
  let mark = null;                 // what carries the tooltip's id as its description now: cur, or the one focused inside it
  let tip = null, drawn = '';

  // A title the app set meanwhile is the one to show: read the element first, the stash second.
  // (One the app takes off the control while the pointer is on it is not noticed: the tooltip
  // keeps it until the pointer leaves.)
  const titleOf = el => (el.hasAttribute('title') ? el.getAttribute('title') : stashed.get(el)) || '';
  const bodyOf = el => el.getAttribute('data-tip') || '';
  const rectOf = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  // What makes a control rendered again "the same one": the same tip.
  const keyOf = el => [el.tagName, el.id, bodyOf(el), titleOf(el)].join('\u0000');
  const inView = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };

  // An element with a tip, or the nearest one around it (upwards only: a label's own way to a tip
  // is apart).
  const up = el => { for (let e = el; e && e !== document.body; e = e.parentElement) if (tipped(e, stashed)) return e; return null; };
  // Whether an element takes room on the page: a hidden input is not something one points at.
  const seen = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  // Whether an element, or what is around it, is opted out with data-no-tip.
  const optedOut = el => !!el.closest('[data-no-tip]');
  // The control of a label that has no tip of its own: the one it names (by for, or by wrapping
  // it), else the first tipped element after it in its row, up to the next label. What is opted
  // out with data-no-tip gives nothing, hovered through a label as directly.
  function viaLabel(el) {
    const label = el.closest('label');
    if (!label) return null;
    // Opted out is asked of the control itself: that covers what it is inside, the tip found
    // upwards included.
    if (label.control) { if (optedOut(label.control)) return null; const c = up(label.control); return c && seen(c) ? c : null; }
    const row = label.parentElement;
    if (!row || row === document.body) return null;
    const all = [...row.querySelectorAll('*')];
    const found = following(all.slice(all.indexOf(label) + 1).map(e => {
      const tip = tipped(e, stashed);
      return { el: e, tip, label: e.tagName === 'LABEL', inside: label.contains(e), shown: tip && seen(e), off: tip && optedOut(e) };
    }));
    return found ? found.el : null;
  }

  // The element, or the nearest one around it, that has a tip; for a label without one, its
  // control. data-no-tip opts out what is inside it too, and an iframe (the Beautified document)
  // is never looked into.
  function tipOf(el) {
    if (!el || !el.closest || el.closest('[data-no-tip]') || el.closest('iframe')) return null;
    return up(el) || viaLabel(el);
  }
  // The control under (px, py).
  const hit = (px, py) => tipOf(document.elementFromPoint(px, py));

  // While the pointer is on a control its title is taken off, so the browser's own tooltip
  // doesn't come up first, and so are the titles of the elements around it: with the control's
  // own gone, the browser shows the nearest titled one above it. They go back when the pointer
  // leaves the control. A title the app set meanwhile is kept aside in its place, and is the one
  // put back.
  function stash(el) {
    if (!el.hasAttribute('title')) return;
    stashed.set(el, el.getAttribute('title'));
    el.removeAttribute('title');
    if (!off.includes(el)) off.push(el);
  }
  function unstash(el) {
    if (!stashed.has(el)) return;
    const title = stashed.get(el);
    stashed.delete(el);
    if (!el.hasAttribute('title')) el.setAttribute('title', title);
  }
  // The control's title, and the titles up to the body.
  function stashAround(el) {
    for (let e = el; e && e !== document.body; e = e.parentElement) if (e.hasAttribute('title')) stash(e);
  }
  function unstashAll() { for (const e of off) unstash(e); off = []; }

  // The tooltip is what describes the control while it is shown (markOf says which element:
  // the control, or the one focused inside it); what described it before is kept, and comes
  // back after.
  function describe(el) {
    // A copy of the live DOM can bring the tooltip's own id along: it is not the control's own.
    if (!described.has(el)) described.set(el, (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== ID).join(' '));
    const own = described.get(el);
    el.setAttribute('aria-describedby', own ? `${own} ${ID}` : ID);
  }
  function undescribe(el) {
    if (!el || !described.has(el)) return;
    const own = described.get(el);
    described.delete(el);
    if (own) el.setAttribute('aria-describedby', own); else el.removeAttribute('aria-describedby');
  }

  const shown = () => tip && !tip.classList.contains('hidden');

  function ensure() {
    if (tip && tip.isConnected) return tip;   // something may have emptied the body meanwhile
    tip = document.createElement('div');
    tip.className = 'tip hidden';
    tip.id = ID;
    tip.setAttribute('role', 'tooltip');
    tip.setAttribute('data-no-i18n', '');
    document.body.appendChild(tip);
    return tip;
  }

  function line(text, cls) {
    const p = document.createElement('div');
    if (cls) p.className = cls;
    for (const { t, k } of parts(text)) {
      if (!k) { p.appendChild(document.createTextNode(t)); continue; }
      const kb = document.createElement('kbd');
      kb.textContent = t;
      p.appendChild(kb);
    }
    return p;
  }
  // The title as the heading, then the text, line by line.
  const nodes = el => rows(titleOf(el), bodyOf(el)).map(([l, cls]) => line(l, cls));

  function hide() {
    if (!shown()) return;
    tip.classList.add('hidden');
    drawn = '';
    undescribe(mark);
    mark = null;
  }

  function draw() {
    const n = nodes(cur);
    if (!n.length) { hide(); return; }   // the app took the tip away meanwhile
    // The window's size is part of the key: after a resize the same control may need another place.
    // A tip node the page took away meanwhile is made again, whatever the key.
    const k = `${innerWidth}|${innerHeight}|${keyOf(cur)}|${rectOf(cur)}`;
    if (k === drawn && tip && tip.isConnected) return;
    drawn = k;
    const t = ensure();
    t.replaceChildren(...n);
    // What is focused inside the control may have changed under a shown tooltip (the page
    // rendered it again): the one described so far gets its own description back.
    const m = markOf(cur, document.activeElement);
    if (m !== mark) { undescribe(mark); mark = m; }
    describe(mark);
    t.classList.remove('hidden');
    // Measured from the window's corner, not from where the last tooltip stood: at the right
    // edge of the window there is little room left to it, and it would be measured narrow and tall.
    t.style.left = '0px'; t.style.top = '0px';
    const r = cur.getBoundingClientRect();
    const at = place(r, { w: t.offsetWidth, h: t.offsetHeight }, innerWidth, innerHeight);
    t.style.left = `${at.left}px`;
    t.style.top = `${at.top}px`;
  }

  const arm = () => { clearTimeout(timer); timer = setTimeout(show, DELAY); };

  // No tooltip any more. The pointer can still rest on a control (Tab moved the focus on):
  // its title stays off until the pointer leaves it, or the window does.
  function leave() {
    clearTimeout(moved);
    moved = 0;
    clearTimeout(timer);
    timer = 0;
    clearInterval(watch);
    watch = 0;
    hide();
    cur = null;
    byFocus = false;
    outOfView = false;
  }
  // The pointer is gone (off the window, the window lost focus): its control, and the titled
  // elements around it, get their titles back.
  function depart() {
    setUnder(null);
    leave();
  }

  function enter(el, byKeyboard) {
    clearInterval(watch);
    cur = el;
    byFocus = byKeyboard;
    arm();
    watch = setInterval(look, WATCH);
  }

  // Still on the control: a title the app put back on the control under the pointer (a toggle
  // changed it), or on an element around it, is taken off again, and a shown tooltip follows a
  // changed text or place.
  function stay() {
    if (under && under.isConnected) stashAround(under);
    if (shown()) draw();
  }

  // The focused control: still focused, and still on screen? A re-render or another focus ends
  // it. A scroll that takes it out of the window only hides the tooltip: back in, its count
  // starts over.
  function focusStay() {
    if (!cur.isConnected || !cur.contains(document.activeElement)) { leave(); return false; }
    // Out of the window: its count is dropped, and starts over when it is back.
    if (!inView(cur)) { outOfView = true; clearTimeout(timer); timer = 0; hide(); return false; }
    if (outOfView) { outOfView = false; hide(); if (!timer) arm(); }
    stay();
    return true;
  }

  // Every WATCH ms, and on a scroll or a resize, under a pointer that stands still (or a control
  // that stays focused): the page keeps rendering. A control that went with a scroll is followed,
  // one that scrolled away ends the hover, one elsewhere is not disturbed.
  function look() {
    if (!cur || held) return;
    if (byFocus) { focusStay(); return; }
    track(x, y);
  }

  // The pointer came onto a control, or left the one it was on: the titles off for the one it
  // is on (its own, and those around it), the ones it left get theirs back.
  function setUnder(el) {
    if (el === under) return;
    if (under) unstashAll();
    under = el;
    if (el) stashAround(el);
  }

  function track(px, py) {
    x = px; y = py;
    const el = hit(px, py);
    // The control, rendered again under the pointer (the pipeline status, a job line): not a new
    // hover, the count goes on. The new node may sit a few pixels off: the text before it changed.
    const again = el && cur && cur === under && !cur.isConnected && keyOf(el) === keyOf(cur);
    setUnder(el);
    if (el === cur) {
      // A key press hid the tooltip and cleared the count: the pointer moving on the control
      // starts it again (a timer's look alone does not: it would bring the tooltip back while
      // the user types). The pointer has the precedence over the focus that is here too.
      if (cur) { byFocus = false; if (stirred && !timer && !shown()) arm(); stay(); }
      stirred = false;
      return;                       // nothing under the pointer counts too
    }
    stirred = false;
    if (again) {
      undescribe(mark);
      mark = null;
      cur = el;
      drawn = '';
      stay();
      return;
    }
    leave();
    if (el) enter(el, false);
  }

  function show() {
    timer = 0;
    if (!cur || held) return;        // a button is down: nothing shows until it is released
    if (byFocus) { if (!focusStay()) return; }   // the focus may have moved on without telling (a re-render)
    // Still there? The page may have changed under a resting pointer. This look is the timer's own,
    // not a pointer move: a tremor of the pointer just before it must not start the count over.
    else { stirred = false; track(x, y); }
    if (timer || !cur || held) return;          // gone, or another control: its own count has begun
    draw();                          // nothing to say: draw() hides instead of showing an empty box
  }

  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    x = e.clientX; y = e.clientY;
    stirred = true;
    // A button that is down makes it a drag, not a hover. Its release can land elsewhere (inside
    // an iframe, on a context menu that swallows it) and never come back as an event: so the
    // buttons are read on every move, not remembered from the press.
    held = e.buttons !== 0;
    // A timer, not an animation frame: a page that is not being painted (a window behind
    // others, an offscreen view) never gets a frame, and the pointer still moves.
    if (moved) return;
    moved = setTimeout(() => { moved = 0; if (!held) track(x, y); }, MOVE);
  }, { passive: true });
  // Off the window. A tooltip that came with Tab stays: the focus is still there.
  document.addEventListener('pointerout', e => {
    if (e.relatedTarget) return;
    held = false;
    // The look pending for a move is not made: the pointer is gone, and it would take the control
    // it last was over for one it is on.
    clearTimeout(moved); moved = 0; stirred = false;
    setUnder(null);
    if (!byFocus) leave();
  });
  // While a button is held (a drag, a selection of text) nothing shows; where it is released,
  // the count starts over.
  document.addEventListener('pointerdown', e => {
    tabbed = 0;
    if (e.pointerType !== 'touch') held = true;
    else if (byFocus) leave();          // a tap is like a key: the tooltip that came with Tab is over
    clearTimeout(timer); timer = 0; hide();
  });
  document.addEventListener('pointerup', e => {
    held = e.buttons !== 0;          // one button released while another is down: a drag still
    if (held || e.pointerType === 'touch') return;
    // Where it was released, as the event tells it: a release can come with no move before it
    // (a click on a page just loaded), and the remembered place is then nowhere.
    track(e.clientX, e.clientY);
    if (cur) arm();
  });
  document.addEventListener('pointercancel', () => { held = false; depart(); });
  document.addEventListener('keydown', e => {
    // A move of the pointer just before the key is looked at first: the control it ended on is
    // the one the key is about, and its count is dropped with the rest (from the look that was
    // still pending it would have started after the key).
    if (moved) { clearTimeout(moved); moved = 0; if (!held) track(x, y); }
    // The tooltip that came with Tab is over: back with the next focus, or a move of the pointer.
    if (byFocus) leave(); else { clearTimeout(timer); timer = 0; hide(); }
    stirred = false;
    // Only the focus that follows a Tab explains a control: a window that gains focus, a click,
    // a tap on a touch screen fire focus events too, and none of them is the keyboard arriving.
    if (e.key === 'Tab') tabbed = Date.now();
  });
  // A scroll (of anything: the transcript follows the live recording every few seconds) is looked
  // at like a move of the pointer.
  document.addEventListener('scroll', look, { capture: true, passive: true });
  // Tabbing to a control explains it like hovering does; the pointer wins when it moves.
  document.addEventListener('focusin', e => {
    if (held || Date.now() - tabbed > TAB) return;   // not the keyboard's doing
    const el = tipOf(e.target);
    if (!el) return;
    // The pointer rests on it already: the key press that moved the focus here hid its tooltip
    // and cleared the count, so the count starts again. The pointer keeps the control.
    if (el === cur) { if (!shown()) arm(); return; }
    leave();
    enter(el, true);
  });
  document.addEventListener('focusout', () => { if (byFocus) leave(); });
  // A resize of the window (a zoom, a turning tablet) is looked at the same way.
  window.addEventListener('resize', look);
  window.addEventListener('blur', () => { held = false; depart(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { held = false; depart(); } });
})();
