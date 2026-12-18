'use strict';
const byId = id => document.getElementById(id);
const query = byId('query'), login = byId('login'), mode = byId('mode'), agent = byId('agent');
let selected = 'sessionize', requestedMode = 'shared', requestedLogin = 'email';
const preferredAgent = new URLSearchParams(location.search).get('agent');
if (Object.hasOwn(agents, preferredAgent)) agent.value = preferredAgent;
const choices = new Map();
for (const [id,app] of Object.entries(apps)) {
  const button = document.createElement('button');
  const icon = document.createElement('img');
  icon.src = 'assets/' + id + '.svg';
  icon.alt = '';
  button.append(icon,app.title);
  button.onclick = () => {selectApp(id); update();};
  byId('choices').append(button);
  choices.set(id,button);
}
function selectApp(id) {
  if (selected !== id && id === 'devto') {
    requestedMode = 'manual';
    requestedLogin = 'github';
  }
  selected = id;
}
let current, copyTimer;
function update() {
  const app = apps[selected];
  if (!app) return;
  for (const [id,b] of choices) b.setAttribute('aria-pressed',String(selected===id));
  current = recipe(selected,agent.value,requestedLogin,requestedMode);
  byId('agy').hidden = agent.value !== 'antigravity';
  byId('connect-agy').hidden = !current.register;
  byId('register-agy').textContent = current.register;
  byId('restart-agy').textContent = 'sbx run --name ' + current.name;
  const linked = selected === 'linkedin';
  mode.disabled = linked;
  mode.value = current.manual ? 'manual' : 'shared';
  login.disabled = !app.email;
  login.options[0].textContent = app.email || 'Email';
  if (app.github && login.options.length === 2) login.add(new Option('GitHub','github'));
  if (!app.github && login.options.length > 2) login.remove(2);
  login.value = current.google ? 'google' : current.github ? 'github' : 'email';
  byId('github-source').hidden = !current.github;
  byId('google-source').hidden = !current.google;
  byId('dev-login').hidden = selected !== 'devto';
  byId('app-name').textContent = app.title;
  byId('app-task').textContent = app.task;
  byId('permission').textContent = current.permission;
  byId('command').textContent = current.command;
  byId('copy').textContent = 'Copy command';
  byId('selection').textContent = [app.title, agents[agent.value], login.selectedOptions[0].textContent, mode.selectedOptions[0].textContent].join(', ');
  byId('open-app').textContent = app.address;
  byId('next').textContent = current.next;
  byId('prompt').hidden = current.manual;
  byId('prompt').textContent = current.manual ? '' : app.prompt;
  byId('resume').textContent = 'sbx run --name ' + current.name;
  byId('source').href = 'https://github.com/shelajev/' + app.source + '-sbx-kit';
}
function filter() {
  const matches = searchApps(query.value);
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
mode.onchange=()=>{requestedMode=mode.value;update();};
login.onchange=()=>{requestedLogin=login.value;update();};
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
