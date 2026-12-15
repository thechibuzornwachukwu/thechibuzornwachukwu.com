// AI regulation map: every country on a world map, textured by how far its AI rules have gone; the timeline replays every dated step.
(function () {
  const ORDER = ['none', 'strategy', 'bill', 'law_adopted', 'law_in_force'];
  const LABEL = ['No AI rules yet', 'Strategy', 'Bill in parliament', 'Law passed', 'Law in force'];
  const SETBACK = { withdrawn: 'Withdrawn', rejected: 'Rejected', stalled: 'Stalled', struck_down: 'Struck down', lapsed: 'Lapsed' };
  const START = { y: 2017, m: 1 };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const root = document.querySelector('.aimap');
  const board = root.querySelector('.aimap__board');
  const range = root.querySelector('.aimap__range');
  const when = root.querySelector('.aimap__when');
  const play = root.querySelector('.aimap__play');
  const now = root.querySelector('.aimap__now');
  const key = root.querySelector('.aimap__key');
  const card = root.querySelector('.aimap__body');
  const lens = root.querySelector('.aimap__lens');
  const find = root.querySelector('.aimap__find');
  const clearBtn = root.querySelector('.aimap__clear');
  const names = root.querySelector('#aimap-names');

  const toIndex = (ym) => { const [y, m] = ym.split('-').map(Number); return (y - START.y) * 12 + (m || 1) - 1; };
  const toLabel = (i) => MONTHS[i % 12].slice(0, 3) + ' ' + (START.y + Math.floor(i / 12));
  const longDate = (ym) => { const [y, m] = ym.split('-').map(Number); return m ? MONTHS[m - 1] + ' ' + y : String(y); };

  let typing = false; // true while someone is typing a search: hovering then leaves the box alone
  let data, world = [0, 0, 0, 0, 0], tiles = {}, selected = null, current = null, focus = null, timer = null;

  const SVG = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const n = document.createElementNS(SVG, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

  // one wine, five textures: blank, dots, lines, cross-hatch, solid
  const DEFS = `<defs>
    <pattern id="aimap-p1" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#fff"/><circle cx="2" cy="2" r="0.85" fill="var(--ink)"/></pattern>
    <pattern id="aimap-p2" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="3.2" fill="#fff"/><rect width="1.2" height="3.2" fill="var(--ink)"/></pattern>
    <pattern id="aimap-p3" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="var(--ink)"/><rect x="1.1" y="1.1" width="1.9" height="1.9" fill="#fff"/></pattern>
  </defs>`;

  Promise.all([fetch('/ai-regulation-map/data.json').then((r) => r.json()), fetch('/ai-regulation-map/world.json').then((r) => r.json())]).then(([d, world]) => {
    data = d;
    const last = toIndex(d.updated);
    range.max = last;
    range.value = last;
    const svg = el('svg', { viewBox: world.viewBox, class: 'aimap__svg', role: 'group', 'aria-label': 'World map' });
    svg.innerHTML = DEFS;
    svg.appendChild(el('path', { d: world.other, class: 'aimap__other' }));
    const dots = el('g', {});
    d.countries.forEach((c) => {
      c.idx = c.steps.filter(([date]) => date).map(([date, s]) => [toIndex(date), ORDER.indexOf(s)]);
      const shape = world.countries[c.iso];
      const g = el('g', { class: 'aimap__country', role: 'button', tabindex: '0', 'aria-label': c.name, 'aria-pressed': 'false' });
      g.appendChild(el('path', { d: shape.d }));
      if (shape.small) {
        const dot = el('circle', { cx: shape.c[0], cy: shape.c[1], r: 3.2 });
        dot.setAttribute('class', 'aimap__dot');
        g.appendChild(dot);
      }
      const t = document.createElementNS(SVG, 'title');
      t.textContent = c.name;
      g.appendChild(t);
      g.addEventListener('click', () => select(c.iso));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(c.iso); } });
      // hovering previews any country, pinned or not; the heading follows the panel (owner, 15 Dec 2026)
      g.addEventListener('mouseenter', () => { show(c); if (!typing) heading(c); });
      (shape.small ? dots : svg).appendChild(g);
      tiles[c.iso] = g;
      const o = document.createElement('option');
      o.value = c.name;
      names.appendChild(o);
    });
    svg.appendChild(dots); // small states on top, so they stay clickable
    board.appendChild(svg);
    // leaving the map returns to the pinned country, or to the world
    board.addEventListener('mouseleave', () => { show(pinned()); if (!typing) heading(pinned()); });
    // the key: one row per stage, law at the top, each a bar as long as its count
    key.innerHTML = [4, 3, 2, 1, 0].map((s) => `<li><button type="button" data-s="${s}" aria-pressed="false">
      <span class="aimap__label"><i class="glyph" data-s="${s}"></i>${LABEL[s]}</span>
      <span class="aimap__bar"><i class="glyph" data-s="${s}"></i></span><b>0</b></button></li>`).join('');
    paint();
    const fromLink = () => {
      const iso = location.hash.slice(1).toUpperCase();
      if (iso in tiles) { if (iso !== selected) select(iso, true); } else if (selected) clear(); else show(null);
    };
    fromLink();
    addEventListener('hashchange', fromLink);
  });

  // a country's level at month i: its highest step reached by then; at "now" the researched status stands
  function levelAt(c, i) {
    if (i >= toIndex(data.updated)) return ORDER.indexOf(c.status);
    let s = 0;
    for (const [at, lv] of c.idx) if (at <= i && lv > s) s = lv;
    return s;
  }

  function paint() {
    const i = +range.value;
    const counts = [0, 0, 0, 0, 0];
    data.countries.forEach((c) => {
      const s = levelAt(c, i);
      counts[s]++;
      tiles[c.iso].dataset.s = s;
      tiles[c.iso].classList.toggle('is-match', focus === null || focus === s);
    });
    board.classList.toggle('is-filtered', focus !== null);
    when.textContent = i >= +range.max ? 'Today' : toLabel(i);
    range.style.setProperty('--p', (i / range.max) * 100 + '%');
    world = counts;
    mark();
    const binding = counts[3] + counts[4];
    const any = binding + counts[1] + counts[2];
    const today = i >= +range.max;
    now.innerHTML = (today ? 'Today, ' : 'By ' + longDate(`${START.y + Math.floor(i / 12)}-${(i % 12) + 1}`) + ', ')
      + `<b>${any}</b> of ${data.countries.length} countries ${today ? 'have' : 'had'} acted on AI, and <b>${binding}</b> ${today ? 'have' : 'had'} passed a law.`;
  }

  const pinned = () => data.countries.find((x) => x.iso === selected) || null;
  // the search box is the panel's heading: a country's name, or "All N countries" for the world
  function heading(c) {
    find.value = c ? c.name : '';
    find.placeholder = `All ${data ? data.countries.length : 196} countries`;
    clearBtn.hidden = !selected;
    lens.hidden = Boolean(selected);
  }

  // choosing the selected country again lets it go
  function select(iso, quiet) {
    typing = false;
    const c = data.countries.find((x) => x.iso === iso);
    if (!c) return;
    if (iso === selected) return clear();
    if (selected) tiles[selected].setAttribute('aria-pressed', 'false');
    selected = iso;
    tiles[iso].setAttribute('aria-pressed', 'true');
    find.value = c.name;
    clearBtn.hidden = false;
    lens.hidden = true;
    show(c);
    if (!quiet) history.replaceState(null, '', '#' + iso.toLowerCase());
  }

  function clear() {
    typing = false;
    if (selected) tiles[selected].setAttribute('aria-pressed', 'false');
    selected = null;
    find.value = '';
    clearBtn.hidden = true;
    lens.hidden = false;
    show(null);
    history.replaceState(null, '', location.pathname + location.search);
  }

  // the panel: the pinned country, or the one under the pointer
  function show(c) {
    current = c;
    if (!c) { // nothing chosen: the world
      card.innerHTML = '';
      if (data) mark();
      return;
    }
    if (data) mark();
    // every instrument and every setback (a draft withdrawn, a bill rejected), newest first, all closed
    const items = c.steps.map((x) => ['step', ...x]).concat((c.setbacks || []).map((x) => ['setback', ...x]))
      .sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0));
    const docs = items.map(([type, d, st, name, src, sum]) => {
      const lv = ORDER.indexOf(st);
      const label = type === 'step' ? LABEL[lv] : SETBACK[st];
      const mark = type === 'step' ? `<i class="glyph" data-s="${lv}"></i>` : '<i class="glyph glyph--off"></i>';
      return `<details class="aimap__doc${type === 'step' ? '' : ' aimap__doc--off'}">
        <summary>${mark}<span><strong>${esc(name || label)}</strong>
          <span class="aimap__meta">${label}${d ? ', ' + longDate(d) : ''}</span></span></summary>
        <div class="aimap__doc-body">
          ${sum ? `<p>${esc(sum)}</p>` : ''}
          ${src ? `<a class="aimap__source" href="${esc(src)}" target="_blank" rel="noopener">Official source</a>` : ''}
        </div>
      </details>`;
    }).join('');
    // at most three at first; the rest behind "Read more"
    const more = items.length - 3;
    card.innerHTML = (docs || '<p class="aimap__empty">No national AI strategy, bill or law found.</p>')
      + (more > 0 ? `<button class="aimap__more" type="button">Read ${more} more</button>` : '');
    card.querySelectorAll('.aimap__doc').forEach((d, i) => { if (i > 2) d.hidden = true; });
    const btn = card.querySelector('.aimap__more');
    if (btn) btn.addEventListener('click', () => { card.querySelectorAll('.aimap__doc').forEach((d) => { d.hidden = false; }); btn.remove(); });
  }

  function esc(s) { return s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

  range.addEventListener('input', () => { stop(); paint(); });

  const ICON_PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9.5-5.5z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5h3v11H3zM8 1.5h3v11H8z"/></svg>';
  function stop() { clearInterval(timer); timer = null; play.innerHTML = ICON_PLAY; play.setAttribute('aria-label', 'Play the timeline'); }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (+range.value >= +range.max) range.value = 0;
    play.innerHTML = ICON_PAUSE;
    play.setAttribute('aria-label', 'Pause');
    const step = matchMedia('(prefers-reduced-motion: reduce)').matches ? 12 : 1;
    timer = setInterval(() => {
      range.value = Math.min(+range.max, +range.value + step);
      paint();
      if (+range.value >= +range.max) stop();
    }, 70);
  });
  stop();

  key.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    focus = focus === +b.dataset.s ? null : +b.dataset.s;
    key.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(focus === +x.dataset.s)));
    paint();
  });

  // light the row of the country in the panel, at the month on the timeline
  // the rows count countries per stage for the world, or a chosen country's own instruments per stage,
  // up to the month on the timeline
  function mark() {
    const i = +range.value;
    const s = current ? levelAt(current, i) : -1;
    let counts = world;
    if (current) {
      counts = [0, 0, 0, 0, 0];
      const today = i >= +range.max;
      current.steps.forEach(([d, st]) => { if (today || (d && toIndex(d) <= i)) counts[ORDER.indexOf(st)]++; });
    }
    const most = current ? Math.max(3, ...counts) : Math.max(...counts);
    key.setAttribute('aria-label', current ? `${current.name}: instruments at each stage` : 'Countries at each stage');
    key.querySelectorAll('button').forEach((b) => {
      const lv = +b.dataset.s;
      const n = counts[lv];
      b.closest('li').hidden = Boolean(current) && lv === 0; // a country has no "no rules" instrument to count
      b.classList.toggle('is-current', lv === s);
      b.classList.toggle('is-zero', n === 0);
      b.querySelector('b').textContent = n;
      b.querySelector('.aimap__bar .glyph').style.width = n ? Math.max(2, (n / most) * 100) + '%' : '0';
    });
  }

  find.addEventListener('change', () => {
    const q = find.value.trim().toLowerCase();
    if (!q) return; // leaving an empty box is not a search: '' prefixes every name
    const c = data.countries.find((x) => x.name.toLowerCase() === q) || data.countries.find((x) => x.name.toLowerCase().startsWith(q));
    if (c && c.iso !== selected) select(c.iso);
    else if (c) find.value = c.name;
  });
  // the empty box reads as the heading for the world; focused, it asks for a country
  const ALL = () => `All ${data ? data.countries.length : 196} countries`;
  find.addEventListener('focus', () => { find.placeholder = 'Find a country'; find.select(); });
  find.addEventListener('blur', () => { typing = false; });
  find.addEventListener('blur', () => { find.placeholder = ALL(); if (!find.value && selected) find.value = pinned().name; });
  find.addEventListener('input', () => { typing = true; if (!find.value && selected) clear(); });
  find.addEventListener('keydown', (e) => { if (e.key === 'Escape') clear(); });
  clearBtn.addEventListener('click', () => { clear(); find.focus(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && selected && document.activeElement !== find) clear(); });
})();
