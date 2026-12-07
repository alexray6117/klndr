// show_liter.js — core of the page: get one record, animate the card.
//
// Timeline (change here only): fade-in 3s -> hold 10s -> fade-out 3s -> hidden.
// With ?live the card is a cycle: after it disappears, a new record is asked again.
//
// Where the record comes from:
//   http(s)://  -> serve_liter.py reads the table liter of literdb.db at this moment
//                  (no prepared array: a changed record shows up on the next card);
//   file://     -> the browser cannot query the base there, so the generated copy
//                  liter_data.js (or liter.json) is used instead.

const FADE_IN_MS  = 3000;   // opacity 0 -> 1
const HOLD_MS     = 10000;  // fully visible, stay
const FADE_OUT_MS = 3000;   // opacity 1 -> 0

const SERVED = /^https?:$/.test(location.protocol);   // opened via serve_liter.py
const LIVE   = SERVED && /[?&]live/.test(location.href);

// ---------- asked of the base ----------
// The seed is the current second, so the same second gives the same record everywhere,
// and every new second (or page reload) can give another one.
function askBase(n) {
  const second = Math.floor(Date.now() / 1000);
  return fetch(`liter?seed=${second}&n=${n}`, { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
    .then(rows => {
      if (!rows.length) throw new Error('no records: the table liter is empty');
      return rows[0];
    });
}

// ---------- copy for the case file:// ----------
function mulberry32(seed) {                  // small deterministic PRNG
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, seed | 1) >>> 0; // xorshift mix
    t = t + Math.imul(t ^ t >>> 7, t | 61) | 0;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function pickFromCopy(rows) {                       // record of the copy, by the second
  const rnd = mulberry32(Math.floor(Date.now() / 1000));
  return rows[Math.floor(rnd() * rows.length)];
}

// ---------- one record for the card ----------
function getLiter() {
  if (SERVED) return askBase(1);
  if (Array.isArray(window.LITER_DATA) && window.LITER_DATA.length) {
    return Promise.resolve(pickFromCopy(window.LITER_DATA));
  }
  if (typeof fetch !== 'function') {
    return Promise.reject(new Error('no fetch and no window.LITER_DATA'));
  }
  return fetch('liter.json', { cache: 'no-store' })    // last fallback: served JSON
    .then(r => r.json())
    .then(rows => {
      if (!rows.length) throw new Error('liter.json is empty');
      return pickFromCopy(rows);
    });
}

// ---------- building the card ----------
function buildCard(record) {
  const card = document.createElement('div');
  card.className = 'liter-card';

  if (record.theme) {                         // heading (theme), optional
    const h = document.createElement('h2');
    h.className = 'liter-theme';
    h.textContent = record.theme;
    card.appendChild(h);
  }

  const p = document.createElement('p');      // text of the thought
  p.className = 'liter-text';
  p.textContent = record.text;
  card.appendChild(p);

  document.body.appendChild(card);
  return card;
}

// ---------- hint when there is no record ----------
function showHint(text) {
  const p = document.createElement('p');
  p.className = 'hint';
  p.textContent = text;
  document.body.appendChild(p);
}

// ---------- animation ----------
function play(card, onFinished) {
  // Force layout of the initial state, so that the transition really runs.
  void card.offsetWidth;

  // 1) fade-in 3s: opacity 0 -> 1 via CSS transition (--fade-ms = duration)
  card.style.setProperty('--fade-ms', FADE_IN_MS + 'ms');
  requestAnimationFrame(() => card.classList.add('visible'));

  // 2) hold 10s, then 3) fade-out 3s
  setTimeout(() => {
    card.style.setProperty('--fade-ms', FADE_OUT_MS + 'ms');
    card.classList.remove('visible');

    // 4) stay hidden: listener added only now, so the fade-in's
    // transitionend cannot hide the card early. Only the opacity end counts
    // (the transform transition is ignored), then the listener is removed.
    const onEnd = (e) => {
      if (e.propertyName !== 'opacity') return;
      card.removeEventListener('transitionend', onEnd);
      card.classList.add('finished');
      card.remove();                        // the old card leaves the DOM
      if (onFinished) onFinished();         // ?live -> next record from the base
    };
    card.addEventListener('transitionend', onEnd);
  }, FADE_IN_MS + HOLD_MS);
}

// ---------- start (one cycle, or endless cycles under ?live) ----------
function cycle() {
  getLiter()
    .then(record => play(buildCard(record), LIVE ? cycle : null))
    .catch((err) => {
      console.error('show_liter: no record ->', err);
      showHint(SERVED
        ? 'Cannot get a record from the base. Start: python serve_liter.py, ' +
          'then open http://localhost:8000/ (add ?live for a new record each cycle)'
        : 'No copy of the data: liter_data.js is missing. ' +
          'Run: python export_liter_json.py (offline) or python serve_liter.py (dynamic).');
    });
}

cycle();
