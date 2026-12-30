const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const els={}
function elem(k){return els[k]||={dataset:{},style:{},setAttribute(){},removeAttribute(){},focus(){},insertAdjacentHTML(){},addEventListener(){},scrollIntoView(){}}}
const ctx={window:{addEventListener(){},scrollTo(){}},document:{documentElement:elem('html'),querySelector:elem,querySelectorAll:()=>[],addEventListener(){}},matchMedia:()=>({}),ResizeObserver:class{observe(){} disconnect(){}},navigator:{},location:{hash:''}}
vm.runInNewContext(['terrain','voice','campus','map','model','spaces','routes','search','app'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')+`
this.api={rooms,spaces,openRoom,roomHits,find(q){query=q;return suggestions()}}`,ctx)
const {rooms,spaces,openRoom,roomHits,find}=ctx.api
test('ranking and aliases',()=>{
 for(const [q,id] of [['HA 098','ANGU-098'],['DMP101','DMP-101'],['ICCS X150','ICCS-X150'],['BUCH B315','BUCH-B315'],['345','ANGU-345']])assert.equal(find(q)[0].act,'room:'+id)
 assert.ok(find('a').length<=8)
})
test('all indexed rooms render a distinct page',()=>{
 for(const [c,n] of rooms){
  openRoom(c+'-'+n)
  assert.ok(els.main.innerHTML.includes(c+' '+n))
 }
})
test('published capacity and floor retained',()=>{
 assert.equal(spaces['ANGU-098'].cap,260)
 assert.equal(spaces['HENN-301'].f,'2')
 for(const r of Object.values(spaces))assert.ok(r.cap>0&&r.url.startsWith('https://learningspaces.ubc.ca/classrooms/'))
})
test('keyboard actions move and dismiss results',()=>{
 vm.runInNewContext("page='home';render()",ctx)
 const input=elem('#query'),box=elem('#matches')
 input.oninput({target:{value:'dmp'}})
 input.onclick()
 box.children=Array.from({length:8},(_,i)=>elem('#opt'+i))
 let active
 input.setAttribute=(key,val)=>{if(key==='aria-activedescendant')active=val}
 const key=k=>input.onkeydown({key:k,preventDefault(){}})
 key('ArrowDown');assert.equal(active,'opt0')
 key('ArrowDown');assert.equal(active,'opt1')
 key('ArrowUp');assert.equal(active,'opt0')
 key('Escape');assert.equal(box.hidden,true)
})

const run=code=>vm.runInNewContext(code,ctx)
test('campus directory and food search cover all mapped outlets',()=>{
 run("page='home';filter='All'")
 assert.equal(roomHits('All rooms').length,rooms.length)
 assert.equal(run("dining.length"),9)
 assert.equal(run("dining.every(([c])=>structures.some(b=>b.code===c))"),true)
 assert.match(find('blue chip')[0].label,/Blue Chip/)
 assert.match(find('starbucks')[0].label,/Starbucks/)
 assert.equal(run("filter='Food';query='';campusList().length"),8)
 run("filter='All'")
})
test('booking referrals distinguish library, classroom, Sauder and unverified rooms',()=>{
 assert.match(run("facilityDetails({code:'KLIB'})"),/koerner_group_study/)
 assert.match(run("bookingInfo('ANGU')"),/booking.sauder/)
 assert.match(run("bookingInfo('DMP',spaces['DMP-101'])"),/students.ubc/)
 assert.equal(run("bookingInfo('ICCS',null)"),'')
})
test('outdoor guidance uses map coordinates and speaks once per destination',()=>{
 assert.match(run("pathSummary({name:'Nest'},{length:34,points:[[0,0],[0,-34]]})"),/34 metres.*north\./)
 run("this.spoken=[];this.oldSay=say;this.oldPath=currentPath;say=t=>spoken.push(t);currentPath=()=>({length:50,points:[[0,0],[50,0]]});campus.selected=structures[0];prefs.voice=false;routeControls()")
 assert.equal(ctx.spoken.length,0)
 run("prefs.voice=true;campus.selected=structures[1];routeControls();routeControls()")
 assert.equal(ctx.spoken.length,1)
 assert.match(ctx.spoken[0],/east\./)
 run("say=oldSay;currentPath=oldPath;prefs.voice=false;campus.selected=null;routeControls()")
})
test('first visit requires agreement, usage stays off until enabled and clears on opt out',()=>{
 const store=new Map()
 ctx.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 elem('dialog').showModal=()=>{}
 elem('dialog').close=()=>{}
 run("privacyDialog(true)")
 elem('#accept').onclick()
 assert.equal(store.size,0)
 elem('#agree').checked=true
 elem('#accept').onclick()
 assert.equal(store.get('waypoint.terms.v1'),'yes')
 assert.equal(store.has('waypoint.counts.v1'),false)
 run("setUsage(true);countUse('rooms')")
 assert.deepEqual(JSON.parse(store.get('waypoint.counts.v1')),{rooms:1})
 run("setUsage(false);countUse('rooms')")
 assert.equal(store.has('waypoint.counts.v1'),false)
})
test('manifest icons and offline shell exist',()=>{
 const manifest=JSON.parse(fs.readFileSync('dist/manifest.webmanifest'))
 assert.equal(manifest.display,'standalone')
 for(const icon of manifest.icons){
  const bytes=fs.readFileSync('dist/'+icon.src)
  assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),icon.sizes)
 }
 for(const [,file] of fs.readFileSync('dist/sw.js','utf8').matchAll(/'\.\/([^']*)'/g))assert.ok(fs.existsSync('dist/'+file))
})
