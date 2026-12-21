import { readFileSync, readdirSync } from 'node:fs';
import { parseDocument } from 'yaml';
import assert from 'node:assert/strict';

export const agents = {codex:'Codex', claude:'Claude Code', antigravity:'Antigravity', cursor:'Cursor Agent', opencode:'OpenCode'};
export const modes = {manual:'Manual browsing', shared:'Shared browsing', advanced:'Advanced (detachable)'};
export const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const fields = {
  browser: [],
  provider: ['notice'],
  app: ['address','task','terms','logins','modes','emailLabel','icon','hint','explicitAgent']
};
export function parse(text) {
  assert(text.length <= 16384, 'Descriptor too large');
  const doc = parseDocument(text, {stringKeys:true});
  for (const error of [...doc.errors,...doc.warnings]) throw error;
  return doc.toJS({maxAliasCount:0});
}

export function readRegistry() {
  return Object.fromEntries(readdirSync('registry',{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en')).map(file=>{
    assert(file.isFile() && file.name.endsWith('.yaml'), 'Expected regular YAML file in registry');
    try {
      return [file.name.slice(0,-5),parse(readFileSync('registry/'+file.name,'utf8'))];
    } catch (error) { throw Error(file.name+' '+error.message); }
  }));
}

function validate(id,k,registry) {
  assert(slug.test(id) && id !== 'email' && id.length <= 48, 'Invalid kit ID');
  assert(Object.hasOwn(fields,k.kind) && typeof k.kind==='string','Invalid kind');
  const required = ['kind','title','access','version','digest'];
  if (k.kind==='app') required.push('address','task','logins','modes');
  for (const key of required) assert(Object.hasOwn(k,key),'Missing '+key);
  for (const [key,value] of Object.entries(k)) {
    assert([...required,'source',...fields[k.kind]].includes(key),'Unknown field '+key);
    if (key==='explicitAgent') assert.equal(typeof value,'boolean');
    else if (!['logins','modes'].includes(key))
      assert(typeof value==='string' && value.trim() && !/[<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(value),'Invalid '+key);
  }
  assert(versionPattern.test(k.version),'Expected a numeric version');
  assert.match(k.digest,/^sha256:[0-9a-f]{64}$/);
  if (k.source) assert.match(k.source,/^[a-z0-9-]+-sbx-kit(?:\/tree\/main\/[a-z0-9-]+)*$/);
  if (k.kind!=='app') return;
  assert.match(k.address,/^https:\/\/[a-z0-9.-]+(?:\/[a-zA-Z0-9_./-]*)?$/);
  new URL(k.address);
  if (k.icon) assert.match(k.icon,slug);
  assert(Array.isArray(k.modes) && k.modes.includes('manual') && new Set(k.modes).size===k.modes.length &&
    k.modes.every(m=>typeof m==='string' && Object.hasOwn(modes,m)), 'Invalid modes');
  assert(!k.modes.includes('advanced') || k.modes.includes('shared'),'Advanced requires shared browsing');
  assert(!k.explicitAgent || k.modes.includes('shared'));
  assert(k.logins && typeof k.logins==='object' && !Array.isArray(k.logins) && Object.keys(k.logins).length,'Missing sign-ins');
  for (const [login,name] of Object.entries(k.logins)) {
    assert(login==='email' || registry[login]?.kind==='provider','Unknown provider '+login);
    assert(typeof name==='string' && slug.test(name),'Unsafe sandbox name');
  }
}

function recipe(browser,app,provider,base,agent,mode) {
  const manual = mode==='manual';
  const advanced = mode==='advanced';
  const single = app.modes.length===1;
  const sharedName = base + (agent==='codex'?'':'-'+agent);
  const name = sharedName + (advanced?'-advanced':manual && !single?'-manual':'');
  const reuse = advanced ? {
    name:sharedName, register:'', show:'sbx exec '+sharedName+' sbx-chrome show',
    command:`sbx exec ${sharedName} sh -c '/opt/sbx-chromium/bin/sbx-automation advanced && sbx-chrome restart'`
  } : undefined;
  const workload = agent==='antigravity'?'sbx/antigravity:1.6.0':agent;
  const register = agent==='antigravity' && !manual
    ? 'sbx exec '+name+' agy mcp add chrome-devtools /opt/sbx-chromium/bin/sbx-browser-mcp' : '';
  const lines = ['sbx run '+workload+' --name '+name+' --display'];
  const automation = manual ? 'off' : advanced ? 'advanced' : app.explicitAgent ? 'agent' : null;
  for (const kit of [browser,provider,app].filter(Boolean)) {
    lines.push('  --kit docker.io/olegselajev241/sbx-'+kit.id+':'+kit.version);
    if (kit===browser && automation) lines.push('  --kit-arg automation='+automation);
  }
  const show = advanced ? 'sbx exec '+name+' sbx-chrome show' : '';
  const permission = manual
    ? (single ? app.title+' requires manual browsing here. ' : '') +
      'Browser tools are off. You browse with a separate profile. The agent still has shell access to files in the sandbox, including that profile.'
    : 'Your agent can read and act in these tabs with your account permissions. ' +
      (advanced ? 'Chromium starts hidden. Your agent can keep working when you close the outer window.' : 'You can use the same window yourself.');
  return {name,register,show,manual,reuse,permission:permission+(provider?.notice?' '+provider.notice:''),
    command:lines.join(' '+String.fromCharCode(92)+'\n')};
}

export function compile(registry) {
  const kits = Object.entries(registry).map(([id,k])=>{
    try { validate(id,k,registry); } catch(error) { throw Error(id+' '+error.message); }
    return {...k,id,source:'https://github.com/shelajev/'+(k.source||id+'-sbx-kit'),
      hub:'https://hub.docker.com/r/olegselajev241/sbx-'+id};
  });
  const browsers = kits.filter(k=>k.kind==='browser');
  assert(browsers.length===1 && browsers[0].id==='chromium-display','Expected Chromium');
  const apps = kits.filter(k=>k.kind==='app');
  assert(apps.length,'Missing applications');
  const recipes = {}, names = new Set();
  for (const app of apps) {
    for (const [login,base] of Object.entries(app.logins)) {
      const provider = kits.find(k=>k.id===login);
      for (const mode of app.modes) for (const agent of Object.keys(agents)) {
        const row = recipe(browsers[0],app,provider,base,agent,mode);
        assert(!names.has(row.name),'Duplicate sandbox '+row.name);
        names.add(row.name);
        recipes[[app.id,login,mode,agent].join('/')]=row;
      }
    }
  }
  return {kits,agents,modes,recipes};
}
