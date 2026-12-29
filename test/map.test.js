const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {places,steps}=require('../dist/model.js')
function load(){
 const state={window:{isSecureContext:true},navigator:{geolocation:{
  watchPosition(ok,error){state.ok=ok;state.error=error;return 14},
  clearWatch(id){state.cleared=id}
 }}}
 vm.runInNewContext(['terrain','map','voice'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n')+'\nthis.api={structures,building,campusXY,inside,locate,campus,stopLocation,prompts}',state)
 return state
}
test('local projection and building associations',()=>{
 const {structures,building,campusXY,inside}=load().api
 assert.equal(structures.length,315)
 for(const b of structures)assert.ok(Number.isFinite(b.r)&&Number.isFinite(b.height))
 const [x,y]=campusXY(49.26658,-123.24979)
 assert.ok(Math.hypot(building('loft').x-x,building('loft').y-y)<60)
 assert.equal(building('lab').code,'IRC')
 assert.equal(building('office').code,'MBOL')
 assert.ok(inside(2,2,[[0,0],[5,0],[5,5],[0,5]]))
})
test('tracking requires activation, clears fixes and ignores stale callbacks',()=>{
 const s=load(),{campus,locate,stopLocation}=s.api
 assert.equal(campus.watch,null)
 locate()
 const sample={coords:{latitude:49.266,longitude:-123.25,accuracy:6}}
 s.ok(sample)
 assert.equal(campus.fix.accuracy,6)
 stopLocation()
 assert.equal(s.cleared,14)
 s.ok(sample)
 assert.equal(campus.fix,null)
})
test('denied permissions and outside map bounds stop tracking',()=>{
 const s=load(),{campus,locate}=s.api
 locate();s.error({code:1})
 assert.match(campus.message,/blocked/)
 locate();s.ok({coords:{latitude:48,longitude:-122,accuracy:20}})
 assert.equal(campus.watch,null);assert.equal(campus.fix,null)
})
test('backup recording for every direction and voice control',()=>{
 const {prompts}=load().api
 const lines=places.flatMap(p=>['lift','stairs'].flatMap(mode=>steps(p,mode).map(r=>r[1])))
 for(const line of [...lines,'Route complete.','Spoken directions are on.','Waypoint. Continue straight to the information desk.']){
  assert.ok(Buffer.from(prompts[line],'base64').length>1000)
 }
})
test('room lookups and connected outdoor previews',()=>{
 const ctx={}
 vm.runInNewContext(['terrain','map','model','routes'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n')+`
 this.counts=['ICCS','Sauder','HA 098','ICCS X150'].map(q=>roomHits(q).length)
 this.lengths=['ANGU','ICCS'].map(code=>pathTo(building('loft'),structures.find(b=>b.code===code)).length)`,ctx)
 assert.deepEqual([...ctx.counts],[326,38,1,1])
 assert.ok(ctx.lengths.every(n=>n>0))
})
test('floor aliases, levels shared by lecture halls and wing labels',()=>{
 const ctx={}
 vm.runInNewContext(['terrain','map','model','routes'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n')+';this.search=roomHits;this.loc=locationLabel;this.links=roomLinks',ctx)
 for(const [query,n] of [['HA 4th floor','345'],['Sauder floor 5','491'],['B1','098'],['ICCS X1','X150'],['ICICS floor X1','X150'],['HA098','098'],['ICCS west wing level 2','201']])assert.ok(ctx.search(query).some(r=>r[1]===n),query)
 assert.match(ctx.links('ANGU','345'),/angu-345/)
 assert.match(ctx.links('ICCS','X150'),/level1.pdf/)
 assert.match(ctx.loc('ICCS','X150'),/X wing/)
})
test('campus categories, amenities and aliases',()=>{
 const ctx={}
 vm.runInNewContext(['terrain','campus','map'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n')+`
 let page='home',query='',filter='All'
 this.find=(f,q='')=>{filter=f;query=q;return campusList().map(b=>b.code)}`,ctx)
 assert.equal(ctx.find('Libraries').length,7)
 assert.equal(ctx.find('Academic').length,91)
 assert.equal(ctx.find('Research').length,27)
 assert.ok(ctx.find('All','ping pong').includes('CEME'))
 assert.ok(ctx.find('All','pool table').includes('MCML'))
 assert.ok(ctx.find('Water').includes('WLIB'))
 assert.ok(ctx.find('Washrooms','icics').includes('ICCS'))
})
