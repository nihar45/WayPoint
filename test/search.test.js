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
