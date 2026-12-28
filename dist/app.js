const paths={
 home:'M12 2a10 10 0 1 0 .01 0M16 8l-2.5 5.5L8 16l2.5-5.5Z',
 saved:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5Z',
 settings:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0q0 5-8 13ZM9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 search:'M17 17l5 5M3 10.5a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0',
 monitor:'M3 4h18v13H3zM12 17v4M8 21h8',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 coffee:'M3 8h14v6q0 6-7 6t-7-6ZM17 9h2a3 3 0 0 1 0 6h-2M6 3v2m4-2v2m4-2v2',
 case:'M3 7h18v13H3ZM8 7V4h8v3M3 12q9 4 18 0m-9 1v3',
 info:'M12 2a10 10 0 1 0 .01 0M12 11v6m0-10v.5',
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',close:'M5 5l14 14M19 5 5 19',
 go:'M3 10 21 3l-7 18-3-8Z',lift:'M4 2h16v20H4zM9 16V8L6 11m3-3 2 3m4-3v8l-2-3m2 3 3-3',
 stairs:'M2 19h5v-5h5V9h5V4h5',check:'M4 12l5 5L20 6',
 sound:'M3 9h4l5-5v16l-5-5H3Zm13-2q4 5 0 10m3-13q6 8 0 16',
 route:'M5 6a2 2 0 1 0 .01 0M19 14a2 2 0 1 0 .01 0M7 8h10q4 0 4-3M17 16H7q-4 0-4 4',
 note:'M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4',
 right:'M9 6l6 6-6 6'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const $=s=>document.querySelector(s)
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const key='waypoint.local.v1'
let data=restore(null),volatile=false
try{data=restore(localStorage.getItem(key))}catch{volatile=true}
let prefs=data.prefs, page='home', current=places[0],mode=prefs.mode,start=0,index=0,query='', filter='All',trip=null,timer
const speech='speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
const mobile=matchMedia('(max-width: 800px)')
const scheme=matchMedia('(prefers-color-scheme:dark)')
const dialog=$('dialog')
function notify(msg){
 clearTimeout(timer)
 $('aside').textContent=msg
 timer=setTimeout(()=>$('aside').textContent='',3000)
}
function persist(msg){
 try{localStorage.setItem(key,JSON.stringify(data));volatile=false}
 catch{volatile=true}
 if(volatile||msg)notify(volatile?'Storage unavailable. Changes last until this tab closes.':msg)
}
function theme(){
 const r=document.documentElement
 r.dataset.theme=prefs.theme==='system'?(scheme.matches?'dark':'light'):prefs.theme
 r.dataset.contrast=prefs.contrast
 r.dataset.motion=prefs.motion
 r.style.fontSize=({Standard:100,Large:112.5,Largest:125})[prefs.size]+'%'
}
scheme.onchange=theme
function button(act,label,cls='',attrs=''){
 return `<button data-act="${act}" class="${cls}" ${attrs}>${label}</button>`
}
function bookmark(p){
 const on=data.saved.includes(p.id)
 return button('save:'+p.id,icon('saved'),'square star',`aria-pressed="${on}" aria-label="Save ${p.title}" title="${on?'Remove from saved':'Save destination'}"`)
}
function navigation(){
 $('nav').innerHTML=[['home','Explore'],['saved','Saved'],['settings','Settings']].map(([k,label])=>button(k,icon(k)+label,'',k===page?'aria-current="page"':'')).join('')
 $('.campus').innerHTML=icon('pin')+'UBC Vancouver'
}
function results(){
 const base=page==='saved'?data.saved.map(id=>places.find(p=>p.id===id)):filter==='Recent'?data.recent.map(id=>places.find(p=>p.id===id)):places.filter(p=>filter==='All'||p.building===filter)
 return search(base,query)
}
function cards(){
 const list=results()
 if(!list.includes(current)&&list.length)choose(list[0])
 $('#count').textContent=list.length+' destination'+(list.length===1?'':'s')
 $('#list').innerHTML=list.length?list.map(p=>`<div class="item ${p===current?'selected':''}">${button('place:'+p.id,`<span class="pic ${p.id}">${icon(p.icon)}</span><span><strong>${p.title}</strong><small>${p.building} · ${p.room}</small></span>`,'place',p===current?'aria-current="true"':'')}${bookmark(p)}</div>`).join(''):`<div class="empty">${page==='saved'&&!data.saved.length?'Save a destination with the bookmark button.':filter==='Recent'&&!data.recent.length?'Start a route to see it here.':'No matches. Try a building, room number or place name.'}<br>${button('home', 'Show all destinations','text')}</div>`
 $('#detail').innerHTML=list.length?detail():''
 $('#detail').hidden=!list.length
}
function choose(p){current=p;mode=p.onlyLift?'lift':prefs.mode;start=0}
function explore(){
 const saved=page==='saved'
 $('main').innerHTML=`<section class="hero ${saved?'short':''}"><div class="eyebrow">${icon(saved?'saved':'pin')}${saved?'Your shortcuts':'Indoor directions'}</div><h1>${saved?'Saved places':'Where to?'}</h1>
 <form role="search">${icon('search')}<input id="query" aria-label="Find a destination" placeholder="Search places" value="${esc(query)}" autocomplete="off" maxlength="90">${button('clear',icon('close'),'square','type="button" aria-label="Clear search" '+(query?'':'hidden'))}</form></section>
 ${trip?button('resume',icon('go')+'Resume · '+trip.p.title+icon('arrow'),'resume'):''}
 <div class="split"><section><div class="row"><h2>${saved?'Bookmarks':'Destinations'}</h2>${saved?'':`<select id="filter" aria-label="Filter destinations">${['All',...new Set(places.map(p=>p.building)),...(prefs.history?['Recent']:[])].map(v=>`<option value="${v}" ${v===filter?'selected':''}>${v==='All'?'All buildings':v}</option>`).join('')}</select>`}</div>
 <span id="count" role="status" class="sr"></span><div id="list"></div></section><section class="panel" id="detail"></section></div>`
 cards()
 $('#query').oninput=e=>{query=e.target.value;$('[data-act=clear]').hidden=!query;cards()}
 $('form').onsubmit=e=>{e.preventDefault();if(results().length)act('place:'+results()[0].id)}
 if($('#filter'))$('#filter').onchange=e=>{filter=e.target.value;cards()}
}
function detail(){
 const p=current,route=steps(p,mode)
 const controls=p.onlyLift?'<p>Only the elevator route is documented.</p>':`<div class="segments">${['lift','stairs'].map(v=>button('mode:'+v,icon(v)+(v==='stairs'?'Stairs':p.id==='lab'||p.id==='office'?'Elevator':'Ramp or lift'),'','aria-pressed="'+(v===mode)+'"')).join('')}</div>`
 return `<div class="row"><span class="eyebrow">Route preview</span>${bookmark(p)}</div><h2>${p.title}</h2><small>${p.building} · ${p.floor} · ${p.room}</small>
 ${p.note?`<p class="notice">${p.note}</p>`:''}
 <div class="route"><label for="from">Starting point</label><select id="from">${route.map(([name],i)=>`<option value="${i}" ${start===i?'selected':''}>${name}</option>`).join('')}</select>
 <label>Route preference</label>${controls}</div>
 ${button('start',icon('go')+'Start directions · '+(route.length-start)+' step'+(route.length-start===1?'':'s'),'primary')}
 <div class="links">${button('overview',icon('route')+'View steps','text')}${button('note',icon('note')+(data.notes[p.id]?'Edit note':'Add note'),'text')}</div>
 <small class="source">Manual guidance · <a target="_blank" rel="noopener" href="${p.source}">UBC directions ↗</a></small>`
}
function drawDetail(){
 if(page==='detail')$('main').innerHTML=button('return',icon('back')+'Destinations','text')+'<section class="panel">'+detail()+'</section>'
 else $('#detail').innerHTML=detail()
}
function modal(title,html){
 dialog.innerHTML=`<div class="row"><h2 id="caption">${title}</h2>${button('close',icon('close'),'square','aria-label="Close"')}</div>${html}`
 dialog.showModal()
}
function sequence(route,active=-1){
 return route.map(([name,desc],i)=>`<div class="step ${i===active?'now':''}"><b>${i+1}</b><span><strong>${name}</strong><small>${desc}</small></span></div>`).join('')
}
function say(text){
 if(!speech)return
 speechSynthesis.cancel()
 const u=new SpeechSynthesisUtterance(text)
 u.lang='en-CA';u.rate={Normal:1,Slow:.8,Fast:1.2}[prefs.speed]
 u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))notify('Speech unavailable. Check your device voice settings.')}
 speechSynthesis.speak(u)
}
function guide(){
 const {p,route}=trip
 const [name,desc]=route[index]
 $('main').innerHTML=`<div class="row"><h2>${p.title}</h2>${button('pause','Pause','text')}</div>
 <div class="split"><section class="panel guide"><div class="row"><span class="eyebrow">Step ${index+1} of ${route.length}</span>${speech?button('say',icon('sound'),'square','aria-label="Read step aloud"'):''}</div>
 <progress max="${route.length}" value="${index+1}"></progress>
 <h1>${name}</h1><p>${desc}</p>
 ${data.notes[p.id]?'<p class="notice">Your note · '+esc(data.notes[p.id])+'</p>':''}
 <div class="row">${button('prev',icon('back'),'square','aria-label="Previous step" '+(!index?'disabled':''))}${button('next',index===route.length-1?'I’ve arrived '+icon('check'):'Next step '+icon('arrow'),'primary')}</div>
 ${button('lost','Find a familiar landmark','text')}<small>Advance manually. Follow posted signs and check lift availability on site.</small></section>
 <section class="panel"><h2>Route overview</h2>${sequence(route,index)}</section></div>`
 if(prefs.voice)say(name+'. '+desc)
}


