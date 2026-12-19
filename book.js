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
    const goingForward = page > current;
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

    const paper = find('.paper');
    paper.getAnimations().forEach(effect => effect.cancel());
    if (page && !reduce.matches) {
      paper.animate([
        { transform: 'perspective(1300px) rotateY(' + (goingForward ? 8 : -8) + 'deg)', opacity: .72 },
        { transform: 'none', opacity: 1 }
      ], { duration: 190, easing: 'ease-out' });
    }
  }

  open.addEventListener('click', () => show(1));
  contents.addEventListener('click', () => show(1));
  previous.addEventListener('click', () => show(current - 1));
  forward.addEventListener('click', () => show(current + 1));
})();
