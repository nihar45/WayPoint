const iccs=["001","002","004","005","008","011","014","015","016","021","025","027","029","031","033","039","042","043","045","046","047","048","049","051","052","061","061A","061B","061C","061D","062","064","065","067","073","075","077","079","081","083","085","087","088","089","091","092","093","096","103","104","105","106","106A","107","108","109","111","113","115","117","119","121","123","125","127","129","131","133","135","137","139","141","143","144","145","146","151","155","161","162","163","164","165","167","169","171","173","175","177","179","181","183","185","187","188","189","191","193","201","201A","201B","201C","201D","201F","201G","202","204","206","208","211","211A","212","215","216","217","219","221","223","225","226","227","228","229","231","232","233","234","235","237","238","239","241","243","245","246","247","249","251","253","255","261","262","262A","263","265","267","269","271","272","273","275","276","277","278","279","281","283","285","288","289","289A","289B","289C","301","303","304","305","306","306A","307","308","309","311","313","315","317","319","321","323","325","327","329","331","333","335","337","339","341","342","343","345","347","348","351","353","355","357","359","361","362","363","365","367","369","371","373","375","377","379","381","383","385","387","388","389","391","393","X001","X003","X009","X009A","X010","X015","X024","X024A","X027","X028","X034","X035","X039","X040","X050","X051","X060","X139","X140","X150","X165","X209","X210","X220","X221","X224","X226","X227","X237","X239","X240","X241","X250","X251","X260","X309","X310","X315","X321","X327","X330","X334","X337","X339","X340","X341","X350","X351","X360","X400","X409","X410","X415","X421","X427","X432","X435","X440","X450","X452","X460","X468","X508","X509","X510","X515","X518","X521","X527","X530","X535","X540","X550","X552","X560","X568","X635","X640","X650","X652","X660","X702","X702A","X704","X704A","X704B","X709","X710","X710A","X711","X715","X717","X717A","X717B","X718","X724","X725","X725A","X725B","X727","X727A","X727B","X727C","X835","X836","X840","X850","X860","X860A"]
const angus='092 093 094 095 096 098 122A 132 133 232 234 235 237 241 243 254 291 293 295 332 343 345 350 432 434 435 437 451 491 491A 491B 491C 492 492A 492B 492C'.split(' ')
const classroom='039 098 232 235 237 241 254 332 339 343 345 350 432 434 435 437 491'.split(' ')
const rooms=[...iccs.map(n=>['ICCS',n]),...[...new Set([...angus,...classroom])].sort().map(n=>['ANGU',n])]
const teaching=typeof spaces==='undefined'?{}:spaces
for(const {c,n} of Object.values(teaching))if(!rooms.some(r=>r[0]===c&&r[1]===n))rooms.push([c,n])
function levels(c,n){
 if(teaching[c+'-'+n])return teaching[c+'-'+n].f.split(' & ')
 if(c==='ICCS')return [n.replace(/^X/,'')[0]]
 if(n[0]==='0')return ['B1']
 if(classroom.includes(n)&&+n[0]>=3)return [n[0],String(+n[0]+1)]
 return [n[0]]
}
function locationLabel(c,n){
 const f=levels(c,n),x=n.startsWith('X')
 return (c!=='ANGU'&&c!=='ICCS'?teaching[c+'-'+n].name:c==='ICCS'?'ICICS · '+(x?'X wing':'West wing'):'Sauder · Henry Angus')+' · '+(f.length>1?'Floors ':'Floor ')+f.join(' & ')+(x?' (X'+f[0]+')':'')
}
function roomHits(q){
 const all=/^all rooms$/i.test(q.trim())
 let s=(all?'':q).toUpperCase().replace(/[-#,.]/g,' ').replace(/\b(FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH)\b/g,w=>String(' FIRST SECOND THIRD FOURTH FIFTH SIXTH SEVENTH EIGHTH'.split(' ').indexOf(w))).replace(/BASEMENT/g,'FLOOR B1').replace(/\b(ICICS|ICCS|ANGU|HA|SAUDER|ROOM)(?=[X0-9])/g,'$1 ').replace(/\bROOMS?\b/g,' ').replace(/\b(\d)(?:ST|ND|RD|TH)?\s*(?:FLOOR|LEVEL|FL)\b/g,'FLOOR $1').replace(/\bB1\b(?!.*FLOOR)/g,'B1')
 let floor=''
 s=s.replace(/\b(?:FLOOR|LEVEL|FL)\s*(X?[0-8]|B1)\b/g,(_,f)=>{floor=f;return ' '})
 if(/\bB1\b/.test(s)){floor='B1';s=s.replace(/\bB1\b/,'')}
 const terms=s.replace(/\bWING\b/g,' ').trim().split(/\s+/).filter(Boolean)
 if(!all&&!floor&&!terms.length)return []
 const hits=rooms.filter(([c,n])=>{
  const x=n.startsWith('X')
  const rec=teaching[c+'-'+n]
  const id=(c+n).toUpperCase()
  if(floor&&(!levels(c,n).includes(floor.replace(/^X/,''))||floor.startsWith('X')&&!x))return false
  return terms.every(t=>{
   if(['ICCS','ICICS','CS'].includes(t))return c==='ICCS'
   if(['HA','ANGU','SAUDER','HENRY','ANGUS'].includes(t))return c==='ANGU'
   if(t==='WEST')return c==='ICCS'&&!x
   if(t==='X')return x
   return c===t||id.startsWith(t)||rec?.name.toUpperCase().split(' ').some(w=>w.startsWith(t))||n.startsWith(t)||(!x&&/^\d{2}$/.test(t)&&n==='0'+t)
  })
 })
 return hits.sort(([a,n],[b,m])=>levels(a,n)[0].replace('B1','-1')-levels(b,m)[0].replace('B1','-1')||a.localeCompare(b)||n.localeCompare(m))
}
function roomLinks(c,n){
 const direct=c==='ANGU'&&classroom.includes(n)
 const link=(url,label)=>'<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>'
 if(c==='ANGU'&&!direct)return link('https://learningspaces.ubc.ca/?s='+encodeURIComponent(c+' '+n),'Search UBC Learning Spaces')
 return (direct?link(roomLink(c,n),'UBC Learning Spaces · '+n):link('https://learningspaces.ubc.ca/?s='+encodeURIComponent(c+' '+n),'Search UBC Learning Spaces')+' · '+link(roomLink(c,n),c==='ICCS'?'Floor plan':'Sauder bookings'))
}
function directory(matches){
 let prev=''
 return '<h3>Room directory · '+matches.length+'</h3><div class="roomIndex">'+matches.map(([c,n])=>{
  const title=locationLabel(c,n)
  const head=title===prev?'':'<h4>'+title+'</h4>'
  prev=title
  return head+'<div class="roomRow">'+button('room:'+c+'-'+n,(c==='ANGU'?'HA ':c+' ')+n+icon('right'),'jump')+'</div>'
 }).join('')+'</div>'
}
function roomLink(code,n){
 if(code==='ANGU')return classroom.includes(n)?'https://learningspaces.ubc.ca/classrooms/angu-'+n+'/':'https://booking.sauder.ubc.ca/'
 const floor=n.startsWith('X')?Number(n[1]):Number(n[0])+1
 return floor===8?'https://www.cs.ubc.ca/our-department/maps':'https://www.cs.ubc.ca/sites/default/files/pages/'+(floor===3?'2010/':'')+'level'+(floor>=6?'6-7':floor)+'.pdf'
}
const nodes=new Map()
for(const line of terrain.walks){
 let last
 for(const point of line){
  const key=point.join()
  if(!nodes.has(key))nodes.set(key,{point,edges:new Map()})
  const v=nodes.get(key)
  if(last&&last!==v){
   const d=Math.hypot(point[0]-last.point[0],point[1]-last.point[1])
   last.edges.set(v,d);v.edges.set(last,d)
  }
  last=v
 }
}
function pathTo(from,to){
 let start,best=55
 for(const v of nodes.values()){
  const d=Math.hypot(v.point[0]-from.x,v.point[1]-from.y)
  if(d<best){best=d;start=v}
 }
 if(!start)return null
 const open=new Set([start]),dist=new Map([[start,0]]),parent=new Map()
 let end,closest=Infinity
 while(open.size){
  let u
  for(const v of open)if(!u||dist.get(v)<dist.get(u))u=v
  open.delete(u)
  const gap=Math.hypot(u.point[0]-to.x,u.point[1]-to.y)
  if(gap<closest){closest=gap;end=u}
  for(const [v,w] of u.edges){
   const alt=dist.get(u)+w
   if(alt<(dist.get(v)??Infinity)){dist.set(v,alt);parent.set(v,u);open.add(v)}
  }
 }
 if(closest>to.r+20)return null
 const points=[]
 for(let u=end;u;u=parent.get(u))points.push(u.point)
 return {points:points.reverse(),length:Math.round(dist.get(end))}
}
let cacheKey='',cachedPath
function currentPath(){
 const from=campus.fix,to=campus.selected
 if(!from||!to||from.accuracy>60)return null
 const key=[Math.round(from.x),Math.round(from.y),to.x,to.y].join()
 if(key!==cacheKey){cachedPath=pathTo(from,to);cacheKey=key}
 return cachedPath
}
function routeControls(){
 const b=campus.selected,box=$('#trail')
 box.hidden=!b
 if(lastSpoken&&lastSpoken!==b){silence();lastSpoken=null}
 if(!b)return
 const p=currentPath()
 const read=$('#readTrail')
 if(read){
  read.hidden=!speech
  read.disabled=!p
  if(!p&&lastSpoken){silence();lastSpoken=null}
  if(p&&lastSpoken!==b){
   lastSpoken=b
   countUse('paths')
   if(prefs.voice)say(pathSummary(b,p))
  }
 }
 $('#trailText').textContent=p?pathSummary(b,p):campus.fix?'No reliable path connection.':'Use Locate me for a path preview where available.'
}
let lastSpoken=null
function pathSummary(b,p){
 let heading=''
 const [x,y]=p.points[0]
 const next=p.points.find(([a,d])=>Math.hypot(a-x,d-y)>=12)
 if(next){
  const angle=Math.atan2(next[0]-x,y-next[1])
  heading=' The mapped path starts toward the '+['north','northeast','east','southeast','south','southwest','west','northwest'][(Math.round(angle*4/Math.PI)+8)%8]+'.'
 }
 return b.name+'. About '+p.length+' metres on mapped paths.'+heading+' Ends near the building. Check signs for entrances and step-free access.'
}
function drawTrail(ctx,project){
 const p=currentPath()
 if(!p)return
 ctx.beginPath()
 p.points.forEach(([x,y],i)=>i?ctx.lineTo(...project(x,y)):ctx.moveTo(...project(x,y)))
 ctx.lineWidth=7;ctx.strokeStyle='white';ctx.stroke()
 ctx.lineWidth=4;ctx.strokeStyle='#184ec1';ctx.stroke()
 for(const point of [p.points[0],p.points.at(-1)]){
  ctx.beginPath();ctx.arc(...project(...point),5,0,2*Math.PI);ctx.fillStyle='#184ec1';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke()
 }
}
function fitRoute(){
 const p=currentPath()
 if(!p)return
 const [x,y,r]=bounds([...p.points,[campus.selected.x,campus.selected.y]])
 setCenter(x,y);camera.angle=0
 camera.zoom=clamp(290/(r+40),.68,3)
}
