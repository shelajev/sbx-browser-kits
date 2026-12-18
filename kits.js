'use strict';

const agents = {codex:'Codex', claude:'Claude Code', cursor:'Cursor Agent', opencode:'OpenCode', antigravity:'Antigravity'};
const apps = {
  sessionize: {
    title:'Sessionize', address:'https://sessionize.com/login', source:'sessionize',
    task:'Review saved talks and adapt a proposal.', terms:'speaker bio profile submission conference abstract cfp presentations writing',
    email:'Classic Login', google:'0.2.2', base:'sessionize-review', version:'0.1.3',
    prompt:'Which of my saved talks appear on my public profile? Flag duplicate titles and leave Sessionize unchanged.',
    manual:'Paste a talk abstract in the terminal and ask for a shorter version. You decide what to submit.'
  },
  studio: {
    title:'YouTube Studio', address:'https://studio.youtube.com/', source:'youtube-studio',
    task:'Compare video views and watch time.', terms:'videos analytics views channel subscribers creator performance youtube studio',
    google:'0.2.2', base:'studio-review', version:'0.2.2',
    prompt:'Which five published videos got the most views in the last 90 days? Show the date range, views and watch hours. Leave the channel unchanged.',
    manual:'Open Analytics, then give your agent a few numbers to compare. You control what you share.'
  },
  devto: {
    title:'DEV Community', address:'https://dev.to/enter', source:'devto',
    task:'Review a draft before you publish.', terms:'dev.to github blog article writing feedback',
    email:'Email and password', google:'0.2.2', github:'0.1.0', base:'devto', version:'0.1.0',
    prompt:'Review the draft I have open. What is the first step a new reader might miss? Suggest one change in chat. Leave the draft untouched.',
    manual:'Open a draft and paste a paragraph into the agent\'s chat in the terminal. Ask which step a new reader might miss.'
  },
  linkedin: {
    title:'LinkedIn', address:'https://www.linkedin.com/login', source:'linkedin',
    task:'Draft follow-ups from your notes.', terms:'linkedin linked in messages networking contacts followup draft introductions',
    email:'Email and password', google:'0.2.2', base:'linkedin', version:'0.1.0',
    manual:'Browse and send messages yourself. Give your agent a few notes in the terminal if you want help drafting a reply.'
  }
};
function recipe(id,agent,provider,mode) {
  const app = apps[id];
  const manual = id === 'linkedin' || mode === 'manual';
  const google = !app.email || provider === 'google';
  const github = Boolean(app.github && provider === 'github');
  const name = app.base + (id === 'linkedin' ? (google ? '-google' : '-email') : '')
    + (id === 'sessionize' && google ? '-google' : '')
    + (id === 'devto' ? (github ? '-github' : google ? '-google' : '-email') : '')
    + (agent === 'codex' ? '' : '-' + agent) + (manual && id !== 'linkedin' ? '-manual' : '');
  const workload = agent === 'antigravity' ? 'sbx/antigravity:1.6.0' : agent;
  const register = agent === 'antigravity' && !manual
    ? 'sbx exec ' + name + ' agy mcp add chrome-devtools /opt/sbx-chromium/bin/sbx-browser-mcp'
    : '';
  const lines = ['sbx run ' + workload + ' --name ' + name + ' --display'];
  const kit = (part,version) => lines.push('  --kit docker.io/olegselajev241/sbx-' + part + ':' + version);
  kit('chromium-display', '2.2.5');
  if (google) kit('google-signin',app.google);
  if (github) kit('github-signin',app.github);
  kit(app.source, app.version);
  if (manual) lines.push('  --kit-arg automation=off');
  else if (id === 'devto') lines.push('  --kit-arg automation=agent');
  const permission = manual
    ? (id==='linkedin' ? 'LinkedIn requires manual browsing here. ' : '') +
      'Browser tools are off. You browse with a separate profile. The agent still has shell access to files in the sandbox, including that profile.'
    : 'Your agent can read and act in these tabs with your account permissions. You can use the same window yourself.';
  const next = manual ? app.manual :
    (id === 'devto' ? 'Open the draft you want to review. ' : '') + 'In your terminal, try asking ' + agents[agent] + ' this question.';
  const scope = github ? ' The GitHub kit allows every sandbox process to reach github.com, including repository pages. Your GitHub session may stay active. Sign in only if you trust the agent and kits with that session.' : '';
  return {name, lines, register, manual, google, github, permission:permission+scope, next, command:lines.join(' ' + String.fromCharCode(92) + '\n')};
}
function searchApps(query) {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return Object.keys(apps).filter(id => {
    const app = apps[id];
    const terms = [app.title,app.task,app.terms,'google manual chromium',app.email || '',app.prompt?'shared agent automation':''].join(' ').toLowerCase();
    return words.every(w=>terms.includes(w));
  });
}
if (typeof module !== 'undefined') module.exports = {agents,apps,recipe,searchApps};
