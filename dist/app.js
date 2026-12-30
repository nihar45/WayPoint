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
const synth='speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

const speech=typeof Audio!=='undefined'||synth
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
scheme.onchange=()=>{theme();updateMap()}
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
 if(page==='home'&&filter!=='Guides'&&filter!=='Recent'&&(filter!=='All'||!query.trim()))return []
 const base=page==='saved'?data.saved.map(id=>places.find(p=>p.id===id)):filter==='Recent'?data.recent.map(id=>places.find(p=>p.id===id)):places.filter(p=>filter==='All'||filter==='Guides')
 return search(base,query)
}
const photos={
 lab:['Teaching room photos','https://woodward.library.ubc.ca/spaces/teaching-spaces/'],
 mc:['Teaching room photos','https://woodward.library.ubc.ca/spaces/teaching-spaces/'],
 desk:['Library photos','https://woodward.library.ubc.ca/spaces/'],
 loft:['Loft photos · PDF','https://gss.ubc.ca/wp-content/uploads/2024/11/Venue-Rental-Guide-Booklet.pdf#page=11'],
 office:['Building information','https://facilities.ubc.ca/resources/mary-bollert-hall/']
}
function photoLink(p){
 const [label,url]=photos[p.id]
 return `<a class="photos" href="${url}" target="_blank" rel="noopener">${label} ↗</a>`
}
const sketches={
 lab:'<path fill="#d69a72" d="M11 12h30v23H11z"/><path d="M8 9h30v22H8zM9 26h29M17 38h13m-8-7-1 7m5-7 1 7M14 22l6-6 5 3 6-6M27 13h4v4"/>',
 mc:'<path fill="#d2b173" d="M6 17q10-3 19 4 9-7 19-5v21q-9-1-19 4-8-4-19-3Z"/><path d="M4 13q10-2 20 4 9-6 20-4v21q-12-2-20 4-8-5-20-4Zm20 4v21m-15-19q6 0 10 3m-10 3q6 0 10 3m10-6 9-3m-9 9 9-3"/>',
 loft:'<path fill="#8caa97" d="M10 22h26q0 17-12 17T10 22Z"/><path d="M7 18h27q0 18-14 18T7 18Zm27 3q9-3 7 4-1 5-9 5M6 39h32M16 14c-5-5 4-5 1-10m7 10c-4-4 4-5 1-9"/>',
 office:'<path fill="#af9baf" d="M9 19h32v22H9z"/><path d="M6 15h35v23H6zM17 15V9h13v6M7 21l16 5 17-5M21 25h5v5h-5zM10 33h6"/>',
 desk:'<path fill="#e3ab73" d="M9 33q2-16 16-16t16 16Z"/><path d="M7 30q1-16 16-16t16 16ZM4 35h38M20 9h6m-3 0v5m-10 11q2-5 7-6M5 13 2 10m39 3 3-3"/>'
}
function sketch(id){return `<svg viewBox="0 0 48 48" class="sketch" aria-hidden="true">${sketches[id]}</svg>`}
function mapPanel(){
 return `<section class="atlas" aria-label="Campus map">
 <div class="viewport">
 <canvas tabindex="0" aria-label="Campus buildings. Drag or use arrow keys to pan. Plus and minus to zoom." id="terrain"></canvas>
 <button id="north" title="Point north" aria-label="Point north"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#bb5438" stroke="none" d="M12 1 6 14l6-3 6 3Z"/><path d="M6 14l6-3 6 3-6 9Z" fill="currentColor"/></svg></button>
 <div class="tools"><button id="tilt" title="Switch map view">2D</button><button id="rotate" aria-label="Rotate map" title="Rotate map">↻</button></div>
 <div class="tools zoom"><button id="plus" aria-label="Zoom in">+</button><button id="minus" aria-label="Zoom out">−</button></div>
 <button id="recenter" hidden aria-label="Follow location" title="Follow location">◎</button>
 </div>
 <div class="caption"><div><strong id="mapTitle"></strong><small id="mapMeta"></small></div>
 <div class="row"><button id="resetMap">Overview</button>
 <button id="track">${icon('go')}<span>Locate me</span></button></div></div>
 <div id="facilities"></div><div id="roomInfo"></div><div id="trail" hidden><small id="trailText"></small>${speech?'<div class="voiceBar"><button id="readTrail" data-act="readTrail">Read path</button>'+voiceButtons()+'</div>':''}<small>2016 path data · Entrances, crossings and step-free access unverified. <a href="https://maps.ubc.ca/" target="_blank" rel="noopener">UBC Wayfinding ↗</a></small></div><small id="mapStatus" role="status"></small>
 <details class="credit"><summary>Map data & location</summary>Approximate building outlines and heights from <a href="https://github.com/UBCGeodata/ubc-geospatial-opendata" target="_blank" rel="noopener">UBC Geodata</a>. Paths date to 2016. This map shows buildings, not accessible routes or entrances. Locate me uses your device position on this screen only. The circle shows estimated accuracy. Position may drift indoors. No location history is stored.</details></section>`
}
function buildingMatches(){return campusList()}
function showPreview(){
 $('main').innerHTML=button('return',icon('back')+'Destinations','text')+'<div class="split explorer preview">'+mapPanel()+'<section id="detail" class="panel">'+detail()+'</section></div>'
 focusBuilding(building(current.id));mountMap()
}