function setting(k,title,hint,opts){
 const control=opts?`<select data-pref="${k}" id="${k}">${opts.map(([v,label])=>`<option value="${v}" ${v===prefs[k]?'selected':''}>${label}</option>`).join('')}</select>`:`<input data-pref="${k}" role="switch" type="checkbox" id="${k}" ${prefs[k]?'checked':''}>`
 return `<div class="row field"><label for="${k}">${title}<small>${hint}</small></label>${control}</div>`
}
function settings(){
 const options=s=>s.split(' ').map(t=>[t,t])
 $('main').innerHTML=`<div class="settings"><h1>Settings</h1><p>${volatile?'Storage unavailable. Changes only last in this tab.':'Changes are saved in this browser.'}</p>
 <h2>Directions</h2><section class="panel">
 ${setting('mode','Preferred route','Applies when opening a destination. A lift or ramp may be required. ',[['lift','Avoid stairs'],['stairs','Use stairs']])}
 ${speech?setting('voice','Read steps aloud','Speak each step as you advance.')+setting('speed','Speech speed','Use the device voice.',options('Slow Normal Fast'))+button('test','Test voice','text'):'<p>This browser does not support speech.</p>'}</section>
 <h2>Appearance</h2><section class="panel">
 ${setting('theme','Theme','System follows your device.',[['system','System'],['light','Light'],['dark','Dark']])}
 ${setting('size','Text size','Scales text throughout the app.',options('Standard Large Largest'))}
 ${setting('contrast','Higher contrast','Strengthen text and outlines.')}
 ${setting('motion','Reduce motion','Disable interface transitions.')}</section>
 <h2>Privacy and data</h2><section class="panel">
 ${setting('history','Remember recent places','Turning this off clears recent destinations.')}
 <p>No GPS or account required. Bookmarks and personal notes stay in this browser.</p>
 ${button('clearHistory','Clear recent places','text',data.recent.length?'':'disabled')}
 ${button('reset','Reset preferences','text')}
 ${button('erase','Erase all Waypoint data','text danger')}</section>
 <p>Waypoint · UBC Vancouver · Independent guide</p></div>`
}
let origin='home'
function render(){
 theme();navigation()
 if(page==='settings')settings()
 else if(page==='detail')drawDetail()
 else if(page==='guide')guide()
 else if(page==='done')$('main').innerHTML=`<section class="panel done">${icon('check')}<h1>Route complete</h1><p>${current.title} · ${current.building}</p>${button('home','Explore destinations','primary')}</section>`
 else explore()
 $('main').focus({preventScroll:true});window.scrollTo(0,0)
}
function launch(){
 const route=steps(current,mode).slice(start)
 trip={p:current,mode,start,route}
 if(prefs.history)data.recent=[current.id,...data.recent.filter(id=>id!==current.id)]
 persist()
 index=0;page='guide';render()
}
function act(action){
 const [a,value]=action.split(':')
 const p=places.find(v=>v.id===value)
 if(speech&&a!=='save')speechSynthesis.cancel()
 if(dialog.open)dialog.close()
 switch(a){
 case 'home':case 'saved':case 'settings':
   page=a;query='';filter='All';choose(places[0]);break
 case 'return':page=origin;break
 case 'clear':query='';$('#query').value='';$('[data-act=clear]').hidden=true;cards();$('#query').focus();return
 case 'place':
   choose(p);origin=page
   if(mobile.matches){page='detail';break}
   cards();$('#from').focus({preventScroll:true});return
 case 'save':{
   const old=data.saved.includes(value)
   data.saved=old?data.saved.filter(id=>id!==value):[...data.saved,value]
   persist(old?'Removed from saved':'Destination saved')
   if(page==='detail')drawDetail()
   else cards()
   return
 }
 case 'mode':mode=value;drawDetail();$('[data-act="mode:'+value+'"]').focus({preventScroll:true});return
 case 'overview':modal('Directions',sequence(steps(current,mode).slice(start)));return
 case 'note':
  modal('Personal note',`<label for="memo">${current.title} · Up to 240 characters</label><textarea id="memo" rows="4" maxlength="240" placeholder="Meeting time, seat number…">${esc(data.notes[current.id]||'')}</textarea><p>Visible only in this browser. Save an empty note to remove it.</p>${button('write','Save note','primary')}`);$('#memo').focus();return
 case 'write':{
  const t=$('#memo').value.trim()
  if(t)data.notes[current.id]=t;else delete data.notes[current.id]
  persist(t?'Note saved':'Note removed');drawDetail();return
 }
 case 'start':
  if(trip){modal('Replace paused route?',`<p>This will end your route to ${trip.p.title}.</p>${button('launch','Start new route','primary')}${button('resume','Resume paused route','text')}`);return}
  launch();return
 case 'launch':launch();return
 case 'pause':page='home';query='';filter='All';break
 case 'resume':current=trip.p;mode=trip.mode;start=trip.start;page='guide';break
 case 'prev':index=Math.max(0,index-1);break
 case 'next':if(++index===trip.route.length){trip=null;page='done'}break
 case 'say':say(trip.route[index].join('. '));return
 case 'test':say('Waypoint. Continue straight to the information desk.');return
 case 'lost':
  modal('Where are you?',`<p>Select a landmark to resume directions from there.</p>`+steps(trip.p,trip.mode).map(([name],i)=>button('jump:'+i,name+icon('right'),'jump')).join(''));return
 case 'jump':start=Number(value);launch();return
 case 'close':return
 case 'erase':case 'reset':case 'clearHistory':
  modal(a==='erase'?'Erase all local data?':a==='reset'?'Reset preferences?':'Clear recent places?',`<p>${a==='erase'?'This removes bookmarks, notes, recent places, route progress and settings.':a==='reset'?'Your bookmarks, notes and recent places will stay.':'Saved places and notes will stay.'}</p>${button('confirm:'+a,'Confirm','primary')}${button('close','Cancel','text')}`);return
 case 'confirm':
  if(value==='erase'){data=restore(null);trip=null}
  if(value==='reset')data.prefs={...defaults}
  if(value==='clearHistory')data.recent=[]
  prefs=data.prefs;persist('Updated');break
 default:return
 }
 render()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(b)act(b.dataset.act)
})
document.addEventListener('change',e=>{
 const t=e.target
 if(t.id==='from'){start=Number(t.value);drawDetail();$('#from').focus({preventScroll:true})}
 const k=t.dataset.pref
 if(!k)return
 prefs[k]=t.type==='checkbox'?t.checked:t.value
 if(!prefs.history){data.recent=[];$('[data-act=clearHistory]').disabled=true}
 if(speech)speechSynthesis.cancel()
 persist();theme()
})
render()

if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
 navigator.serviceWorker.register('./sw.js').catch(()=>notify('Offline cache unavailable. Keep this page open for directions.'))
}
