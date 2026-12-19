// Static ink for the intermediate sheets. No live lesson or input is mounted here.
const folios = (() => {
  const cube = `
    <path d="M25 38 99 10 170 41 96 72Z" fill="#b9daa8"/>
    <path d="M25 38 96 72 96 148 25 114Z" fill="#e0efcf"/>
    <path d="M96 72 170 41 170 117 96 148Z" fill="#98c9aa"/>
    <path d="M25 114 99 85 170 117 M99 85V10" stroke-dasharray="5 5"/>`;
  const axes = `<path d="M12 122H190l-9 -6m9 6 -9 6 M45 146V10l-6 9m6 -9 6 9
    M81 118v8m36 -8v8m36 -8v8 M41 86h8m-8 -36h8"/>`;
  const drawings = {
    2: `<path d="M18 30H123V103H18Z" fill="#b9deaa"/>
        <path d="M18 91H30V103 M18 110V124 M18 117H123 M123 110V124"/>
        <circle cx="141" cy="94" r="46" fill="#f5d688cc"/><path d="M141 94l31 -34"/>`,
    3: cube,
    4: `<path d="M8 57H54V11H100V57H192V103H100V149H54V103H8Z" fill="#deefc8"/>
        <path d="M54 57H100V103H54Z" fill="#92c3a1"/><path d="M146 57V103" stroke-dasharray="4 3"/>`,
    5: cube + `<path d="M4 70 105 32 196 72 96 114Z" fill="#fdd785aa" stroke="#aa602f"/>
        <path d="M25 71 99 43 170 74 96 105Z" fill="#ffc56599" stroke="#aa602f"/>`,
    6: `<path d="M9 26H75V58H9Z M9 72H108V104H9Z" fill="#e8c373"/>
        <path d="M42 26V58 M42 72V104 M75 72V104 M119 81H146 M132 68V94"/>
        <path d="M155 62H187V94H155Z" fill="#a1cced"/><path d="M9 124Q85 130 188 119"/>`,
    7: `<path d="M100 28V130 M20 35H180 M48 35L14 99H82Z M152 35L118 99H186Z"/>
        <path d="M14 99Q48 140 82 99Z M118 99Q152 140 186 99Z M72 143L100 117 128 143Z" fill="#ecc870"/>
        <circle cx="100" cy="35" r="7" fill="#fff2bc"/>`,
    8: axes + `<path d="M17 134 177 14" stroke="#a25528" stroke-width="4"/>
        <path d="M117 122V59H45" stroke-dasharray="5 4"/><circle cx="117" cy="59" r="5" fill="#eebb61"/>`,
    9: axes + `<path d="M17 134 177 14" stroke="#a25528" stroke-width="4"/>
        <path d="M17 18 177 130" stroke="#477f9d" stroke-width="4"/><circle cx="97" cy="74" r="6" fill="#f7cd6d"/>`,
    10: `<path d="M15 61 187 137H15Z" fill="#c4dff3"/><circle cx="63" cy="58" r="19" fill="#fbd689"/>
         <path d="M91 60l62 28 -6 -11m6 11 -13 3"/>`,
    11: `<path d="M10 116H190 M113 84H187l-8 -6m8 6 -8 6 M74 102H17l8 -6m-8 6 8 6"/>
         <path d="M74 64H124V115H74Z" fill="#a6cfed"/>`,
    12: `<path d="M48 14H152 M100 14 160 117 M100 14V134 M40 117Q100 150 160 117" stroke-dasharray="5 3"/>
         <path d="M100 14 160 117"/><circle cx="160" cy="117" r="16" fill="#efcb75"/>`
  };

  function draw(node, n, group, left, single, title) {
    const slot = (tag, text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      node.append(el);
      return el;
    };
    node.classList.add('folio', 'folio-' + group.id);
    if (!n) {
      // The unnumbered subject divider sits between Contents and the first topic.
      slot('strong', group.title);
      const art = left || single ? '.sketch' : '#model [data-subject="' + group.id + '"]';
      const icon = document.querySelector(art).cloneNode(true);
      icon.removeAttribute('class');
      icon.style.display = 'block';
      node.append(icon);
      slot('div', group.topics.join('  ·  '));
      return;
    }
    const [caption, formula] = en.notes[n];
    slot('small', group.title + '   /   ' + String(n).padStart(2, '0'));
    slot('strong', left || single ? title : caption);
    const drawing = slot('div', '');
    drawing.className = 'diagram';
    drawing.innerHTML = '<svg viewBox="0 0 200 160">' + drawings[n] + '</svg>';
    slot('em', formula);
    slot('small', n === 3 ? en.cube : en.pending);
    if (!left && !single) node.classList.add('folio-math');
  }
  return { draw };
})();
