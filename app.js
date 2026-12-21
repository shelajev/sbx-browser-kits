'use strict';
const byId = id => document.getElementById(id);
const login = byId('login'), mode = byId('mode'), agent = byId('agent');
const {kits,agents,modes,recipes} = globalThis.catalog;
const apps = new Map(kits.filter(k=>k.kind==='app').map(k=>[k.id,k]));
const params = new URLSearchParams(location.search);
const radios = [...mode.querySelectorAll('input')];
const provider = id => kits.find(k=>k.id===id);
function options(control,entries,preferred) {
  control.replaceChildren(...entries.map(([value,label])=>new Option(label,value)));
  control.disabled = entries.length===1;
  if (entries.some(([v])=>v===preferred)) control.value=preferred;
}
options(agent,Object.entries(agents),params.get('agent'));
let selected;
const choices = new Map();
for (const [id,app] of apps) {
  const button = document.createElement('button');
  const icon = document.createElement('img');
  icon.src = 'assets/' + app.icon + '.svg';
  icon.alt = '';
  button.append(icon,app.title);
  button.onclick = () => {if (selected!==id) {selectApp(id); update();}};
  byId('choices').append(button);
  choices.set(id,button);
}
function selectApp(id,preferred,preferredMode) {
  selected = id;
  const app = apps.get(id);
  if (!app) return;
  options(login,Object.keys(app.logins).map(p=>[p,provider(p)?.title || app.emailLabel || 'Email and password']),preferred);
  const active = app.modes.includes(preferredMode) ? preferredMode : app.modes[0];
  for (const radio of radios) {
    radio.disabled = radio.parentElement.hidden = !app.modes.includes(radio.value);
    radio.checked = radio.value === active;
  }
}
selectApp(apps.has(params.get('app'))?params.get('app'):apps.keys().next().value,params.get('login'),params.get('mode'));
let current, copyTimer;
const reuse = byId('reuse');
function update(event) {
  const app = apps.get(selected);
  if (!app) return;
  for (const [id,b] of choices) b.setAttribute('aria-pressed',String(selected===id));
  const active = radios.find(radio=>radio.checked).value;
  current = recipes[[selected,login.value,active,agent.value].join('/')];
  if (!current.reuse || event?.target !== reuse) reuse.checked = false;
  byId('reuse-row').hidden = !current.reuse;
  byId('shared-name').textContent = current.reuse?.name || '';
  byId('restart-warning').hidden = !reuse.checked;
  byId('folder-note').hidden = reuse.checked;
  if (reuse.checked) current = {...current, ...current.reuse};
  byId('agy').hidden = agent.value !== 'antigravity';
  byId('connect-agy').hidden = !current.register;
  byId('register-agy').textContent = current.register;
  byId('restart-agy').textContent = 'sbx run --name ' + current.name;
  const source = byId('provider-source'), kit = provider(login.value);
  source.hidden = !kit;
  if (kit) {
    source.href = kit.source;
    source.textContent = kit.title+' sign-in kit ↗';
  }
  byId('hint').hidden = !app.hint;
  byId('hint').textContent = app.hint || '';
  byId('app-name').textContent = reuse.checked ? 'Restart Chromium in '+current.name : app.title;
  byId('config-app').textContent = app.title;
  byId('app-task').textContent = app.task;
  byId('access').textContent = current.permission;
  byId('permission').textContent = (current.manual ? 'Your agent still has shell access to the profile.' :
    'Your agent can act as you in signed-in tabs.') + (login.value==='github-signin' ? ' All sandbox processes can reach GitHub.' : '');
  const state = new URLSearchParams({app:selected,login:login.value,agent:agent.value,mode:active});
  byId('share').href = 'marketplace.html?' + state;
  byId('share').textContent = 'Copy kit link';
  byId('nav-prepare').href = byId('prepare').href = 'prepare.html?' + state;
  if (location.protocol !== 'file:') history.replaceState(null,'','?'+state);
  byId('command').textContent = current.command;
  byId('copy').textContent = 'Copy command';
  byId('selection').textContent = [app.title, agents[agent.value], login.selectedOptions[0].textContent, modes[active],current.name].join(', ');
  byId('show-browser').hidden = !current.show;
  byId('show-command').textContent = current.show;
  byId('open-app').textContent = app.address;
  byId('resume').textContent = 'sbx run --name ' + current.name;
  byId('source').href = app.source;
}
byId('share').onclick=async event=>{
  event.preventDefault();
  const link=byId('share'), url=link.href;
  const shareUrl=location.protocol==='file:' ? 'https://shelajev.github.io/sbx-browser-kits/marketplace.html'+link.search : url;
  try {
    await navigator.clipboard.writeText(shareUrl);
    if (link.href===url) link.textContent='Link copied';
  } catch {
    window.prompt('Copy this kit link',shareUrl);
  }
};
reuse.onchange=agent.onchange=update;
mode.onchange=login.onchange=update;
byId('copy').onclick=async () => {
  const cmd=current.command;
  try {
    await navigator.clipboard.writeText(cmd);
    if (cmd!==current.command) return;
    byId('copy').textContent='Copied';
  } catch {
    const range=document.createRange(),selection=window.getSelection();
    range.selectNodeContents(byId('command'));
    selection.removeAllRanges(); selection.addRange(range);
    byId('copy').textContent='Selected • copy manually';
  }
  clearTimeout(copyTimer);
  copyTimer=setTimeout(()=>byId('copy').textContent='Copy command',3000);
};
update();
document.body.classList.add('interactive');
