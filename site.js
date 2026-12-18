const form = document.querySelector('form');
const search = form.querySelector('input');
const catalog = document.querySelector('#catalog');
const kits = [...catalog.querySelectorAll('details')];
const clear = document.querySelector('#clear');
const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function filterKits() {
  const words = normalize(search.value).split(' ');
  let matches = 0;
  for (const kit of kits) {
    const index = normalize(kit.querySelector('summary').textContent + ' ' + kit.dataset.keywords);
    kit.hidden = !words.every(word => index.includes(word));
    if (kit.hidden) kit.open = false;
    else matches++;
  }
  document.querySelector('#count').textContent = matches === 1 ? '1 kit' : matches + ' kits';
  document.querySelector('#empty').hidden = matches !== 0;
  clear.hidden = !search.value;
}

form.hidden = false;
form.addEventListener('submit', event => {
  event.preventDefault();
  matchSelection();
  catalog.focus({preventScroll: true});
  catalog.scrollIntoView();
});
clear.addEventListener('click', () => {
  search.value = '';
  matchSelection();
  search.focus();
});

for (const block of document.querySelectorAll('pre, blockquote')) {
  const button = document.createElement('button');
  const label = block.matches('pre') ? 'Copy command' : 'Copy prompt';
  button.textContent = label;
  button.className = 'copy';
  button.type = 'button';
  button.setAttribute('aria-live', 'polite');
  block.after(button);
  let timer;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(block.textContent);
      button.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(block);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      if (copied) selection.removeAllRanges();
      button.textContent = copied ? 'Copied' : 'Text selected. Copy manually.';
    }
    timer = setTimeout(() => button.textContent = label, 3500);
  });
}

const picker = document.querySelector('#picker');
const options = kits.map(kit => {
  const button = document.createElement('button');
  const summary = kit.querySelector('summary');
  button.append(summary.firstElementChild.cloneNode(true),summary.querySelector('strong').textContent);
  button.type = 'button';
  button.setAttribute('aria-controls', kit.id);
  button.addEventListener('click', () => {
    selectKit(kit);
  });
  picker.append(button);
  return button;
});
function selectKit(selected) {
  kits.forEach((kit,i) => {
    kit.open = kit === selected;
    kit.classList.toggle('inactive', kit !== selected);
    options[i].setAttribute('aria-pressed',String(kit === selected));
  });
  updateParts();
}
function updateParts() {
  const active = kits.find(kit => kit.open);
  if (!active) return;
  const google = active.id === 'studio' || active.querySelector('input:last-of-type').checked;
  document.querySelector('#task').textContent = active.querySelector('summary span').textContent;
  document.querySelector('#provider').textContent = google ? 'Google' : 'Email';
  document.querySelector('#application').textContent = active.querySelector('strong').textContent;
  document.querySelector('#mode').textContent = active.id === 'linkedin' ? 'Manual' : 'Agent';
}
catalog.addEventListener('change', updateParts);
catalog.classList.add('ready');
picker.hidden = false;
function matchSelection() {
  filterKits();
  const match = kits.find(kit => !kit.hidden && kit.open) || kits.find(kit => !kit.hidden);
  options.forEach((button,i) => button.hidden = kits[i].hidden);
  selectKit(match);
  document.querySelector('#parts').hidden = !match;
  document.querySelector('#task').hidden = !match;
}
search.addEventListener('input', matchSelection);
window.addEventListener('pageshow',matchSelection);
matchSelection();

const instrument = document.querySelector('#instrument');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
function positionInstrument() {
  instrument.style.transform = 'translateY(' + Math.min(18, Math.max(0, scrollY * 0.045)) + 'px)';
}
function configureMotion() {
  if (motion.matches) {
    positionInstrument();
    window.addEventListener('scroll', positionInstrument, {passive: true});
  } else {
    window.removeEventListener('scroll', positionInstrument);
    instrument.style.transform = '';
  }
}
motion.addEventListener('change', configureMotion);
configureMotion();
