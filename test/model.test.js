const {test}=require('node:test')
const assert=require('node:assert/strict')
const {places,restore,search,steps}=require('../dist/model.js')
test('unique IDs and source attribution',()=>{
 assert.equal(new Set(places.map(p=>p.id)).size,places.length)
 for(const p of places)assert.ok(new URL(p.source).hostname.endsWith('.ubc.ca'))
})
for(const p of places)test(p.id+' valid starting points and routes',()=>{
 for(const mode of ['stairs','lift']){
  const route=steps(p,mode)
  assert.equal(new Set(route.map(r=>r[0])).size,route.length)
  route.forEach(([label,desc],i)=>{
   assert.ok(label&&desc)
   assert.deepEqual(route.slice(i).at(-1),route.at(-1))
  })
  if(mode==='lift') assert.doesNotMatch(JSON.stringify(route),/stairs/i)
 }
 if(p.onlyLift)assert.deepEqual(steps(p,'stairs'),steps(p,'lift'))
})
test('case insensitive multiword, services, number and no matches',()=>{
 for(const [q,id] of [['woodWARD 109','mc'],['Room #25','lab'],['blue chip','loft'],['help','desk'],['216','office']])assert.equal(search(places,q)[0].id,id)
 assert.deepEqual(search(places,'999'),[])
})
test('invalid storage recovers safely',()=>{
 assert.deepEqual(restore('bad'),restore(null))
 assert.equal(restore('{"prefs":{"size":"bad"}}').prefs.size,'Standard')
})
test('history opt out, duplicate saves and note length',()=>{
 const state=restore(JSON.stringify({prefs:{history:false},saved:['lab','lab','bad'],recent:['desk'],notes:{desk:'x'.repeat(250)}}))
 assert.deepEqual(state.recent,[])
 assert.deepEqual(state.saved,['lab'])
 assert.equal(state.notes.desk.length,240)
})