function cards(){
 if($('#roomInfo'))$('#roomInfo').textContent=''

 const list=results(),extra=buildingMatches(),matches=page==='home'&&filter==='All'?roomHits(query):[]
 if(!list.includes(current)&&list.length)choose(list[0])
 $('#count').textContent=(list.length+extra.length)+' destination'+(list.length+extra.length===1?'':'s')
 $('#list').innerHTML=list.length?list.map(p=>`<div class="item">${button('place:'+p.id,`<span class="pic ${p.id}">${sketch(p.id)}</span><span><strong>${p.title}</strong><small>${p.building} · ${p.room}</small></span>`,'place')}${bookmark(p)}</div>`).join(''):extra.length||matches.length?'':`<div class="empty">${page==='saved'&&!data.saved.length?'Save a destination with the bookmark button.':filter==='Recent'&&!data.recent.length?'Start a route to see it here.':'No matching records. Amenity coverage is partial. Try another building or clear the filter.'}<br>${button('home', 'Show all destinations','text')}</div>`
 if(matches.length)$('#list').insertAdjacentHTML('afterbegin',directory(matches))
 $('#count').textContent=matches.length+' rooms, '+list.length+' guides, '+extra.length+' buildings'
 if(extra.length)$('#list').insertAdjacentHTML('beforeend',campusDirectory(extra))
 if(page==='home'){
  document.querySelectorAll('[data-act^="scope:"]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.act==='scope:'+filter))
  updateMap()
 }

}
function choose(p){current=p;mode=p.onlyLift?'lift':prefs.mode;start=0}
function explore(){
 const saved=page==='saved'
 $('main').innerHTML=`<section class="hero ${saved?'short':''}"><div class="eyebrow">${saved?'Your shortcuts':'Campus guide'}</div><h1>${saved?'Saved places':'Where to?'}</h1>
 <form role="search">${icon('search')}<input id="query" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="matches" aria-label="Find a destination" placeholder="Room, building, food or amenity" value="${esc(query)}" autocomplete="off" maxlength="90">${button('clear',icon('close'),'square','type="button" aria-label="Clear search" '+(query?'':'hidden'))}<div id="matches" role="listbox" aria-label="Top matches" hidden></div></form></section>
 ${trip?button('resume',icon('go')+'Resume · '+trip.p.title+icon('arrow'),'resume'):''}
 <div class="split explorer">${mapPanel()}<section class="directory"><div class="row"><h2>${saved?'Bookmarks':'Destinations'}</h2>${saved?'':`<select id="filter" aria-label="Filter destinations">${[...modes,...(prefs.history?['Recent']:[])].map(v=>`<option value="${v}" ${v===filter?'selected':''}>${v==='All'?'All buildings':v}</option>`).join('')}</select>`}</div>
 ${saved?'':'<div class="browse scopes">'+modes.slice(1,7).map(m=>button("scope:"+m,m)).join("")+'</div><div class="browse">'+button('lookup:All rooms','Browse rooms')+'<select aria-label="Browse floor" id="floorPick"><option value="">All floors</option>'+['B1','0','1','2','3','4','5','6','7','8'].map(v=>'<option value="'+v+'">Floor '+v+'</option>').join('')+'</select>'+'</div>'}<span id="count"  role="status" class="sr"></span><div id="list"></div></section></div>`
 mountMap();cards()
 if($('#floorPick'))$('#floorPick').onchange=e=>{
  const base=/^(ICCS|ICICS|SAUDER|ANGU|HA)\b/i.exec(query)?.[0]||''
  query=(base+(e.target.value?' floor '+e.target.value:'')).trim()
  $('#query').value=query;filter='All';$('#filter').value=filter;$('[data-act=clear]').hidden=!query;cards()
 }
 $('#query').oninput=e=>{if(page==='home'&&filter!=='All'&&/^(ICCS|ICICS|HA |Sauder|ANGU|X?\d)/i.test(e.target.value)){filter='All';$('#filter').value='All'}if($('#floorPick'))$('#floorPick').value='';query=e.target.value;$('[data-act=clear]').hidden=!query;cards()}
 attachSearch()
 if($('#filter'))$('#filter').onchange=e=>{filter=e.target.value;if(filter==='Food')countUse('food');overview();cards()}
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
 <small class="source">${photoLink(p)} · <a target="_blank" rel="noopener" href="${p.source}">UBC directions ↗</a></small>`
}
function drawDetail(){
 $('#detail').innerHTML=detail()
}
function modal(title,html){
 dialog.innerHTML=`<div class="row"><h2 id="caption">${title}</h2>${button('close',icon('close'),'square','aria-label="Close"')}</div>${html}`
 dialog.showModal()
}
function sequence(route,active=-1){
 return route.map(([name,desc],i)=>`<div class="step ${i===active?'now':''}"><b>${i+1}</b><span><strong>${name}</strong><small>${desc}</small></span></div>`).join('')
}
let utterance,player,failedVoice=false
function silence(){
 utterance=null
 if(synth)speechSynthesis.cancel()
 if(player){player.pause();player=null}
}
function say(text,short=text){
 if(!speech)return
 silence()
 const rate={Normal:1,Slow:.8,Fast:1.2}[prefs.speed]
 function fallback(){
  if(!prompts[short]||typeof Audio==='undefined')return notify('Device speech unavailable. Directions are shown on screen.')
  const a=player=new Audio('data:audio/mpeg;base64,'+prompts[short])
  a.playbackRate=rate
  a.play().catch(()=>{if(a===player)notify('Audio unavailable. Check media permissions and volume.')})
 }
 if(!synth||failedVoice)return fallback()
 const u=utterance=new SpeechSynthesisUtterance(text)
 u.lang='en-CA';u.rate=rate
 u.onerror=e=>{
  if(u!==utterance||['interrupted','canceled'].includes(e.error))return
  failedVoice=true;fallback()
 }
 speechSynthesis.resume()
 speechSynthesis.speak(u)
}
function guide(){
 const {p,route}=trip
 const [name,desc]=route[index]
 $('main').innerHTML=`<div class="row"><h2>${p.title}</h2>${button('pause','Pause','text')}</div>
 <div class="split"><section class="panel guide"><div class="row"><span class="eyebrow">Step ${index+1} of ${route.length}</span>${speech?button('say',icon('sound'),'square','aria-label="Read step aloud"'):''}</div>
 <div class="voiceBar">${voiceButtons()}</div>
 <progress max="${route.length}" value="${index+1}"></progress>
 <div aria-live="polite" aria-atomic="true"><h1>${name}</h1><p>${desc}</p></div>
 ${data.notes[p.id]?'<p class="notice">Your note · '+esc(data.notes[p.id])+'</p>':''}
 <div class="row">${button('prev',icon('back'),'square','aria-label="Previous step" '+(!index?'disabled':''))}${button('next',index===route.length-1?'I’ve arrived '+icon('check'):'Next step '+icon('arrow'),'primary')}</div>
 ${button('lost','Find a familiar landmark','text')}<small>Advance manually. Follow posted signs and check lift availability on site.</small><p class="guideLink">${photoLink(p)}</p></section>
 <section class="panel"><h2>Route overview</h2>${sequence(route,index)}</section></div>`
 if(prefs.voice)say('Step '+(index+1)+' of '+route.length+'. '+name+'. '+desc,desc)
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
 ${speech?setting('voice','Read steps aloud','Hear outdoor path previews, indoor steps and arrival. Your device may use an online voice.')+setting('speed','Speech speed','Device voice or offline recording.',options('Slow Normal Fast'))+button('test','Test voice','text'):'<p>This browser does not support speech.</p>'}</section>
 <h2>Appearance</h2><section class="panel">
 ${setting('theme','Theme','System follows your device.',[['system','System'],['light','Light'],['dark','Dark']])}
 ${setting('size','Text size','Scales text throughout the app.',options('Standard Large Largest'))}
 ${setting('contrast','Higher contrast','Strengthen text and outlines.')}
 ${setting('motion','Reduce motion','Disable interface transitions.')}</section>
 <h2>Use as an app</h2><section class="panel">${installed()?'<p>Running in app mode.</p>':button('install','Install Waypoint','primary')+'<p>Open directly from your home screen. Offline access starts once the campus files are cached.</p>'}</section>
 <h2>Privacy and data</h2><section class="panel">
 ${button('privacy','Privacy notice & terms','text')}
 <div class="row field"><label for="metrics">Count usage on this device<small>Optional. Turning this off deletes the counts.</small></label><input type="checkbox" role="switch" id="metrics" ${usage?'checked':''}></div>
 <small id="totals">${usageText()}</small>
 ${setting('history','Remember recent places','Turning this off clears recent destinations.')}
 <p>Location is optional and never saved. Bookmarks and personal notes stay in this browser.</p>
 ${button('clearHistory','Clear recent places','text',data.recent.length?'':'disabled')}
 ${button('reset','Reset preferences','text')}
 ${button('erase','Erase all Waypoint data','text danger')}</section>
 <p>Waypoint · UBC Vancouver · Independent guide</p></div>`
}
let origin='home'
function render(){
 if(campus.canvas){
  campus.observer.disconnect()
  campus.canvas=null
  if(!['home','saved','detail'].includes(page))stopLocation()
 }
 theme();navigation()
 if(page==='settings')settings()
 else if(page==='detail')showPreview()
 else if(page==='guide')guide()
 else if(page==='done')$('main').innerHTML=`<section class="panel done">${icon('check')}<h1>Route complete</h1><p>${current.title} · ${current.building}</p>${button('home','Explore destinations','primary')}</section>`
 else explore()
 $('main').focus({preventScroll:true});window.scrollTo(0,0)
}
function launch(){
 countUse('guides')
 const route=steps(current,mode).slice(start)
 trip={p:current,mode,start,route}
 if(prefs.history)data.recent=[current.id,...data.recent.filter(id=>id!==current.id)]
 persist()
 index=0;page='guide';render()
}
function act(action){
 const [a,value]=action.split(':')
 const p=places.find(v=>v.id===value)
 if(speech&&a!=='save')silence()
 if(dialog.open)dialog.close()
 switch(a){
 case 'home':case 'saved':case 'settings':
   if(page==='room'){history.replaceState(null,'',location.pathname+location.search);document.title='Waypoint · UBC Vancouver'}
   page=a;query='';filter='All';overview();choose(places[0]);break
 case 'return':page=origin;break
 case 'clear':if($('#floorPick'))$('#floorPick').value='';query='';$('#query').value='';$('[data-act=clear]').hidden=true;cards();$('#query').focus();return
 case 'scope':
   filter=filter===value?'All':value;if(filter==='Food')countUse('food');query='';overview();render();return
 case 'lookup':
   filter='All';query=value;overview();render();$('.roomIndex')?.scrollIntoView({block:'nearest'});return
 case 'room':
   history.pushState({room:true},'', '#room/'+value);openRoom(value);return
 case 'roomBack':
   if(history.state?.room){history.back();return}
   history.replaceState(null,'',location.pathname+location.search);page='home';document.title='Waypoint · UBC Vancouver';break
 case 'roomMap':
   history.replaceState(null,'',location.pathname+location.search);page='home';document.title='Waypoint · UBC Vancouver';render()
   focusBuilding(structures.find(b=>b.code===value));$('.atlas').scrollIntoView({block:'center'});return
 case 'building':
   focusBuilding(structures[Number(value)]);$('#query').blur();$('#facilities').scrollIntoView({block:'center'});return
 case 'place':
   choose(p);origin=page
   page='detail';break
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
 case 'next':if(++index===trip.route.length){trip=null;page='done';if(prefs.voice)say('Route complete. '+current.title,'Route complete.')}break
 case 'muteNow':return
 case 'toggleVoice':
  prefs.voice=!prefs.voice;persist()
  document.querySelectorAll('[data-act="toggleVoice"]').forEach(el=>{
   el.textContent=prefs.voice?'Voice on':'Voice off'
   el.setAttribute('aria-pressed',String(prefs.voice))
  })
  if(!prefs.voice)return
  if(page==='guide'){act('say');return}
  if(currentPath())act('readTrail')
  else say('Spoken directions are on.')
  return
 case 'readTrail':if(currentPath())say(pathSummary(campus.selected,currentPath()));return
 case 'say':say('Step '+(index+1)+' of '+trip.route.length+'. '+trip.route[index].join('. '),trip.route[index][1]);return
 case 'test':say('Waypoint. Continue straight to the information desk.');return
 case 'lost':
  modal('Where are you?',`<p>Select a landmark to resume directions from there.</p>`+steps(trip.p,trip.mode).map(([name],i)=>button('jump:'+i,name+icon('right'),'jump')).join(''));return
 case 'jump':start=Number(value);launch();return
 case 'install':installApp();return
 case 'privacy':privacyDialog(false);return
 case 'close':return
 case 'erase':case 'reset':case 'clearHistory':
  modal(a==='erase'?'Erase all local data?':a==='reset'?'Reset preferences?':'Clear recent places?',`<p>${a==='erase'?'This removes bookmarks, notes, recent places, route progress, settings, usage counts and first-visit choices.':a==='reset'?'Your bookmarks, notes and recent places will stay.':'Saved places and notes will stay.'}</p>${button('confirm:'+a,'Confirm','primary')}${button('close','Cancel','text')}`);return
 case 'confirm':
  if(value==='erase'){
   data=restore(null);prefs=data.prefs;trip=null;usage=null;accepted=false
   try{[key,usageKey,termsKey].forEach(k=>localStorage.removeItem(k))}catch{}
   page='home';filter='All';query='';overview();render();privacyDialog(true);return
  }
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
 if(t.id==='metrics'){setUsage(t.checked);$('#totals').textContent=usageText();return}
 if(t.id==='from'){start=Number(t.value);drawDetail();$('#from').focus({preventScroll:true})}
 const k=t.dataset.pref
 if(!k)return
 prefs[k]=t.type==='checkbox'?t.checked:t.value
 if(!prefs.history){data.recent=[];$('[data-act=clearHistory]').disabled=true}
 if(speech)silence()
 persist();theme();if(k==='voice'&&prefs.voice)say('Spoken directions are on.')
})
function voiceButtons(){
 if(!speech)return ''
 return button('toggleVoice',prefs.voice?'Voice on':'Voice off','','aria-pressed="'+prefs.voice+'"')+button('muteNow','Stop audio')
}
const usageKey='waypoint.counts.v1',termsKey='waypoint.terms.v1'
const counters={browser:'browser opens',app:'app opens',food:'food filters',rooms:'room views',paths:'path previews',guides:'guide starts'}
let usage=null,accepted=false,installPrompt
try{
 accepted=localStorage.getItem(termsKey)==='yes'||(localStorage.getItem(termsKey)===null&&!!localStorage.getItem(key))
 const raw=JSON.parse(localStorage.getItem(usageKey))
 if(accepted&&raw&&typeof raw==='object')usage=Object.fromEntries(Object.keys(counters).map(k=>[k,Number.isSafeInteger(raw[k])&&raw[k]>0?raw[k]:0]))
}catch{}
function usageText(){
 return usage?Object.entries(counters).map(([k,v])=>(usage[k]||0)+' '+v).join(' · '):'No usage counts saved.'
}
function setUsage(on){
 usage=on?usage||{}:null
 try{
  if(on)localStorage.setItem(usageKey,JSON.stringify(usage))
  else localStorage.removeItem(usageKey)
 }catch{notify('Browser storage unavailable. Changes only apply in this tab.')}
}
function countUse(k){
 if(!accepted||!usage)return
 usage[k]=(usage[k]||0)+1
 setUsage(true)
}
window.addEventListener('storage',e=>{
 if(!e.key||e.key===usageKey&&!e.newValue){
  usage=null
  if($('#metrics')){$('#metrics').checked=false;$('#totals').textContent=usageText()}
 }
})
function privacyDialog(first){
 dialog.innerHTML='<div class="eyebrow">Waypoint · UBC Vancouver</div><h2 id="caption">Privacy & terms</h2>'+
 '<p>Settings, saved places, notes and optional recent places stay in this browser. Locate me uses your position while the map is open. Waypoint never saves your coordinates.</p>'+
 '<p>Optional counts cover app and browser opens, room views, food filters and route use. They stay here and exclude search text and browsing history. Turn off counting in Settings to delete them.</p>'+
 '<details><summary>Hosting, audio and links</summary><p>The host may log web requests. Device speech may send directions to your voice provider. Booking and dining links open external sites with their own policies.</p></details>'+
 '<p>Use this independent guide for planning. Paths date to 2016. Verify access, signs and closures on site. Waypoint cannot guarantee step-free routes or room availability.</p>'+
 (first?'<label class="choice"><input type="checkbox" id="agree">I’ve read the privacy notice and agree to the terms.</label><label class="choice"><input type="checkbox" id="opt">Count usage on this device (optional)</label><button class="primary" id="accept" disabled>Explore campus</button>':button('close','Done','primary'))
 dialog.oncancel=first?e=>e.preventDefault():null
 if(first){
  $('#agree').onchange=e=>{$('#accept').disabled=!e.target.checked}
  $('#accept').onclick=()=>{
   if(!$('#agree').checked)return
   accepted=true
   try{localStorage.setItem(termsKey,'yes')}catch{}
   setUsage($('#opt').checked)
   countUse(installed()?'app':'browser')
   dialog.oncancel=null;dialog.close();$('main').focus()
  }
 }
 dialog.showModal()
}
function installed(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
window.addEventListener('appinstalled',()=>{installPrompt=null;notify('Waypoint installed')})
async function installApp(){
 if(installPrompt){
  const prompt=installPrompt;installPrompt=null
  try{await prompt.prompt();return}catch{}
 }
 modal('Install Waypoint','<p><strong>iPhone or iPad</strong><br>In Safari, tap Share, then Add to Home Screen. Enable Open as Web App if offered and tap Add.</p><p><strong>Android</strong><br>In Chrome, open the menu, choose Add to Home screen, then Install.</p><p><strong>Desktop</strong><br>Use the install option in your browser’s address bar or menu if available.</p>')
}

render();syncRoom()
if(typeof dialog.showModal==='function'&&!accepted)privacyDialog(true)
else if(accepted)countUse(installed()?'app':'browser')

if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
 navigator.serviceWorker.register('./sw.js').catch(()=>notify('Offline cache unavailable. Keep this page open for directions.'))
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  if(campus.watch!==null)stopLocation('Tracking stopped while hidden. Tap Locate me to resume.')
  if(speech)silence()
 }
})
window.addEventListener('pagehide',()=>stopLocation())
