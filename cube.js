// The two halves of spread 03 share one edge and one orientation.
const cube = (() => {
  const find = selector => document.querySelector(selector);
  const view = find('.cube-view');
  const calc = find('.cube-calc');
  const field = find('#edge');
  const error = find('#edge-error');
  const slider = find('.edge-range');
  const reading = find('.edge-reading');
  const scene = find('.cube-scene');
  const drawing = find('.cube-drawing');
  const caption = find('.cube-caption span');
  const fallback = find('.cube-fallback');
  const state = { edge: 2, axes: null };
  let drag = null;
  let interactive = false;
  slider.setAttribute('aria-label', en.edge);

  // Store decimal places separately so values like 0.1 are exact in the results.
  function decimal(integer, places) {
    if (!places) return String(integer);
    const digits = String(integer).padStart(places + 1, '0');
    return (digits.slice(0, -places) + '.' + digits.slice(-places)).replace(/0+$/, '').replace(/\.$/, '');
  }

  function result(selector, expression, value) {
    const row = find(selector);
    row.querySelector('span').textContent = expression;
    row.querySelector('output').textContent = value;
  }

  function update(raw, fromSlider = false) {
    const text = raw.trim().replace(',', '.');
    const valid = /^\+?(?:\d+\.?\d*|\.\d+)$/.test(text) && Number(text) > 0;
    const digits = text.replace(/[+.]/g, '');
    const message = !valid ? en.invalidEdge : digits.length > 48 ? en.tooLong : '';
    state.edge = message ? null : Number(text);
    error.textContent = message;
    field.setAttribute('aria-invalid', String(!!message));
    slider.classList.toggle('unset', !!message);
    reading.textContent = message;
    view.classList.toggle('unset', !!message);
    if (message) {
      result('.area .equation', '', '—');
      result('.volume .equation', '', '—');
      slider.setAttribute('aria-valuetext', message);
      return;
    }

    const n = BigInt(digits);
    const places = text.split('.')[1]?.length || 0;
    const a = decimal(n, places);
    result('.area .equation', '6 × ' + a + '² =', decimal(6n * n * n, 2 * places) + ' cm²');
    result('.volume .equation', a + '³ =', decimal(n * n * n, 3 * places) + ' cm³');
    slider.setAttribute('aria-valuetext', a + ' cm');
    reading.textContent = 'a = ' + a + ' cm';
    // Expand for values outside the quick range, but never move its endpoints mid-drag.
    if (!fromSlider) {
      slider.min = Math.min(.1, state.edge);
      slider.max = Math.max(10, state.edge);
    }
    slider.value = state.edge;
    const progress = (state.edge - slider.min) / (slider.max - slider.min);
    slider.style.setProperty("--progress", 100 * progress + "%");
    render();
  }

  field.addEventListener('input', () => update(field.value));
  slider.addEventListener('input', () => {
    // Snap drags to tenths of a centimetre. Typing keeps full decimal precision.
    const value = Number(slider.value);
    field.value = value < .1 || value >= 1e15
      ? value.toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: 15 })
      : String(Math.round(value * 10) / 10);
    update(field.value, true);
  });

  // Rotate an orthonormal basis around the screen axes, then project onto x,y.
  function rotate(yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    state.axes = state.axes.map(([x, y, z]) => {
      const depth = z * cy - x * sy;
      return [x * cy + z * sy, y * cp + depth * sp, depth * cp - y * sp];
    });
  }

  function svgElement(name, attrs = {}) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    return element;
  }

  const model = find('.projection');
  const sign = (vertex, axis) => vertex & (1 << axis) ? 1 : -1;

  function project() {
    // Bounded visual zoom keeps all eight corners and the dimension in frame.
    const half = 28 + 72 * state.edge / (state.edge + 1);
    const vertices = Array.from({ length: 8 }, (_, vertex) => {
      const coord = dim => state.axes.reduce((sum, basis, i) =>
        sum + half * sign(vertex, i) * basis[dim], 0);
      return [coord(0), coord(1)];
    });
    const ink = document.createDocumentFragment();
    const outlines = [];
    const hidden = [];
    let dimension;
    for (let axis = 0; axis < 3; axis++) {
      const [x, y, z] = state.axes[axis];
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      const origin = z > 0 ? 1 << axis : 0;
      const corners = [origin, origin | (1 << u), origin | (1 << u) | (1 << v), origin | (1 << v)];
      const light = Math.sign(z) * (-.56 * x - .83 * y);
      const tint = `hsl(${133 - 32 * light}, ${39 + 17 * light}%, ${69 + 21 * light}%)`;
      ink.append(svgElement('polygon', {
        points: corners.map(i => vertices[i].join(',')).join(' '),
        fill: tint, 'fill-opacity': .88, stroke: 'none'
      }));

      // Each edge belongs to two faces. Only edges behind both are dashed.
      for (let i = 0; i < 8; i++) {
        if (sign(i, axis) === 1) continue;
        const p = vertices[i], q = vertices[i | (1 << axis)];
        const frontU = sign(i, u) * state.axes[u][2] > 0;
        const frontV = sign(i, v) * state.axes[v][2] > 0;
        const path = 'M' + p + 'L' + q;
        if (frontU || frontV) outlines.push(path);
        else hidden.push(path);
        if (frontU === frontV) continue;

        // Place a on a long silhouette edge, biased towards the lower left.
        const dx = q[0] - p[0], dy = q[1] - p[1];
        const length = Math.hypot(dx, dy);
        if (length < half) continue;
        const side = Math.sign(dx * p[1] - dy * p[0]);
        const nx = -side * dy / length, ny = side * dx / length;
        const score = length / half + ny - .66 * nx;
        if (!dimension || score > dimension.score) dimension = { p, q, nx, ny, score };
      }
    }
    ink.append(svgElement('path', { d: hidden.join(''), 'stroke-dasharray': '6 7', opacity: .48, 'stroke-width': 2 }));
    ink.append(svgElement('path', { d: outlines.join('') }));
    if (dimension) {
      const { p, q, nx, ny } = dimension;
      const shift = ([x,y], d) => [x + nx * d, y + ny * d];
      const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const [x, y] = shift(mid, 39);
      const ticks = [p,q].map(point => 'M' + shift(point, 8) + 'L' + shift(point, 24));
      ink.append(svgElement('path', {
        d: 'M' + shift(p, 16) + 'L' + shift(q, 16) + ticks.join(''), 'stroke-width': 1.8
      }));
      const label = svgElement('text', { x, y });
      label.textContent = 'a';
      ink.append(label);
    }
    model.replaceChildren(ink);
  }

  function render() {
    if (!state.edge) return;
    if (interactive) {
      try {
        project();
        return;
      } catch {
        interactive = false;
      }
    }
    model.style.display = 'none';
    fallback.style.display = '';
    fallback.style.transform = 'scale(' + (.55 + .75 * state.edge / (state.edge + 2)) + ')';
    scene.classList.remove('can-rotate');
    scene.removeAttribute('tabindex');
    drawing.setAttribute('aria-label', en.diagram);
    caption.textContent = en.diagram;
  }

  scene.addEventListener('pointerdown', event => {
    if (!interactive || !event.isPrimary || event.button !== 0 || !state.edge) return;
    scene.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  scene.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const speed = Math.PI / scene.clientWidth;
    rotate((event.clientX - drag.x) * speed, (event.clientY - drag.y) * speed);
    drag.x = event.clientX;
    drag.y = event.clientY;
    render();
  });
  scene.addEventListener('lostpointercapture', () => { drag = null; });
  scene.addEventListener('keydown', event => {
    const turn = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[event.key];
    if (!turn || !interactive || !state.edge) return;
    event.preventDefault();
    rotate(...turn);
    render();
  });

  function reset() {
    state.axes = [[1,0,0],[0,1,0],[0,0,1]];
    rotate(-.64, .49);
    field.value = '2';
    update(field.value);
  }

  function setActive(active, example) {
    find('#lesson').classList.toggle('cube-open', active);
    view.hidden = calc.hidden = !active;
    find('.status').hidden = active;
    if (!active) return;
    if (state.axes) {
      if (example) reset();
      return;
    }
    interactive = !!(window.PointerEvent && scene.setPointerCapture && model.replaceChildren);
    if (interactive) {
      fallback.style.display = 'none';
      scene.classList.add('can-rotate');
      scene.tabIndex = 0;
      drawing.setAttribute('aria-label', en.cubeLabel);
      caption.textContent = en.rotate;
    }
    reset();
  }

  function placeSlider(onModel) {
    const parent = find(onModel ? '.mobile-edge' : '.edge-tools');
    if (slider.parentNode !== parent) parent.append(slider);
  }
  find('.reset-cube').addEventListener('click', reset);
  return { setActive, reset, placeSlider };
})();
