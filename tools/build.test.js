import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {parse} from 'yaml';
import {compile,readRegistry} from './registry.js';

test('site contains exactly the registered kits and all Codex quickstarts',()=>{
  const read = file=>readFileSync('_site/'+file,'utf8');
  const {kits,recipes,modes} = compile(readRegistry());
  execFileSync(process.execPath,['tools/build.js']);
  const market = read('marketplace.html');
  const tutorial = read('build.html');
  assert.match(market, /href="build.html"/);
  assert(!tutorial.includes('{{'));
  assert.match(tutorial, /sbx kit validate .\/advocu/);
  assert.match(tutorial, /sbx policy allow network --sandbox app-discovery '\*\*'/);
  assert.match(tutorial, /sbx policy rm network --sandbox app-discovery --resource/);
  const archive = file=>execFileSync('tar',['-xOzf','_site/advocu.tar.gz','advocu/'+file],{encoding:'utf8'}).trimEnd();
  for (const [type,file] of [['yaml','advocu.yaml'],['text','context.md']]) {
    const snippet = tutorial.split('<code class="'+type+'">')[1].split('</code>')[0];
    assert.equal(snippet.replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&amp;','&'),archive(file));
  }
  const example = parse(archive('advocu.yaml'));
  assert.deepEqual(example.requires, ['chromium']);
  assert.equal(example.capabilities[1].config.contentFile, './context.md');
  const prep = read('prepare.html');
  assert(prep.includes('id="return-kit"') && market.includes('id="share"'));
  assert(!market.includes('platform.allowExperimentalFeatures'));
  assert.match(prep,/sbx run --help[\s\S]*platform.allowExperimentalFeatures[\s\S]*clipboard.textPaste/);
  assert(market.includes('id="copy"') && market.includes('id="setup"'));
  assert(market.indexOf('id="copy"') < market.indexOf('id="setup"'));
  const security = read('faq.html');
  assert.equal(read('security.html'),security);
  assert.match(security, /id="display"[\s\S]*id="access"[\s\S]*id="network"/);
  assert.match(market, /id="choices"[\s\S]*id="config-app"[\s\S]*id="agent"/);
  const guide = read('automation.html');
  assert.deepEqual([...market.matchAll(/type="radio" name="mode" value="([a-z]+)"/g)].map(m=>m[1]),Object.keys(modes));
  assert(market.includes('id="reuse-row"') && guide.includes('id="switch"'));
  assert.match(read('index.html'), /class="hero-links">\s*<a[^>]+href="marketplace.html"/);
  for (const page of [market,security,read('index.html')]) assert(page.includes('href="automation.html"'));
  const browser = kits.find(k=>k.kind==='browser');
  assert.equal(guide.split('sbx-chromium-display:'+browser.version).length,4);
  assert.match(guide,/automation=agent[\s\S]+sbx run shell[\s\S]+automation=off[\s\S]+automation=advanced/);
  assert(!guide.includes('{{'));
  assert(guide.includes('assets/advanced-mode.svg') && !guide.includes('modes.js'));
  assert(guide.includes('allow-all') && security.includes('allow-all'));
  const entries = JSON.parse(read('catalog.json')).kits;
  assert.deepEqual(entries.map(k=>k.id).sort(),kits.map(k=>k.id).sort());
  for (const k of kits) {
    assert(market.includes(k.hub) && security.includes(k.source));
    if (k.kind==='app') for (const p in k.logins) assert(market.includes('?app='+k.id+'&amp;login='+p+'#catalog'));
  }
  const commands = Object.entries(recipes).filter(([key])=>key.endsWith('/codex'));
  for (const [,row] of commands) {
    assert(market.includes('<code>'+row.command+'</code>'));
    if (row.show) assert(market.includes('<code>'+row.show+'</code>'));
  }
  assert.equal(market.match(/<code>sbx run codex /g).length,commands.length);
  for (const [,id] of read('app.js').matchAll(/byId\('([^']+)'\)/g)) assert(market.includes('id="'+id+'"'),id);
  for (const page of [market,security,read('index.html'),guide,prep,tutorial]) {
    const nav = page.match(/<nav aria-label="Main">(.*?)<\/nav>/)[1];
    assert(nav.includes('href="prepare.html"') && nav.includes('href="faq.html"'));
    assert.match(page,/href="site\.css\?v=[0-9a-f]{12}"/);
    for (const [,path] of page.matchAll(/(?:src|href)="([^"?#]+)/g))
      if (!path.includes(':')) assert(existsSync('_site/'+path),path);
  }
  assert(!existsSync('_site/registry'));
  execFileSync(process.execPath,['tools/build.js']);
  assert.equal(read('marketplace.html'),market);
});

test('the Pages job deploys only a successful main build',()=>{
  const workflow = parse(readFileSync('.github/workflows/pages.yml','utf8'));
  const {build,deploy} = workflow.jobs;
  assert.equal(deploy.needs,'build');
  assert.equal(build.steps.at(-1).if,deploy.if);
  assert.match(deploy.if,/refs\/heads\/main/);
  assert(!Object.hasOwn(workflow.on,"pull_request") && !Object.hasOwn(workflow.on,"pull_request_target") && !build.permissions);
  assert.deepEqual(workflow.permissions,{contents:'read'});
});
