import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {parseDocument} from 'yaml';
import {compile,readRegistry,versionPattern} from './registry.js';

const registry = readRegistry();
function digest(id,version) {
  const url = 'https://hub.docker.com/v2/repositories/olegselajev241/sbx-'+id+'/tags/'+version;
  const tag = JSON.parse(execFileSync('curl',['-q','-fsS','--max-time','20','--retry','3',url]));
  assert.equal(tag.name,version);
  for (const arch of ['amd64','arm64'])
    assert(tag.images.some(i=>i.os==='linux' && i.architecture===arch),id+' missing linux/'+arch);
  assert.match(tag.digest,/^sha256:[a-f0-9]{64}$/);
  return tag.digest;
}

const [action,id,version] = process.argv.slice(2);
if (action==='pin') {
  assert(Object.hasOwn(registry,id) && version && versionPattern.test(version),'Usage: npm run pin -- KIT VERSION');
  const kit = registry[id];
  kit.version = version;
  kit.digest ??= 'sha256:'+'0'.repeat(64);
  compile(registry);
  kit.digest = digest(id,version);
  const path = 'registry/'+id+'.yaml';
  const doc = parseDocument(readFileSync(path,'utf8'));
  doc.set('version',kit.version);
  doc.set('digest',kit.digest);
  const temp = '.pin-'+process.pid+'.tmp';
  writeFileSync(temp,doc.toString({lineWidth:0,flowCollectionPadding:false}),{flag:'wx'});
  renameSync(temp,path);
  console.log(path,version,kit.digest);
} else {
  for (const kit of compile(registry).kits) {
    console.log(kit.id,kit.version);
    assert.equal(digest(kit.id,kit.version),kit.digest,kit.id+' tag changed');
  }
}
