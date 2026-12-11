/* Az ESG Lens pitch vezetett bemutatója (a tep-frontend sajtóbemutatójának motorja, átalakítva).
 *
 * Az élő prototípus fut egy teljes képernyős iframe-ben (ugyanarról a címről). A lépések kétfélék:
 *   - dia (kind: 'slide'): az egész képernyőt eltakaró, az alkalmazástól jól elütő hátterű dia
 *   - bemutató: műveletek az oldalon (app, click, type…), majd egy buborék, amely a szóban forgó elemre mutat
 * A lépéseket a steps.js adja (window.TOUR_STEPS). Minden lépésnek lehet `notes` (előadói szöveg) és `time` (mp) mezője.
 *
 * Vezérlés: → / Szóköz / PageDown előre, ← / PageUp vissza, P lejátszás/szünet, H buborék elrejtése,
 * F teljes képernyő, N előadói nézet (külön ablak a szöveggel, időzítővel és a következő lépéssel).
 */
(function () {
  'use strict';

  const STEPS = window.TOUR_STEPS || [];

  const $ = (id) => document.getElementById(id);
  const frame = $('app-frame');
  const slides = $('slides');
  const pop = $('pop');
  const popArrow = $('pop-arrow');
  const popKicker = $('pop-kicker');
  const popTitle = $('pop-title');
  const popBody = $('pop-body');
  const spot = $('spot');
  const loader = $('loader');
  const counter = $('counter');
  const progress = $('progress-bar');
  const btnPlay = $('btn-play');
  const btnHide = $('btn-hide');
  const toast = $('toast');

  let current = -1;
  let token = 0;
  let playing = false;
  let playTimer = null;
  let popHidden = false;
  let target = null; // the element the bubble points at
  let placement = 'auto';
  let pendingNav = null; // { path, promise } while the frame loads a page

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const appDoc = () => {
    try { return frame.contentDocument; } catch (e) { return null; }
  };
  const appWin = () => {
    try { return frame.contentWindow; } catch (e) { return null; }
  };

  /* ---------------- the page in the frame ---------------- */

  function framePath() {
    const doc = appDoc();
    if (!doc || !doc.location || doc.location.href === 'about:blank') return null;
    return doc.location.pathname;
  }

  function navigate(path) {
    if (pendingNav && pendingNav.path === path) return pendingNav.promise;
    const promise = new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        frame.removeEventListener('load', done);
        if (pendingNav && pendingNav.promise === promise) pendingNav = null;
        setTimeout(resolve, 350); // let the page hydrate
      };
      const timer = setTimeout(done, 15000);
      frame.addEventListener('load', done);
    });
    pendingNav = { path, promise };
    frame.src = path;
    return promise;
  }

  async function goto(path) {
    if (pendingNav) {
      if (pendingNav.path === path) return pendingNav.promise;
      await pendingNav.promise;
    }
    if (framePath() === path) return;
    return navigate(path);
  }

  // A target: a CSS selector, or { sel, text, within, closest, nth }: the element under `within` matching `sel`
  // whose text starts with (or else contains) `text` (the innermost such element), then its `closest` ancestor
  // Only elements that are on the page count (the site keeps hidden copies of some lists for printing).
  const visible = (el) => el.getClientRects().length > 0;

  function find(spec) {
    const doc = appDoc();
    if (!doc || !spec) return null;
    if (typeof spec === 'string') return Array.from(doc.querySelectorAll(spec)).find(visible) || null;
    const root = (spec.within && Array.from(doc.querySelectorAll(spec.within)).find(visible)) || doc;
    let els = Array.from(root.querySelectorAll(spec.sel || '*')).filter(visible);
    if (spec.text) {
      const want = spec.text.toLowerCase();
      const text = (el) => el.textContent.trim().toLowerCase();
      // text that starts that way wins; failing that, text that contains it (labels may begin with hidden marks)
      let hits = els.filter((el) => text(el).startsWith(want));
      if (!hits.length) hits = els.filter((el) => text(el).includes(want));
      els = hits.filter((el) => !hits.some((other) => other !== el && el.contains(other)));
    }
    let el = els[spec.nth || 0] || null;
    if (el && spec.closest) el = el.closest(spec.closest) || el;
    return el;
  }

  async function waitFor(spec, ms) {
    const until = Date.now() + (ms || 6000);
    for (;;) {
      const el = find(spec);
      if (el) return el;
      if (Date.now() > until) return null;
      await sleep(150);
    }
  }

  function scrollToEl(el, mode) {
    const win = appWin();
    if (!win || !el) return;
    const r = el.getBoundingClientRect();
    const vh = win.innerHeight;
    // tall elements: their top just under the site's sticky header; others: the middle of the screen
    const top = mode === 'top' || r.height > vh * 0.62 ? win.scrollY + r.top - 110 : win.scrollY + r.top - (vh - r.height) / 2 + 40;
    win.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  // React keeps its own copy of an input's value; set it through the native setter so onChange fires
  function setValue(el, value) {
    const win = appWin();
    const proto = el.tagName === 'TEXTAREA' ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new win.Event('input', { bubbles: true }));
  }

  /* ---------------- actions ---------------- */

  const actions = {
    goto: (path) => goto(path),
    wait: (ms) => sleep(ms),
    scrollTo: async (spec) => {
      scrollToEl(await waitFor(spec), 'top');
      await sleep(700);
    },
    click: async (spec, t) => {
      const el = await waitFor(spec);
      if (!el || t !== token) return;
      scrollToEl(el);
      await sleep(450);
      if (t === token) el.click();
      // a clicked checkbox or button keeps the focus; give the keys back to the tour
      const doc = appDoc();
      if (doc && doc.activeElement && doc.activeElement.blur) doc.activeElement.blur();
      await sleep(300);
    },
    // clicks the element only if it is there right now (e.g. closing a tooltip a previous step opened)
    clickIf: async (spec) => {
      const el = find(spec);
      if (el) el.click();
      await sleep(150);
    },
    // { target, text }: types the text into an input as a person would
    type: async ({ target: spec, text }, t) => {
      const el = await waitFor(spec);
      if (!el) return;
      scrollToEl(el);
      await sleep(450);
      el.focus({ preventScroll: true });
      setValue(el, '');
      for (let i = 1; i <= text.length; i++) {
        if (t !== token) return;
        setValue(el, text.slice(0, i));
        await sleep(90);
      }
      // give the keys back to the tour (the arrows would move the caret in the box)
      el.blur();
      await sleep(500);
    },
    // { app: ['reset', 'sample', 'processed', { step: 'review' }, ['inspect', 'E03']] }
    // drives the prototype through its tour hook (window.__ESG_LENS__ in src/store.tsx)
    app: async (list, t) => {
      await goto('/');
      let api = null;
      for (let i = 0; i < 60 && !api; i++) {
        const win = appWin();
        api = win && win.__ESG_LENS__;
        if (!api) await sleep(100);
      }
      if (!api) return;
      for (const item of list) {
        if (t !== token) return;
        if (typeof item === 'string') await api[item]();
        else if (Array.isArray(item)) await api[item[0]](item[1]);
        else api.apply(item);
        await sleep(60); // let React render between state changes
      }
      const win = appWin();
      if (win) win.scrollTo({ top: 0 });
      await sleep(250);
    },
  };

  async function run(list, t) {
    for (const action of list || []) {
      if (t !== token) return;
      const key = Object.keys(action)[0];
      if (actions[key]) await actions[key](action[key], t);
    }
  }

  /* ---------------- the bubble ---------------- */

  function hidePop() {
    pop.classList.remove('show');
    spot.classList.remove('show');
    target = null;
  }

  function showPop(step, el) {
    popKicker.textContent = step.kicker || '';
    popTitle.textContent = step.title || '';
    popBody.innerHTML = step.body || '';
    target = el;
    placement = step.place || 'auto';
    pop.classList.toggle('wide', !!step.wide);
    layout();
    requestAnimationFrame(() => {
      if (!popHidden) pop.classList.add('show');
      if (!popHidden && el) spot.classList.add('show');
    });
  }

  const GAP = 22;
  const EDGE = 16;
  const DOCK = 92; // room for the control bar at the bottom

  // Places the bubble beside the target (right, left, below, above – whichever fits first), with its arrow on
  // the target, and a soft spotlight under the target. Runs every frame, so it follows scrolling and layout shifts.
  function layout() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pw = pop.offsetWidth;
    const ph = pop.offsetHeight;
    let r = null;
    if (target && target.isConnected) {
      const b = target.getBoundingClientRect();
      const fr = frame.getBoundingClientRect();
      const top = Math.max(b.top + fr.top, 0);
      const bottom = Math.min(b.bottom + fr.top, vh);
      const left = Math.max(b.left + fr.left, 0);
      const right = Math.min(b.right + fr.left, vw);
      if (bottom - top > 12 && right - left > 12) r = { top, bottom, left, right };
    }

    let x;
    let y;
    let side = null;
    if (r) {
      const cx = (r.left + r.right) / 2;
      const cy = (r.top + r.bottom) / 2;
      const clampY = (v) => Math.min(Math.max(v, EDGE), vh - DOCK - ph);
      const clampX = (v) => Math.min(Math.max(v, EDGE), vw - pw - EDGE);
      const options = {
        right: () => (r.right + GAP + pw <= vw - EDGE ? [r.right + GAP, clampY(cy - ph / 2)] : null),
        left: () => (r.left - GAP - pw >= EDGE ? [r.left - GAP - pw, clampY(cy - ph / 2)] : null),
        bottom: () => (r.bottom + GAP + ph <= vh - DOCK ? [clampX(cx - pw / 2), r.bottom + GAP] : null),
        top: () => (r.top - GAP - ph >= EDGE ? [clampX(cx - pw / 2), r.top - GAP - ph] : null),
      };
      const order = placement === 'auto' ? ['right', 'left', 'bottom', 'top'] : [placement, 'right', 'left', 'bottom', 'top'];
      for (const s of order) {
        const hit = options[s]();
        if (hit) { [x, y] = hit; side = s; break; }
      }
      if (side) {
        // the arrow sits on the bubble's edge facing the target, lined up with the target's middle
        const along = side === 'left' || side === 'right' ? Math.min(Math.max(cy - y, 28), ph - 28) : Math.min(Math.max(cx - x, 28), pw - 28);
        popArrow.className = 'pop-arrow ' + side;
        popArrow.style.setProperty('--along', along + 'px');
      }
      spot.style.transform = `translate(${r.left - 10}px, ${r.top - 10}px)`;
      spot.style.width = r.right - r.left + 20 + 'px';
      spot.style.height = r.bottom - r.top + 20 + 'px';
      if (!popHidden && pop.classList.contains('show')) spot.classList.add('show');
    } else {
      spot.classList.remove('show');
    }
    if (!side) {
      // nothing to point at (or no room): bottom right, above the controls. A manual step still
      // waiting for its screen goes top right instead, so it never hides the app's own
      // "next" button (bottom right) that the presenter has to click.
      x = vw - pw - 28;
      y = pop.classList.contains('waiting') ? 120 : vh - DOCK - ph - 8;
      popArrow.className = 'pop-arrow none';
    }
    pop.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  (function tick() {
    if (pop.classList.contains('show') || spot.classList.contains('show')) layout();
    requestAnimationFrame(tick);
  })();

  /* ---------------- slides ---------------- */

  function showSlide(step) {
    const el = document.createElement('section');
    el.className = 'slide' + (step.center ? ' center' : '');
    el.innerHTML = step.html;
    const old = slides.querySelector('.slide.on');
    slides.appendChild(el);
    slides.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    if (old) {
      old.classList.remove('on');
      setTimeout(() => old.remove(), 600);
    }
  }

  function hideSlides() {
    slides.classList.remove('on');
    const old = slides.querySelector('.slide.on');
    if (old) {
      old.classList.remove('on');
      setTimeout(() => old.remove(), 600);
    }
  }

  // while a slide is up, the next demo step's page loads behind it
  function preloadAfter(index) {
    const nextStep = STEPS[index + 1];
    if (!nextStep || nextStep.kind === 'slide') return;
    if (nextStep.manual && !framePath()) return goto('/');
    const first = (nextStep.actions || [])[0];
    if (first && first.goto) goto(first.goto);
  }

  /* ---------------- steps ---------------- */

  async function goToStep(index) {
    if (index < 0 || index >= STEPS.length) return;
    const t = ++token;
    current = index;
    const step = STEPS[index];
    clearTimeout(playTimer);
    // a bubble closed on the previous step comes back with the next one
    if (popHidden) {
      popHidden = false;
      btnHide.classList.remove('on');
    }
    counter.textContent = `${index + 1} / ${STEPS.length}`;
    progress.style.width = ((index + 1) / STEPS.length) * 100 + '%';
    document.body.classList.toggle('on-slide', step.kind === 'slide');
    try { history.replaceState(null, '', '#' + (index + 1)); } catch (e) { /* file:// or sandboxed */ }
    syncPresenter();

    if (step.kind === 'slide') {
      pop.classList.remove('waiting', 'manual');
      hidePop();
      loader.classList.remove('on');
      showSlide(step);
      await run(step.actions, t);
      if (t !== token) return;
      preloadAfter(index);
    } else {
      hidePop();
      hideSlides();
      const slow = setTimeout(() => t === token && loader.classList.add('on'), 600);
      await run(step.actions, t);
      // a manual step only needs the app to be there (e.g. after a deep link); it never resets it
      if (step.manual && !framePath()) await goto('/');
      if (t !== token) return clearTimeout(slow);
      // manual steps: the presenter drives the app, so the bubble waits in the corner and
      // jumps to its element as soon as that screen is on
      const el = step.target ? await waitFor(step.target, step.manual ? 800 : 4000) : null;
      clearTimeout(slow);
      loader.classList.remove('on');
      if (t !== token) return;
      if (el && !step.manual) {
        scrollToEl(el, step.scroll);
        await sleep(700);
        if (t !== token) return;
      }
      pop.classList.toggle('waiting', !el && !!step.target && !!step.manual);
      pop.classList.toggle('manual', !!step.manual);
      if (el && step.manual) revealOnce(el);
      showPop(step, el);
      if (!el && step.target && step.manual) follow(step, t);
    }
    if (playing) schedule(step);
  }

  // a manual step's element that is below or above the visible area: scroll it into view once
  function revealOnce(el) {
    const win = appWin();
    if (!win) return;
    const r = el.getBoundingClientRect();
    if (r.top < 70 || r.bottom > win.innerHeight - 100) scrollToEl(el);
  }

  async function follow(step, t) {
    const until = Date.now() + 10 * 60 * 1000;
    while (t === token && Date.now() < until) {
      const el = find(step.target);
      if (el) {
        target = el;
        pop.classList.remove('waiting');
        revealOnce(el);
        if (!popHidden) spot.classList.add('show');
        layout();
        return;
      }
      await sleep(250);
    }
  }

  function schedule(step) {
    clearTimeout(playTimer);
    if (current >= STEPS.length - 1) return setPlaying(false);
    playTimer = setTimeout(() => goToStep(current + 1), step.dwell || (step.kind === 'slide' ? 9000 : 10000));
  }

  function setPlaying(on) {
    playing = on;
    clearTimeout(playTimer);
    btnPlay.classList.toggle('on', on);
    btnPlay.setAttribute('aria-label', on ? 'Szünet' : 'Automatikus lejátszás');
    btnPlay.innerHTML = on ? ICONS.pause : ICONS.play;
    if (on && current >= 0) schedule(STEPS[current]);
  }

  function setPopHidden(on) {
    popHidden = on;
    btnHide.classList.toggle('on', on);
    if (on) {
      pop.classList.remove('show');
      spot.classList.remove('show');
    } else if (current >= 0 && STEPS[current].kind !== 'slide') {
      pop.classList.add('show');
      if (target) spot.classList.add('show');
      layout();
    }
  }

  function flash(msg) {
    toast.textContent = msg;
    toast.classList.add('on');
    clearTimeout(flash.timer);
    flash.timer = setTimeout(() => toast.classList.remove('on'), 1800);
  }

  function toggleFullscreen() {
    const d = document;
    const el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    } else {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) Promise.resolve(req.call(el)).catch(() => {});
    }
  }

  const next = () => goToStep(current + 1);
  const prev = () => goToStep(current - 1);

  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    // while someone types in the page, only a presenter's clicker (PageDown / PageUp) and Escape belong to the tour
    const el = e.target || {};
    const typing =
      el.isContentEditable || /TEXTAREA|SELECT/.test(el.tagName || '') ||
      (el.tagName === 'INPUT' && /^(text|search|email|number|tel|url|password|date)$/.test(el.type));
    if (typing) {
      if (k === 'Escape') e.target.blur();
      if (k !== 'PageDown' && k !== 'PageUp') return;
    }
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); prev(); }
    else if (k === 'p' || k === 'P') setPlaying(!playing);
    else if (k === 'h' || k === 'H') setPopHidden(!popHidden);
    else if (k === 'f' || k === 'F') toggleFullscreen();
    else if (k === 'n' || k === 'N') openPresenter();
    else if (k === 'Home') goToStep(0);
    else if (k === 'End') goToStep(STEPS.length - 1);
  }

  /* ---------------- presenter window ----------------
   * A separate window for the speaker: the script of the current step, a stopwatch against the planned time,
   * and the next step. Opened from a click or N (browsers only allow pop-ups from a user action).
   * Same origin, so this window writes the presenter's DOM directly and the presenter's keys call onKey here.
   */

  let presenter = null;
  let clockStart = null; // starts when the window opens; ↺ restarts it when the talk begins
  const TOTAL = STEPS.reduce((n, s) => n + (s.time || 0), 0);
  const plannedEnd = (i) => STEPS.slice(0, i + 1).reduce((n, s) => n + (s.time || 0), 0);
  const mmss = (sec) => { const s = Math.max(0, Math.round(sec)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const stepTitle = (s) => (s ? s.title || (s.kind === 'slide' ? 'Dia' : '') : '');

  const PRESENTER_HTML = `<!doctype html><html lang="hu"><head><meta charset="utf-8"><title>Előadói nézet – ESG Lens</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@500&display=swap">
<style>
*{box-sizing:border-box} html,body{margin:0;height:100%}
body{background:#0a1713;color:#eef4f0;font:400 17px/1.55 Geist,system-ui,sans-serif;display:flex;flex-direction:column}
header{display:flex;align-items:center;gap:14px;padding:14px 20px;border-bottom:1px solid rgba(255,255,255,.1)}
#clock{font:500 34px/1 'Geist Mono',monospace;letter-spacing:-.02em}
#clock.late{color:#ff8a7a} #clock.close{color:#f0c065}
#plan{font-size:13px;color:rgba(238,244,240,.6);line-height:1.35}
#count{margin-left:auto;font:500 14px 'Geist Mono',monospace;color:rgba(238,244,240,.6)}
button{font:600 13px Geist,sans-serif;color:#eef4f0;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:7px 14px;cursor:pointer}
button:hover{background:rgba(255,255,255,.16)} button.primary{background:#3a7a68;border-color:#3a7a68}
main{flex:1;overflow:auto;padding:22px 24px 10px}
#kind{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#f0c065;margin-bottom:6px}
#title{font-size:26px;font-weight:700;line-height:1.2;margin:0 0 4px;letter-spacing:-.01em}
#steptime{font-size:13px;color:rgba(238,244,240,.55);margin-bottom:18px}
#notes{font-size:21px;line-height:1.6}
#notes p{margin:0 0 14px} #notes b,#notes strong{color:#f0c065;font-weight:600}
#notes .do{font-size:15px;color:rgba(238,244,240,.6);font-style:italic}
footer{padding:12px 20px;border-top:1px solid rgba(255,255,255,.1);display:flex;align-items:center;gap:10px}
#next{flex:1;min-width:0;font-size:14px;color:rgba(238,244,240,.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#next b{color:#eef4f0;font-weight:600}
#bar{height:3px;background:rgba(255,255,255,.08)} #bar div{height:100%;background:#f0c065;width:0;transition:width .4s}
</style></head><body>
<header><div id="clock">0:00</div><div id="plan"></div><span id="count"></span><button id="reset" title="Stopper nullázása">Stopper ↺</button></header>
<div id="bar"><div></div></div>
<main><div id="kind"></div><h1 id="title"></h1><div id="steptime"></div><div id="notes"></div></main>
<footer><button id="prev">‹ Előző</button><div id="next"></div><button id="nextBtn" class="primary">Következő ›</button></footer>
</body></html>`;

  function openPresenter() {
    if (presenter && !presenter.closed) { presenter.focus(); return; }
    presenter = window.open('', 'esg-lens-presenter', 'popup=yes,width=620,height=760');
    if (!presenter) { flash('A böngésző letiltotta a felugró ablakot – engedélyezd ennél az oldalnál'); return; }
    const d = presenter.document;
    d.open(); d.write(PRESENTER_HTML); d.close();
    d.getElementById('prev').addEventListener('click', prev);
    d.getElementById('nextBtn').addEventListener('click', next);
    d.getElementById('reset').addEventListener('click', () => { clockStart = Date.now(); tickClock(); });
    presenter.addEventListener('keydown', onKey);
    clockStart = Date.now();
    syncPresenter();
  }

  function syncPresenter() {
    if (!presenter || presenter.closed) return;
    const d = presenter.document;
    const s = STEPS[current];
    if (!s || !d.getElementById('title')) return;
    d.getElementById('kind').textContent = s.kind === 'slide' ? 'Dia' : 'Élő bemutató · ' + (s.kicker || '');
    d.getElementById('title').textContent = stepTitle(s);
    d.getElementById('steptime').textContent = s.time ? `Erre a lépésre: ~${s.time} mp · eddig tervezve ${mmss(plannedEnd(current))} / ${mmss(TOTAL)}` : '';
    d.getElementById('notes').innerHTML = s.notes || '<p class="do">(nincs előadói szöveg)</p>';
    d.getElementById('count').textContent = `${current + 1} / ${STEPS.length}`;
    const n = STEPS[current + 1];
    d.getElementById('next').innerHTML = n ? `Következik: <b>${stepTitle(n)}</b>` : 'Ez az utolsó lépés';
    d.querySelector('#bar div').style.width = ((current + 1) / STEPS.length) * 100 + '%';
    d.querySelector('main').scrollTop = 0;
    tickClock();
  }

  function tickClock() {
    if (!presenter || presenter.closed) return;
    const d = presenter.document;
    const el = d.getElementById('clock');
    if (!el) return;
    const elapsed = clockStart === null ? 0 : (Date.now() - clockStart) / 1000;
    const due = plannedEnd(current);
    el.textContent = mmss(elapsed);
    el.className = elapsed > TOTAL ? 'late' : elapsed > due + 10 ? 'close' : '';
    d.getElementById('plan').innerHTML = `keret ${mmss(TOTAL)}<br>${elapsed > due ? 'csúszás ' + mmss(elapsed - due) : 'tartalék ' + mmss(due - elapsed)}`;
  }
  setInterval(tickClock, 500);
  window.addEventListener('beforeunload', () => { if (presenter && !presenter.closed) presenter.close(); });

  /* ---------------- wiring ---------------- */

  const ICONS = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
  };

  $('btn-next').addEventListener('click', next);
  $('btn-prev').addEventListener('click', prev);
  $('btn-restart').addEventListener('click', () => { setPlaying(false); goToStep(0); });
  btnPlay.addEventListener('click', () => setPlaying(!playing));
  btnHide.addEventListener('click', () => setPopHidden(!popHidden));
  // the × in the bubble: the page is free to scroll and click until the next step (the autoplay stops too)
  $('pop-close').addEventListener('click', () => {
    setPlaying(false);
    setPopHidden(true);
  });
  $('btn-full').addEventListener('click', toggleFullscreen);
  $('btn-presenter').addEventListener('click', openPresenter);
  slides.addEventListener('click', next);
  document.addEventListener('keydown', onKey);

  // the keys work while the page in the frame has the focus too; a real click in the page pauses the autoplay
  frame.addEventListener('load', () => {
    const win = appWin();
    if (!win) return;
    win.addEventListener('keydown', onKey);
    win.addEventListener('pointerdown', (e) => {
      if (e.isTrusted && playing) {
        setPlaying(false);
        flash('Szünet – a P vagy a ▶ folytatja');
      }
    }, true);
  });

  btnPlay.innerHTML = ICONS.play;
  const fromHash = parseInt((location.hash || '').slice(1), 10);
  goToStep(fromHash >= 1 && fromHash <= STEPS.length ? fromHash - 1 : 0);
})();
