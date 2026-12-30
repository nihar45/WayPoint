function rankMatches(q,items){
 const word=plain(q)
 function score(it){
  return Math.min(...it.keys.filter(Boolean).map(v=>{
   const key=plain(v)
   return key===word?0:key.startsWith(word)?1:v.split(/\s+/).some(t=>plain(t).startsWith(word))?2:key.includes(word)?3:4
  }))
 }
 return items.map(item=>({...item,score:score(item)})).sort((a,b)=>a.score-b.score||a.label.localeCompare(b.label,undefined,{numeric:true}))
}
function suggestions(){
 if(!query.trim())return []
 const rows=page==='home'&&filter==='All'?roomHits(query):[]
 return rankMatches(query,[
 ...results().map(p=>({act:'place:'+p.id,label:p.title,hint:p.building+' · '+p.room,keys:[p.title,p.room]})),
 ...buildingMatches().map(b=>({act:'building:'+structures.indexOf(b),label:foodNames(b).join(' · ')||b.name,hint:b.code+' · '+(foodNames(b).length?b.name:b.address),keys:[b.code,b.name,b.address,...foodNames(b)]})),
 ...rows.map(([c,n])=>({act:'room:'+c+'-'+n,label:c+' '+n,hint:locationLabel(c,n),keys:[c+' '+n,n,c==='ANGU'?'HA '+n:'']}))
 ]).slice(0,8)
}
function attachSearch(){
 const input=$('#query'),form=$('form'),box=$('#matches')
 let options=[],i=-1
 function close(){
  box.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');i=-1
 }
 function highlight(j){
  i=j
  Array.from(box.children).forEach((el,k)=>el.setAttribute('aria-selected',i===k))
  if(i<0)return
  input.setAttribute('aria-activedescendant','opt'+i)
  box.children[i].scrollIntoView({block:'nearest'})
 }
 function open(){
  close();options=suggestions()
  if(!options.length)return
  box.innerHTML=options.map((v,j)=>`<div role="option" id="opt${j}" data-index="${j}"><strong>${esc(v.label)}</strong><small>${esc(v.hint)}</small></div>`).join('')
  box.hidden=false;input.setAttribute('aria-expanded','true')
 }
 function pick(j){
  const item=options[j];close()
  if(item){input.blur();act(item.act)}
 }
 input.addEventListener('input',open)
 input.addEventListener('focus',open)
 input.onclick=open
 input.onblur=close
 box.onmousedown=e=>e.preventDefault()
 box.onclick=e=>{const item=e.target.closest('[data-index]');if(item)pick(+item.dataset.index)}
 input.onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Escape'){close();return}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  if(box.hidden)open()
  if(options.length)highlight(e.key==='ArrowDown'?(i+1)%options.length:i<=0?options.length-1:i-1)
 }
 form.onsubmit=e=>{e.preventDefault();if(box.hidden)open();pick(i<0?0:i)}
}
document.addEventListener('keydown',e=>{
 if(e.target.closest('input,textarea,select,dialog')||e.altKey||e.metaKey||e.ctrlKey)return
 const list=e.target.closest('#list')
 if(list&&['ArrowUp','ArrowDown','Home','End'].includes(e.key)){
  const items=[...list.querySelectorAll('.jump,.place')]
  if(!items.length)return
  const i=items.indexOf(e.target)
  e.preventDefault()
  items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
 }
})
function bookingInfo(c,d){
 if(c==='ANGU')return '<section><h2>Room booking</h2><p>Check eligibility and availability for this room with Sauder.</p><a href="https://booking.sauder.ubc.ca/" target="_blank" rel="noopener">Sauder room bookings ↗</a></section>'
 if(!d)return ''
 return '<section><h2>Group booking</h2><p>Authorized representatives of eligible student groups can request teaching space. Confirm room availability with UBC.</p><a href="https://students.ubc.ca/campus-life/organizing-campus-events/booking-general-teaching-space-campus/" target="_blank" rel="noopener">UBC booking steps & eligibility ↗</a></section>'
}
function openRoom(id){
 const pair=rooms.find(([c,n])=>c+'-'+n===id)
 if(!pair)return
 const [c,n]=pair,d=spaces[id],b=structures.find(x=>x.code===c)
 const title=c+' '+n
 document.title=title+' · Waypoint'
 page='room';countUse('rooms')
 if(campus.canvas){campus.observer?.disconnect();campus.canvas=null;stopLocation()}
 navigation();theme()
 const features=d?d.features.map(i=>facilitiesIndex[i]):[]
 const group=(title,items)=>items.length?'<section><h2>'+title+'</h2><ul>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>':''
 const access=x=>/wheelchair|door opener|assistive/i.test(x)
 const av=x=>/display|microphone|camera|computer|HDMI|USB|presentation|projector|monitor|media capture|content capable/i.test(x)
 $('main').innerHTML=`<div class="roomPage">
 ${button('roomBack',icon('back')+'Back to search','text')}
 <article><div class="eyebrow">${esc(b.name)}</div><h1>${title}</h1>
 <p>${esc(locationLabel(c,n))}</p><p>${esc(b.address)}</p>
 ${d?'<p class="seats">'+d.cap+' seats</p>':''}
 ${button('roomMap:'+c,icon('pin')+'Show building on map','primary')}</article>
 ${d?group('Room setup',features.filter(x=>!access(x)&&!av(x)))+group('Accessibility',features.filter(access))+group('Technology',features.filter(av))+
 '<small>UBC Learning Spaces snapshot · 29 Dec 2026. Equipment availability may change.</small><p><a href="'+d.url+'" target="_blank" rel="noopener">Original listing and photos ↗</a></p>':
 '<section><h2>Room information</h2><p>'+ (c==='ANGU'?'Floor inferred from room number. ':'')+'No verified Learning Spaces listing for this room. Capacity, equipment and accessibility are unknown.</p>'+roomLinks(c,n)+'</section>'}
 ${bookingInfo(c,d)}
 <section><h2>Building amenities</h2>${facilityDetails(b)}</section></div>`
 $('main').focus({preventScroll:true});window.scrollTo(0,0)
}
function syncRoom(){
 const id=location.hash.slice(6)
 if(location.hash.startsWith('#room/')&&rooms.some(v=>v.join('-')===id))openRoom(id)
 else if(page==='room'){page='home';document.title='Waypoint · UBC Vancouver';render()}
}
window.addEventListener('hashchange',syncRoom)

// Native select typeahead matches the visible label. Also accept level numbers directly.
document.addEventListener('keydown',e=>{
 if(e.target.id!=='floorPick'||e.ctrlKey||e.altKey||e.metaKey)return
 if(!/^[0-8bB]$/.test(e.key))return
 e.preventDefault()
 e.target.value=/b/i.test(e.key)?'B1':e.key
 e.target.dispatchEvent(new Event('change',{bubbles:true}))
})
