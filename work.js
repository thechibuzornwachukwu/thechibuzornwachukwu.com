/* Portfolio browser: filter bar + project list + detail pane.
   Desktop (>= 900px): the selected project shows in the right-hand pane.
   Mobile: the detail opens directly under the tapped title, accordion style.
   Without this script every project is simply listed in full, one after another. */
(function () {
  var root = document.querySelector('.work');
  if (!root) return;

  var filters = root.querySelectorAll('.work__filter');
  var items = Array.prototype.slice.call(root.querySelectorAll('.work__item'));
  var groups = root.querySelectorAll('.work__group');
  var empty = root.querySelector('.work__empty');
  var detail = root.querySelector('.work__detail');
  var layout = root.querySelector('.work__layout');
  var desktop = window.matchMedia('(min-width: 900px)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var activeId = null;
  var activeFilter = 'all';

  function project(id) {
    var el = id && document.getElementById(id);
    return el && el.classList.contains('work-project') ? el : null;
  }
  function itemFor(id) {
    for (var i = 0; i < items.length; i++) {
      if (items[i].getAttribute('href') === '#' + id) return items[i];
    }
    return null;
  }
  function visibleItems() {
    return items.filter(function (a) { return !a.parentNode.hidden; });
  }
  function idOf(a) { return a.getAttribute('href').slice(1); }

  function navOffset() {
    var nav = document.querySelector('.site-nav');
    return (nav ? nav.getBoundingClientRect().height : 84) + 16;
  }

  /* Bring the opened project into view only when its top is out of sight */
  function reveal(el) {
    var top = el.getBoundingClientRect().top;
    if (top >= navOffset() && top < window.innerHeight * 0.6) return;
    el.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }

  function place() {
    /* Desktop: detail pane sits in the right column. Mobile: right under the active title. */
    var a = activeId && itemFor(activeId);
    if (!desktop.matches && a) {
      a.parentNode.appendChild(detail);
    } else if (detail.parentNode !== layout) {
      layout.appendChild(detail);
    }
    detail.hidden = !activeId;
  }

  function select(id, opts) {
    opts = opts || {};
    var el = project(id);
    activeId = el ? id : null;
    root.querySelectorAll('.work-project').forEach(function (p) {
      p.classList.toggle('is-active', p === el);
    });
    items.forEach(function (a) {
      var on = idOf(a) === activeId;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      a.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    place();
    if (opts.updateUrl) {
      var url = location.pathname + location.search + (activeId ? '#' + activeId : '');
      history.replaceState(null, '', url);
    }
    if (el && opts.reveal) reveal(desktop.matches ? layout : itemFor(activeId));
  }

  function applyFilter(f) {
    activeFilter = f;
    filters.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-filter') === f ? 'true' : 'false');
    });
    items.forEach(function (a) {
      var tags = (a.getAttribute('data-tags') || '').split(' ');
      a.parentNode.hidden = !(f === 'all' || tags.indexOf(f) !== -1);
    });
    /* Hide a group label when none of its projects match */
    groups.forEach(function (g) {
      var list = g.nextElementSibling;
      var any = list && Array.prototype.some.call(list.children, function (li) { return !li.hidden; });
      g.hidden = !any;
      if (list) list.hidden = !any;
    });
    var vis = visibleItems();
    empty.hidden = vis.length > 0;
    /* If the open project is filtered out, desktop moves to the first match; mobile just closes it */
    var a = activeId && itemFor(activeId);
    if (!a || a.parentNode.hidden) {
      select(desktop.matches && vis.length ? idOf(vis[0]) : null, { updateUrl: true });
    }
  }

  filters.forEach(function (b) {
    b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter')); });
  });

  items.forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var id = idOf(a);
      /* Mobile: tapping the open title closes it */
      if (!desktop.matches && id === activeId) { select(null, { updateUrl: true }); return; }
      select(id, { updateUrl: true, reveal: true });
    });
    /* Arrow keys move through the visible titles */
    a.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var vis = visibleItems();
      var i = vis.indexOf(a) + (e.key === 'ArrowDown' ? 1 : -1);
      if (i < 0 || i >= vis.length) return;
      e.preventDefault();
      vis[i].focus();
      if (desktop.matches) select(idOf(vis[i]), { updateUrl: true });
    });
  });

  function fromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (project(id)) {
      if (itemFor(id).parentNode.hidden) applyFilter('all');
      select(id, { reveal: true });
    } else {
      select(desktop.matches ? idOf(visibleItems()[0]) : null);
    }
  }

  window.addEventListener('hashchange', fromHash);
  var onBreakpoint = function () {
    if (desktop.matches && !activeId && visibleItems().length) select(idOf(visibleItems()[0]));
    else place();
  };
  if (desktop.addEventListener) desktop.addEventListener('change', onBreakpoint);
  else desktop.addListener(onBreakpoint);

  root.classList.add('is-ready');
  fromHash();
})();
