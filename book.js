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
  find('#model h3').textContent = en.model;
  find('#calculator h3').textContent = en.calculator;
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

  // Build the low-to-high movement once. Reverse the whole timeline for Back.
  function turn(before, after, from, to) {
    const reverse = from > to;
    const [low, high] = reverse ? [after, before] : [before, after];
    const cover = Math.min(from, to) === 0;
    const single = narrow.matches;
    const { width, height, x, y } = high.rect;
    const leafWidth = single ? width : width / 2;
    const hinge = width - leafWidth;
    const distance = Math.abs(to - from);
    const count = distance === 1 ? 1 : Math.min(distance + 1, 6);
    const duration = cover ? 900 : count === 1 ? 530 : 610;
    const stagger = 84;
    const total = duration + (count - 1) * stagger;
    const direction = reverse ? 'reverse' : 'normal';
    const ease = 'cubic-bezier(.35,.04,.24,1)';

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

    function face(parent, view, left, back = false) {
      const node = part(parent, 'turn-face' + (left ? ' turn-left' : '') + (back ? ' turn-back' : ''));
      node.style.width = leafWidth + 'px';
      if (view) {
        const copy = view.copy.cloneNode(true);
        const full = single || (cover && view === low);
        const offset = left || full ? 0 : -hinge;
        Object.assign(copy.style, {
          margin: '0', width: view.rect.width + 'px', height: view.rect.height + 'px',
          transform: `translateX(${offset}px) scale(${(full ? leafWidth : width) / view.rect.width},${height / view.rect.height})`
        });
        node.append(copy);
      } else {
        node.classList.add('turn-blank');
      }
      return node;
    }

    if (!single && !cover) face(stage, low, true);
    const base = face(stage, high, false);
    base.style.left = hinge + 'px';
    const shadow = part(base, 'turn-shade');
    shadow.animate([{ opacity: .95 }, { opacity: 0 }], { duration: total, direction, fill: 'both' });

    for (let i = 0; i < count; i++) {
      const sheet = part(stage, 'turn-sheet');
      sheet.style.left = hinge + 'px';
      const frontFace = face(sheet, i === 0 ? low : null, false);
      const faces = [frontFace];
      if (i > 0) {
        const n = Math.min(from, to) + Math.round(distance * i / (count - 1));
        frontFace.textContent = number(n) + ' · ' + pages[n].title;
      }
      if (!single) faces.push(face(sheet, i === count - 1 ? high : null, true, true));

      const timing = {
        duration, fill: 'both', direction,
        delay: (reverse ? count - i - 1 : i) * stagger
      };
      // Fan the fore-edges out, keeping the bound edge fixed on the spine.
      const depth = Math.max(1700, leafWidth * 6);
      const pose = (angle, bend) =>
        `perspective(${depth}px) rotateY(${-angle}deg) skewY(${bend}deg)`;
      sheet.animate([
        { transform: pose(0, 0) },
        { transform: pose(single ? 46 : 76, cover ? 0 : -2.4), offset: .45 },
        { transform: pose(single ? 105 : 180, 0) }
      ], { ...timing, easing: ease });
      // The first leaf starts on top, the last leaf finishes on top.
      if (!single) sheet.animate([
        { zIndex: count - i }, { zIndex: count - i, offset: .31 },
        { zIndex: i + 1, offset: .311 }, { zIndex: i + 1 }
      ], timing);
      for (const side of faces) {
        part(side, 'turn-shade').animate([
          { opacity: 0 }, { opacity: .88, offset: single ? .58 : .32 }, { opacity: 0 }
        ], timing);
      }
    }
    document.body.classList.add('turning');
    const active = layer;
    travel.onfinish = () => { if (active === layer) finishTurn(); };
  }

  open.addEventListener('click', () => show(1));
  contents.addEventListener('click', () => show(1));
  previous.addEventListener('click', () => show(current - 1));
  forward.addEventListener('click', () => show(current + 1));
})();
