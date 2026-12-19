(() => {
  const find = selector => document.querySelector(selector);
  const front = find('#front');
  const open = find('.next');
  const book = find('#book');
  const index = find('#index');
  const indexTitle = find('#index-title');
  const lesson = find('#lesson');
  const lessonTitle = find('#lesson-title');
  const contents = find('#contents');
  const previous = find('#previous');
  const forward = find('#forward');
  const tabs = [...document.querySelectorAll('#tabs button')];
  const narrow = matchMedia('(max-width: 559px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pages = [en.title, en.contents];
  const number = n => String(n).padStart(2, '0');
  let current = 0;
  let selected = 0;

  find('#index-title em').textContent = en.contents;
  contents.textContent = en.contents;
  find('#forward span').textContent = en.next;
  find('#model > h3').textContent = en.model;
  find('#calculator > h3').textContent = en.calculator;
  find('.status').textContent = en.pending;

  for (const group of en.groups) {
    const list = find('#' + group.id);
    const heading = document.createElement('h3');
    heading.textContent = group.title;
    list.append(heading);
    for (const title of group.topics) {
      const page = pages.length;
      pages.push({ title, subject: group.id });
      const link = document.createElement('button');
      link.dataset.page = page;
      const name = document.createElement('span');
      name.textContent = title;
      const folio = document.createElement('b');
      folio.textContent = number(page);
      link.append(name, folio);
      link.addEventListener('click', () => show(page));
      list.append(link);
    }
  }

  // Keep both panels mounted when switching tabs or rotating the device.
  function selectTab(active) {
    selected = active;
    if (current === 3) cube.placeSlider(narrow.matches && selected === 0);
    tabs.forEach((tab, i) => {
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      const chosen = i === active;
      tab.setAttribute('aria-selected', chosen);
      tab.tabIndex = chosen ? 0 : -1;
      panel.hidden = narrow.matches && !chosen;
      if (narrow.matches) {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
      } else {
        panel.removeAttribute('role');
        panel.removeAttribute('aria-labelledby');
      }
    });
  }

  tabs.forEach((tab, i) => {
    tab.textContent = en[tab.id];
    tab.addEventListener('click', () => selectTab(i));
    tab.addEventListener('keydown', event => {
      const target = { ArrowLeft: 1-i, ArrowRight: 1-i, Home: 0, End: 1 }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      selectTab(target);
      tabs[target].focus();
    });
  });
  narrow.addEventListener('change', () => selectTab(selected));

  function show(page) {
    if (page < 0 || page >= pages.length || page === current) return;
    const from = current;
    finishTurn();
    const before = reduce.matches ? null : snapshot(from ? book : front);
    current = page;
    cube.setActive(page === 3, from === 0);
    front.hidden = page !== 0;
    book.hidden = page === 0;
    index.hidden = page !== 1;
    lesson.hidden = page < 2;
    const title = page > 1 ? pages[page].title : pages[page];
    document.title = page ? title + ' · ' + en.title : en.title;

    if (page > 1) {
      lessonTitle.textContent = number(page) + ' · ' + title;
      for (const sketch of lesson.querySelectorAll('[data-subject]')) {
        sketch.style.display = sketch.dataset.subject === pages[page].subject ? '' : 'none';
      }
      selectTab(0);
    }
    find('#previous span').textContent = page === 1 ? en.cover : en.previous;
    forward.disabled = page === pages.length - 1;
    window.scrollTo(0, 0);
    const focus = [open, indexTitle][page] || lessonTitle;
    focus.focus({ preventScroll: true });

    if (before) turn(before, snapshot(page ? book : front), from, page);
  }

  let layer;
  function finishTurn() {
    layer?.remove();
    layer = null;
    document.body.classList.remove('turning');
  }
  window.addEventListener('resize', finishTurn);
  reduce.addEventListener('change', finishTurn);

  function snapshot(view) {
    const copy = view.cloneNode(true);
    // Keep live IDs unique, including during rapid consecutive turns.
    for (const element of [copy, ...copy.querySelectorAll('[id]')]) {
      element.dataset.copy = element.id;
      element.removeAttribute('id');
    }
    for (const button of copy.querySelectorAll("button")) {
      button.removeAttribute("data-page");
      button.removeAttribute("data-label");
      button.tabIndex = -1;
    }
    copy.classList.add('turn-copy');
    return { copy, rect: view.getBoundingClientRect() };
  }

  function part(parent, name) {
    const node = document.createElement('div');
    node.className = name;
    parent.append(node);
    return node;
  }

  // Each entry is one spread. Its right side is the front of the next leaf,
  // its left side is the back of the preceding leaf. Never invent a page number.
  function route(low, high, first, last) {
    const spreads = [low];
    const steps = Math.min(6, last - first);
    if (first === 1 && steps > 1 && steps < 6) {
      spreads.push({ group: en.groups.find(g => g.id === pages[first + 1].subject) });
    }
    for (let i = 1; i < steps; i++) {
      const n = first + Math.round((last - first) * i / steps);
      spreads.push({ n, group: en.groups.find(g => g.id === pages[n].subject) });
    }
    spreads.push(high);
    return spreads;
  }

  function turn(before, after, from, to) {
    const reverse = from > to;
    const [low, high] = reverse ? [after, before] : [before, after];
    const cover = Math.min(from, to) === 0;
    const spreads = cover ? [low, high] : route(low, high, Math.min(from, to), Math.max(from, to));
    const single = narrow.matches;
    const { width, height, x, y } = high.rect;
    const leafWidth = single ? width : width / 2;
    const hinge = width - leafWidth;
    const count = spreads.length - 1;
    const duration = cover ? 880 : count === 1 ? 540 : 590;
    const stagger = 124;
    const total = duration + (count - 1) * stagger;
    const direction = reverse ? 'reverse' : 'normal';
    const ease = 'cubic-bezier(.37,0,.63,1)';

    layer = part(document.body, 'turn-layer');
    layer.inert = true;
    layer.setAttribute('aria-hidden', 'true');
    const stage = part(layer, 'turn-stage');
    Object.assign(stage.style, { width: width + 'px', height: height + 'px' });

    // Map the closed cover exactly onto the right half, then centre the spine.
    const start = low.rect;
    const sx = start.width / (cover ? leafWidth : width);
    const sy = start.height / height;
    const travel = stage.animate([
      { transform: `translate(${start.x - (cover ? hinge * sx : 0)}px,${start.y}px) scale(${sx},${sy})` },
      { transform: `translate(${x}px,${y}px) scale(1,1)` }
    ], { duration: total, direction, easing: ease, fill: 'both' });

    // Keep the green rims stationary even while the first and last sheets move.
    const edge = getComputedStyle(book);
    const inset = cover ? 0 : parseFloat(edge.paddingLeft);
    const top = cover ? 0 : parseFloat(edge.paddingTop);
    const bottom = cover ? 0 : parseFloat(edge.paddingBottom);

    function face(parent, view, left) {
      const node = part(parent, 'turn-face' + (left ? ' turn-left' : ''));
      const moving = parent !== stage;
      const trim = moving ? inset : 0;
      const startX = left || single ? trim : 0;
      node.style.width = (leafWidth - trim - (single ? trim : 0)) + 'px';
      node.style.left = ((left ? 0 : hinge) + startX) + 'px';
      if (moving) {
        node.style.top = top + 'px';
        node.style.bottom = bottom + 'px';
      }
      if (view.copy) {
        const copy = view.copy.cloneNode(true);
        const full = single || (cover && view === low);
        const offset = left || full ? -startX : -hinge;
        Object.assign(copy.style, {
          margin: '0', width: view.rect.width + 'px', height: view.rect.height + 'px',
          transform: `translate(${offset}px,${moving ? -top : 0}px) scale(${(full ? leafWidth : width) / view.rect.width},${height / view.rect.height})`
        });
        node.append(copy);
      } else {
        folios.draw(node, view.n, view.group, left, single, pages[view.n]?.title);
      }
      return node;
    }

    // Stationary halves under the lifted stack.
    if (!single && !cover) face(stage, low, true);
    face(stage, high, false);
    const depth = Math.max(2800, leafWidth * 11);
    function rotate(node, back, timing) {
      const pose = (angle, lift) => {
        const yaw = (back ? 180 : 0) - angle;
        const bend = cover ? 0 : (back ? 1 : -1) * lift;
        return `perspective(${depth}px) rotateY(${yaw}deg) skewY(${bend}deg)`;
      };
      const end = single ? 92 : 180;
      node.animate([
        { transform: pose(0, 0) },
        { transform: pose(end / 2, 1.15) },
        { transform: pose(end, 0) }
      ], { ...timing, easing: ease });
      part(node, 'turn-shade').animate([
        { opacity: 0 }, { opacity: .92, offset: single ? .85 : .5 }, { opacity: 0 }
      ], timing);
    }

    for (let i = 0; i < count; i++) {
      const sheet = part(stage, 'turn-sheet');
      const timing = {
        duration, fill: 'both', direction,
        delay: (reverse ? count - i - 1 : i) * stagger
      };
      // Opposite stacking orders on the two sides of the hinge. Backface
      // culling swaps sides at 90 degrees, without timed z-index jumps.
      const right = face(sheet, spreads[i], false);
      right.style.zIndex = count - i;
      rotate(right, false, timing);
      if (!single) {
        const left = face(sheet, spreads[i + 1], true);
        left.style.zIndex = i + 1;
        rotate(left, true, timing);
      }
    }
    document.body.classList.add('turning');
    const active = layer;
    travel.onfinish = () => { if (active === layer) finishTurn(); };
  }

  find('[data-label="lesson"]').addEventListener('click', () => show(3));
  open.addEventListener('click', () => show(1));
  contents.addEventListener('click', () => show(1));
  previous.addEventListener('click', () => show(current - 1));
  forward.addEventListener('click', () => show(current + 1));
})();
