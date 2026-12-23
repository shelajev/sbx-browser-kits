import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atom,collect,repositories,summarize} from './activity.js';

test('deduplicate providers in subdirectories',()=>{
  const source='https://github.com/shelajev/example-sbx-kit';
  assert.deepEqual(repositories([{source},{source:source+'/tree/main/provider'}]),['example-sbx-kit','sbx-browser-kits']);
});

test('paginate, distinguish PRs and detect new items even if closed or totals unchanged', async()=>{
  const rows=Array.from({length:101},(_,i)=>({number:i+1,state:i===1?'open':'closed',title:'<&>',created_at:'2025-01-01T00:00:00Z'}));
  rows[1].pull_request={};
  const items=await collect('demo',async url=>url.endsWith('page=1')?rows.slice(0,100):rows.slice(100));
  const result=summarize(['demo'],items,{ids:['demo#1']},Date.now());
  assert.deepEqual(result.counts,[{repo:'demo',issues:0,prs:1}]);
  assert.equal(result.added.length,100);
  assert.equal(summarize(['demo'],items,result,Date.now()).added.length,0);
  assert.equal(summarize(['demo'],items,null,Date.parse('2025-01-01T08:00Z')).added.length,101);
  assert.equal(summarize(['demo'],items,null,Date.parse('2025-01-03T08:00Z')).added.length,0);
  assert.match(atom(items),/demo\/pull\/2/);
  assert.match(atom(items),/&lt;&amp;&gt;/);
  assert.equal(atom(items).match(/<entry>/g).length,100);
});
