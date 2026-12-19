'use strict';
const byId = id => document.getElementById(id);
const query = byId('query'), login = byId('login'), mode = byId('mode'), agent = byId('agent');
const {kits,agents,modes,recipes} = globalThis.catalog;
const apps = new Map(kits.filter(k=>k.kind==='app').map(k=>[k.id,k]));
const params = new URLSearchParams(location.search);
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
function selectApp(id,preferred) {
  selected = id;
  const app = apps.get(id);
  if (!app) return;
  options(login,Object.keys(app.logins).map(p=>[p,provider(p)?.title || app.emailLabel || 'Email and password']),preferred);
  options(mode,Object.entries(modes).filter(([id])=>app.modes.includes(id)),app.modes[0]);
}
selectApp(apps.has(params.get('app'))?params.get('app'):apps.keys().next().value,params.get('login'));
let current, copyTimer;
function update() {
  const app = apps.get(selected);
  if (!app) return;
  for (const [id,b] of choices) b.setAttribute('aria-pressed',String(selected===id));
  current = recipes[[selected,login.value,mode.value,agent.value].join('/')];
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
  byId('app-name').textContent = app.title;
  byId('app-task').textContent = app.task;
  byId('permission').textContent = current.permission;
  byId('command').textContent = current.command;
  byId('copy').textContent = 'Copy command';
  byId('selection').textContent = [app.title, agents[agent.value], login.selectedOptions[0].textContent, mode.selectedOptions[0].textContent].join(', ');
  byId('show-browser').hidden = !current.show;
  byId('show-command').textContent = current.show;
  byId('open-app').textContent = app.address;
  byId('next').textContent = current.next;
  byId('prompt').hidden = current.manual;
  byId('prompt').textContent = current.manual ? '' : app.prompt;
  byId('resume').textContent = 'sbx run --name ' + current.name;
  byId('source').href = app.source;
}
function filter() {
  const words = query.value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const matches = [...apps.keys()].filter(id=>words.every(w=>apps.get(id).search.includes(w)));
  for (const [id,b] of choices) b.hidden = !matches.includes(id);
  if (!matches.includes(selected)) selectApp(matches[0]);
  byId('matches').textContent = matches.length + (matches.length===1 ? ' kit' : ' kits');
  byId('reset').hidden = !query.value;
  byId('empty').hidden = !!matches.length;
  byId('builder').hidden = !matches.length;
  update();
}
byId('reset').onclick = () => {query.value='';filter();query.focus();};
query.oninput=filter;
agent.onchange=update;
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
filter();
document.body.classList.add('interactive');
