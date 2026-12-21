'use strict';
const demo = document.querySelector('.demo');
const closeWindow = demo.querySelector('.red');
const showWindow = demo.querySelector('.restore');
const tab = demo.querySelector('.sample');
const caption = demo.querySelector('figcaption');
const instructions = 'Try the red close button. Only the Mac window disappears in this illustration.';
closeWindow.disabled = false;
caption.textContent = instructions;
function setVisible(visible) {
  tab.hidden = !visible;
  showWindow.hidden = visible;
  caption.textContent = visible ? instructions :
    'The window is hidden. Chromium and the agent still have the same tab. Select Show window to bring it back.';
  (visible ? closeWindow : showWindow).focus();
}
closeWindow.addEventListener('click', () => setVisible(false));
showWindow.addEventListener('click', () => setVisible(true));
