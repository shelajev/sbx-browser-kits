import {cpSync,existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {compile,readRegistry} from './registry.js';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const catalog = compile(readRegistry());
const {kits,modes,recipes} = catalog;
// Preserve the original landing choice and app order, with new apps sorted after them.
const featured = ['sessionize','youtube-studio','devto','linkedin'];
const rank = k=>featured.includes(k.id)?featured.indexOf(k.id):featured.length;
kits.sort((a,b)=>rank(a)-rank(b));
const apps = kits.filter(k=>k.kind==='app');
const label = (app,p)=>kits.find(k=>k.id===p)?.title || app.emailLabel || 'Email and password';
const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const links = k=>'<a href="'+k.source+'">Source ↗</a> <a href="'+k.hub+'">Docker Hub ↗</a>';
const fallback = [];
for (const app of apps) {
  const logins = Object.keys(app.logins);
  app.icon ||= existsSync('assets/'+app.id+'.svg') ? app.id : 'logo';
  if (!existsSync('assets/'+app.icon+'.svg')) throw Error('Missing icon for '+app.id);
  app.search = [app.title,app.task,app.terms,'chromium',...app.modes,app.modes.includes('shared')?'agent automation':'',
    ...logins,...logins.map(p=>label(app,p))].join(' ').toLowerCase();
  const orderedModes = Object.keys(modes).filter(id=>app.modes.includes(id));
  for (const p of logins) for (const mode of orderedModes) {
    const row = recipes[[app.id,p,mode,'codex'].join('/')];
    fallback.push('<details><summary>'+escape([app.title,label(app,p),modes[mode]].join(' · '))+
      '</summary><p>'+escape(row.permission)+'</p><pre><code>'+escape(row.command)+'</code></pre>'+
      (row.show?'<p>Show Chromium from another terminal on your computer.</p><pre><code>'+escape(row.show)+'</code></pre>':'')+
      '<p>Open '+
      escape(app.address)+' in sandbox Chromium and sign in yourself.</p></details>');
  }
}

function card(k) {
  const routes = [];
  for (const app of apps) for (const p of Object.keys(app.logins)) {
    if (k.kind==='app' && k.id!==app.id || k.kind==='provider' && k.id!==p) continue;
    if (k.kind==='browser' && p!==Object.keys(app.logins)[0]) continue;
    const title = k.kind==='app' ? label(app,p) : app.title;
    routes.push('<a href="?app='+app.id+'&amp;login='+p+'#catalog">'+escape(title)+'</a>');
  }
  return '<article><h4>'+escape(k.title)+' <small>v'+k.version+'</small></h4><p>'+
    escape(k.task || 'Adds '+k.access)+'</p><div class="routes">'+routes.join(' ')+'</div><div>'+links(k)+'</div></article>';
}
const groups = {app:'Applications',provider:'Sign-in providers',browser:'Browser'};
const directory = '<section class="wrap directory" id="directory"><h2>All kits</h2>'+
  Object.entries(groups).map(([kind,title])=>'<h3>'+title+'</h3><div class="cards">'+
    kits.filter(k=>k.kind===kind).map(card).join('')+'</div>').join('')+'</section>';
const network = kits.map(k=>'<p><a href="'+k.source+'">'+escape(k.title)+
  (k.kind==='provider'?' sign-in':'')+' kit</a> adds '+escape(k.access)+'</p>').join('\n');

rmSync('_site',{force:true,recursive:true});
mkdirSync('_site');
for (const path of ['prepare.js','app.js','assets','site.css','picker.js','picker.css','story.js','NOTICES.txt','src/LICENSE'])
  cpSync(path,'_site/'+path,{recursive:true});
const write = (file,data)=>writeFileSync('_site/'+file,data);
const cssVersion = createHash('sha256').update(readFileSync('site.css')).digest('hex').slice(0,12);
const marketVersion = createHash('sha256').update(readFileSync('app.js')).update(JSON.stringify(catalog)).digest('hex').slice(0,12);
function render(file,slots={},source='templates/'+file) {
  let html = readFileSync(source,'utf8').replace('href="site.css"', 'href="site.css?v='+cssVersion+'"')
    .replace(/src="(app|kits)\.js"/g, 'src="$1.js?v='+marketVersion+'"');
  for (const [slot,value] of Object.entries(slots)) {
    const key = '{{'+slot+'}}';
    if (!html.includes(key)) throw Error('Missing '+key);
    html = html.replaceAll(key,()=>value);
  }
  write(file,html);
}
render('index.html',{},'index.html');
render('marketplace.html',{directory,fallback:'<noscript><section class="wrap fallback"><h2>Codex quickstarts</h2>'+
  '<p>Run from an empty folder with Docker Sandboxes and Display enabled. Review the kit sources below first.</p>'+
  fallback.join('\n')+'</section></noscript>'});
render('faq.html',{network});
// Preserve bookmarked sections and previously published links.
cpSync('_site/faq.html','_site/security.html');
render('prepare.html');
const example = file => readFileSync('templates/advocu/'+file,'utf8').trimEnd()
  .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
execFileSync('tar',['-czf','_site/advocu.tar.gz','-C','templates','advocu/advocu.yaml','advocu/context.md']);
render('build.html',{
  exampleYaml:example('advocu.yaml'),
  exampleContext:example('context.md'),
  browserVersion:kits.find(k=>k.kind==='browser').version,
  githubVersion:kits.find(k=>k.id==='github-signin').version
});
render('automation.html',{'browserVersion':kits.find(k=>k.kind==='browser').version});
write('kits.js','globalThis.catalog = '+JSON.stringify(catalog)+';\n');
write('catalog.json',JSON.stringify({schema:1,kits:kits.map(({search,...kit})=>kit)},null,2)+'\n');
console.log(kits.length+' kits, '+Object.keys(recipes).length+' commands');
