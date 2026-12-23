import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compile,readRegistry} from './registry.js';

export function repositories(kits) {
  return [...new Set(['sbx-browser-kits', ...kits.map(k=>new URL(k.source).pathname.split('/')[2])])].sort();
}

export async function collect(repo, get) {
  const items = new Map();
  for(let page=1; ;page++) {
    const rows = await get(`https://api.github.com/repos/shelajev/${repo}/issues?state=all&sort=created&direction=desc&per_page=100&page=${page}`);
    if(!Array.isArray(rows)) throw Error('Invalid issues response for '+repo);
    for(const row of rows) {
      const kind = row.pull_request ? 'PR' : 'issue';
      const id = repo+'#'+row.number;
      const link = 'https://github.com/shelajev/'+repo+(row.pull_request?'/pull/':'/issues/')+row.number;
      items.set(id,{repo,id,kind,link,title:row.title,created:row.created_at,open:row.state==='open'});
    }
    if(rows.length<100) return [...items.values()];
  }
}

export function summarize(repos,items,previous,now) {
  const known = new Set(previous?.ids);
  const added = items.filter(i=>previous ? !known.has(i.id) : Date.parse(i.created)>=now-86400000);
  const counts = repos.map(repo=>{
    const open = items.filter(i=>i.repo===repo && i.open);
    const prs = open.filter(i=>i.kind==='PR').length;
    return {repo,issues:open.length-prs,prs};
  });
  return {added,counts,ids:items.map(i=>i.id).sort()};
}

const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
const home = 'https://github.com/shelajev/sbx-browser-kits';
export function atom(items) {
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>SBX Browser Kits issues and pull requests</title>
<id>${home}/activity</id><link href="${home}"/>
<author><name>SBX Browser Kits</name></author>
<updated>${items[0]?.created || '1970-01-01T00:00:00Z'}</updated>
${items.slice(0,100).map(i=>`<entry><id>${i.link}</id><link href="${i.link}"/>
<title>${escape(i.kind+' '+i.id+' — '+i.title)}</title><updated>${i.created}</updated></entry>`).join('\n')}
</feed>\n`;
}

async function notify(added,counts,attempt=0) {
  const {RESEND_API_KEY,ACTIVITY_FROM,ACTIVITY_TO} = process.env;
  const test = process.env.TEST_EMAIL==='true';
  if(!test && ![RESEND_API_KEY,ACTIVITY_FROM,ACTIVITY_TO].some(Boolean)) return;
  if(!RESEND_API_KEY || !ACTIVITY_FROM || !ACTIVITY_TO) throw Error('Incomplete activity mail settings');
  if(!test && !added.length) return;
  const text = added.map(i=>i.kind+' '+i.id+'  '+i.title.replace(/\s+/g,' ')+'\n'+i.link).join('\n\n')
    +'\n\nOpen now\n'+counts.map(c=>c.repo+'  '+c.issues+' issues, '+c.prs+' PRs').join('\n');
  const key = test ? 'test-'+process.env.GITHUB_RUN_ID :
    createHash('sha256').update(added.map(i=>i.id).sort().join(',')).digest('hex');
  const result = await fetch('https://api.resend.com/emails',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},
    body:JSON.stringify({from:ACTIVITY_FROM,to:[ACTIVITY_TO],subject:(test?'[Test] ':'')+'SBX Browser Kits — '+added.length+' new issues or PRs',text})
  });
  if(!result.ok) {
    const error = await result.json().catch(()=>({}));
    const code = /^[a-z_]{1,60}$/.test(error?.name || '') ? error.name : 'unknown';
    const reason = /domain.*not verified/i.test(error?.message) ? 'sender domain unverified'
      : /api key.*invalid/i.test(error?.message) ? 'invalid API key'
      : /restricted|permission/i.test(error?.message) ? 'restricted access' : 'check provider settings';
    if(test && reason==='sender domain unverified' && attempt<6) {
      console.log('Waiting one minute for sender domain verification');
      await new Promise(resolve=>setTimeout(resolve,60000));
      return notify(added,counts,attempt+1);
    }
    throw Error('Email delivery request failed: '+result.status+' '+code+' '+reason);
  }
  console.log('Resend accepted the digest');
}

async function main() {
  const sources = repositories(compile(readRegistry()).kits);
  const repos = [], skipped = [];
  const items = [];
  const headers = process.env.GH_TOKEN ? {Authorization:'Bearer '+process.env.GH_TOKEN} : {};
  for(const repo of sources) {
    const meta = await fetch('https://api.github.com/repos/shelajev/'+repo,
      {headers,redirect:'error',signal:AbortSignal.timeout(20000)});
    if(meta.status===404 || (meta.ok && (await meta.json()).private!==false)) {
      skipped.push(repo);
      continue;
    }
    if(!meta.ok) throw Error(repo+' HTTP '+meta.status);
    repos.push(repo);
    items.push(...await collect(repo,async url=>{
    const res = await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(20000)});
    if(!res.ok) throw Error(repo+' HTTP '+res.status);
    return res.json();
    }));
  }
  if(!repos.length) throw Error('No public sources available');
  items.sort((a,b)=>b.created.localeCompare(a.created)||a.id.localeCompare(b.id));
  const file = 'activity/state.json';
  const previous = existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : null;
  const {added,counts,ids} = summarize(repos,items,previous,Date.now());
  const summary = ['## Browser kit activity','',added.length+' new items across '+repos.length+' repositories','',
    ...skipped.map(repo=>'Private or unavailable source excluded: '+repo),
    ...added.map(i=>`- [${i.kind} ${i.id}](${i.link})`),'','Repository | Open issues | Open PRs','---|---:|---:',
    ...counts.map(c=>`${c.repo} | ${c.issues} | ${c.prs}`)].join('\n')+'\n';
  console.log(summary);
  if(process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
  await notify(added,counts);
  writeFileSync(file,JSON.stringify({counts,ids},null,2)+'\n');
  writeFileSync('activity/feed.atom',atom(items));
}

if(import.meta.main) await main();
