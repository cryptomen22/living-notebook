document.title = en.title;
const notice = document.querySelector('dialog');
const choice = document.querySelector('#choice');

for (const element of document.querySelectorAll('[data-label]')) {
  const key = element.dataset.label;
  const label = element.querySelector('span') || element;
  label.textContent = en[key];
  if (element.disabled) {
    element.title = en.empty;
    element.setAttribute('aria-label', en[key] + '. ' + en.empty);
  } else if (key !== 'next' && key !== 'lesson' && element.matches('button') && !notice.contains(element)) {
    element.setAttribute('aria-haspopup', 'dialog');
    element.addEventListener('click', () => {
      choice.textContent = en[key];
      notice.showModal();
    });
  }
}
