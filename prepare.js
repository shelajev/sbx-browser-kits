'use strict';
const link = document.getElementById('return-kit');
if (link && new URLSearchParams(location.search).has('app')) {
  link.href = 'marketplace.html' + location.search;
  document.querySelector('nav a').href = link.href;
  link.textContent = 'Back to your kit →';
}

for (const block of document.querySelectorAll('.prep pre')) {
  const button = document.createElement('button');
  const code = block.querySelector('code');
  button.textContent = 'Copy';
  button.setAttribute('aria-label', 'Copy ' + code.textContent.split('\n')[0]);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      const selection = window.getSelection(), range = document.createRange();
      range.selectNodeContents(code);
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = 'Selected';
    }
    setTimeout(() => button.textContent = 'Copy', 2500);
  };
  block.append(button);
}
