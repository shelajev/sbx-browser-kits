import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile,readRegistry,parse,agents} from './registry.js';

test('each declared route generates a command for every agent',()=>{
  const {kits,recipes} = compile(readRegistry());
  let count = 0;
  for (const app of kits.filter(k=>k.kind==='app')) {
    for (const login of Object.keys(app.logins)) for (const mode of app.modes) for (const agent of Object.keys(agents)) {
      const row = recipes[[app.id,login,mode,agent].join('/')];
      const refs = [...row.command.matchAll(/--kit docker.io\/olegselajev241\/sbx-([\w-]+):([\d.]+)/g)];
      assert.deepEqual(refs.map(m=>m[1]),['chromium-display',login,app.id].filter(k=>k!=='email'));
      for (const [,id,v] of refs) assert.equal(v,kits.find(k=>k.id===id).version);
      assert.equal(row.command.includes('automation=off'),mode==='manual');
      assert.equal(Boolean(row.register),agent==='antigravity' && mode!=='manual');
      const flag = mode==='manual' ? 'off' : mode==='advanced' ? 'advanced' : app.explicitAgent ? 'agent' : null;
      const lines = row.command.split('\n').map(l=>l.trim().replace(/ \\$/, ''));
      assert.equal(lines.filter(l=>l.startsWith('--kit-arg')).length,flag ? 1 : 0);
      if (flag) assert.equal(lines[2],'--kit-arg automation='+flag);
      assert.equal(row.show,mode==='advanced' ? 'sbx exec '+row.name+' sbx-chrome show' : '');
      if (mode==='advanced') assert.match(row.name,/-advanced$/);
      count++;
    }
  }
  assert.equal(count,Object.keys(recipes).length);
});

test('only Advanced offers a restart in the matching Shared sandbox',()=>{
  const {recipes} = compile(readRegistry());
  for (const [key,row] of Object.entries(recipes)) {
    const [app,login,mode,agent] = key.split('/');
    if (mode !== 'advanced') {
      assert.equal(row.reuse,undefined);
      continue;
    }
    const {name} = recipes[[app,login,'shared',agent].join('/')];
    assert.notEqual(name,row.name);
    assert.equal(row.reuse.name,name);
    assert.equal(row.reuse.command,`sbx exec ${name} sh -c '/opt/sbx-chromium/bin/sbx-automation advanced && sbx-chrome restart'`);
    assert.equal(row.reuse.show,`sbx exec ${name} sbx-chrome show`);
  }
});

test('preserve supported sign-ins and permissions',()=>{
  const {recipes:r} = compile(readRegistry());
  assert.equal(r['devto/github-signin/manual/codex'].name,'devto-github-manual');
  assert.match(r['devto/github-signin/manual/codex'].permission,/repository pages/);
  assert.match(r['devto/email/shared/codex'].command,/automation=agent/);
  assert(!Object.keys(r).some(k=>k.startsWith('linkedin/') && !k.includes('/manual/')));
  for (const id of ['devto','sessionize','youtube-studio'])
    assert(Object.keys(r).some(k=>k.startsWith(id+'/') && k.includes('/advanced/')));
  assert(!Object.keys(r).some(k=>k.startsWith('youtube-studio/email/')));
  assert.equal(r['sessionize/google-signin/shared/codex'].name,'sessionize-review-google');
});

test('new provider is opt-in and one pin updates only its consumers',()=>{
  const data = readRegistry();
  const original = compile(data).recipes;
  data.sample = {...data['google-signin'],title:'Sample'};
  assert.deepEqual(compile(data).recipes,original);
  data.demo = {...data.linkedin,title:'Demo',logins:{sample:'demo-sample'}};
  const before = compile(data).recipes;
  assert.equal(Object.keys(before).length,Object.keys(original).length+Object.keys(agents).length);
  data.sample.version='99.0.0';
  const after = compile(data).recipes;
  for (const key of Object.keys(before))
    assert.equal(before[key].command!==after[key].command,key.startsWith('demo/sample/'));
});

test('invalid descriptors fail before rendering',()=>{
  for (const patch of [{logins:{missing:'demo'}},{logins:{linkedin:'demo'}},{logins:{email:'demo;whoami'}},
    {logins:{email:'linkedin-email'}},{command:'echo hi'},{source:'../demo'},{digest:'bad'},
    {address:'javascript:alert(1)'},{title:'<script>'},{modes:['manual','advanced']},{version:'latest'}]) {
    const data = readRegistry();
    Object.assign(data.devto,patch);
    assert.throws(()=>compile(data));
  }
  for (const yaml of ['a: 1\na: 2','x: &x [1]\ny: *x','foo: !unknown text']) assert.throws(()=>parse(yaml));
});
