const filters = document.querySelector('.filters');
const cards = [...document.querySelectorAll('.card')];
const rows = [...document.querySelectorAll('[data-row]')];
const results = [...document.querySelectorAll('.result')];

function filterKits(kind) {
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === kind));
  }
  for (const card of cards) {
    card.hidden = kind !== 'all' && card.dataset.kind !== kind;
  }
}

function selectWorkflow(id) {
  const match = rows.find(row => row.dataset.row === id) || rows[0];
  match.querySelector('input').checked = true;
  for (const result of results) result.hidden = result.id !== match.dataset.row;
}

for (const button of filters.querySelectorAll('button')) {
  button.addEventListener('click', () => filterKits(button.dataset.filter));
}
for (const row of rows) {
  const radio = row.querySelector('input');
  row.addEventListener('click', event => {
    if (event.target.closest('label')) return;
    radio.focus({preventScroll: true});
    selectWorkflow(radio.value);
  });
  radio.addEventListener('change', () => selectWorkflow(radio.value));
}

for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.querySelector('span');
  const original = label.textContent;
  let timer;
  label.setAttribute('aria-live', 'polite');
  button.addEventListener('click', async () => {
    const source = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent);
      label.textContent = 'Copied';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(source);
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = 'Select and copy the text';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = original; }, 2500);
  });
}

function syncWorkflow() {
  const linked = rows.find(row => '#' + row.dataset.row === location.hash);
  const selected = rows.find(row => row.querySelector('input').checked);
  selectWorkflow((linked || selected)?.dataset.row);
}
syncWorkflow();
window.addEventListener('hashchange', syncWorkflow);
window.addEventListener('pageshow', syncWorkflow);
filters.hidden = false;
document.documentElement.classList.add('js');
