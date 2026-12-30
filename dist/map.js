// Campus coordinates in metres, east and south from the project origin.
const campusXY=(lat,lon)=>[(lon+123.25)*72780,(49.266-lat)*111220]
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
function bounds(line){
 const xs=line.map(p=>p[0]),ys=line.map(p=>p[1])
 const l=Math.min(...xs),t=Math.min(...ys),r=Math.max(...xs),b=Math.max(...ys)
 return [(l+r)/2,(t+b)/2,Math.hypot(r-l,b-t)/2]
}
const structures=terrain.buildings.map(([code,name,address,height,rings])=>{
 const [x,y,r]=bounds(rings.flat())
 return {code,name,address,height,rings,x,y,r}
})
const streets=[terrain.walks,terrain.roads].map(lines=>lines.map(line=>[...bounds(line),line]))
const building=id=>structures.find(b=>b.code===({loft:'NEST',office:'MBOL'})[id]) || structures.find(b=>b.code==='IRC')

const camera={x:-65,y:-140,angle:0,zoom:1,tilt:true}
const campus={selected:null,canvas:null,frame:0,observer:null,watch:null,fix:null,follow:false,message:'',stamp:0}
function setCenter(x,y){
 camera.x=clamp(x,-3000,3500)
 camera.y=clamp(y,-1800,3500)
}
function focusBuilding(b){
 if($('#roomInfo'))$('#roomInfo').textContent=''
 campus.selected=b;campus.follow=false
 setCenter(b.x,b.y)
 camera.zoom=2.35;fitRoute()
 updateMap()
}
function overview(){
 
 if($("#roomInfo"))$("#roomInfo").textContent=""
 campus.follow=false;campus.selected=null
 Object.assign(camera,{x:-65,y:-140,angle:0,zoom:1})
 updateMap()
}
function stopLocation(msg=''){
 campus.stamp++
 if(campus.watch!==null)navigator.geolocation.clearWatch(campus.watch)
 Object.assign(campus,{watch:null,fix:null,follow:false,message:msg})
 updateMap()
}
function locate(){
 if(campus.watch!==null){stopLocation();return}
 if(!window.isSecureContext||!navigator.geolocation){stopLocation('Location requires a supported browser and HTTPS.');return}
 campus.message='Waiting for location permission…'
 const token=++campus.stamp
 campus.follow=true;
 try{
  campus.watch=navigator.geolocation.watchPosition(({coords:c})=>{
   if(token!==campus.stamp)return
   const [x,y]=campusXY(c.latitude,c.longitude)
   if(x < -1200||x >1050||y < -1000||y >1250){
    stopLocation('Outside this campus map. Tracking stopped.');return
   }
   campus.fix={x,y,accuracy:c.accuracy}
   campus.message='Location · ±'+Math.ceil(c.accuracy)+' m'+(c.accuracy>50?' · Low accuracy':'')
   if(campus.follow){if(campus.selected)fitRoute();else setCenter(x,y)}
   updateMap()
  },e=>{
   if(token===campus.stamp)stopLocation(['Location unavailable.','Location blocked. Allow it in your browser settings.','No location fix. Try outdoors.','Location timed out. Try again outdoors.'][e.code]||'Location unavailable.')
  },{enableHighAccuracy:true,maximumAge:5000,timeout:18000})
 }catch{stopLocation('Location unavailable in this browser.')}
 updateMap()
}
function updateMap(){
 if(!campus.canvas?.isConnected)return
 const b=campus.selected
 const panel=$('#facilities')
 if(panel.lastBuilding!==b){
  panel.lastBuilding=b;panel.innerHTML=b?facilityDetails(b):''
 }
 routeControls();$('#mapTitle').textContent=b?b.name:'Vancouver campus'
 $('#mapMeta').textContent=b?b.address:'Select a building to explore'
 $('#mapStatus').textContent=campus.message
 $('#track').setAttribute('aria-pressed',campus.watch!==null)
 $('#track span').textContent=campus.watch!==null?'Stop tracking':'Locate me'
 $('#recenter').hidden=!campus.fix
 $('#tilt').textContent=camera.tilt?'2D':'3D'
 $('#north svg').style.transform='rotate('+camera.angle+'rad)'
 if(!campus.frame)campus.frame=requestAnimationFrame(paint)
}
function paint(){
 campus.frame=0
 const el=campus.canvas
 if(!el?.isConnected)return
 const ctx=el.getContext('2d'),W=el.clientWidth,H=el.clientHeight,dpr=Math.min(devicePixelRatio,2)
 el.width=W*dpr;el.height=H*dpr;ctx.scale(dpr,dpr)
 const strong=document.documentElement.dataset.contrast==='true'
 const dark=document.documentElement.dataset.theme==='dark'
 const C=Math.cos(camera.angle),S=Math.sin(camera.angle),tilt=camera.tilt?.68:1
 const k=camera.zoom*Math.min(W/890,H/690)*(camera.tilt?1:.78)
 const project=(x,y,z=0)=>[(C*(x-camera.x)-S*(y-camera.y))*k+W/2,(S*(x-camera.x)+C*(y-camera.y))*k*tilt+H/2-z*k*(camera.tilt?.73:0)]
 const within=(x,y,r)=>{const [u,v]=project(x,y),pad=r*k+50;return u>-pad&&u<W+pad&&v>-pad&&v<H+pad}
 const line=(points,dz=0,dx=0,dy=0)=>{
  points.forEach(([x,y],i)=>{const [u,v]=project(x+dx,y+dy,dz);if(i)ctx.lineTo(u,v);else ctx.moveTo(u,v)})
 }
 ctx.fillStyle=dark?(strong?'#040c15':'#101f2b'):(strong?'#fffef7':'#e7ecdf');ctx.fillRect(0,0,W,H)
 ctx.lineJoin=ctx.lineCap='round'
 streets.forEach((lines,i)=>{
  ctx.beginPath()
  for(const [x,y,r,pts] of lines)if(within(x,y,r))line(pts)
  ctx.lineWidth=Math.max(i?4:1.25,(i?10:3.3)*k)
  ctx.strokeStyle=dark?(i?'#8397a7':'#476575'):(i?'#ffffff':'#fffdf4')
  ctx.stroke()
 })
 const visible=structures.filter(b=>within(b.x,b.y,b.r)).sort((a,b)=>project(a.x,a.y)[1]-project(b.x,b.y)[1])
 const hits=[],labels=[]
 if(camera.tilt){
  ctx.fillStyle=dark?'#06121a38':'#40534021'
  for(const b of visible)for(const ring of b.rings){
   ctx.beginPath();line(ring,0,b.height*.36,b.height*.35);ctx.fill()
  }
 }
 for(const b of visible){
  const active=b===campus.selected,poi=page==='home'&&filter!=='All'&&category(b)
  const h=camera.tilt?b.height:0
  for(const ring of b.rings){
   const roof=ring.map(([x,y])=>project(x,y,h))
   if(h){
    for(let i=1;i<ring.length;i++){
     const a=roof[i-1],d=roof[i],dy=h*k*.73
     ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...d);ctx.lineTo(d[0],d[1]+dy);ctx.lineTo(a[0],a[1]+dy);ctx.closePath()
     ctx.fillStyle=active?'#87371e':poi?'#085248':dark?'#51738b':(d[1]-a[1])*(d[0]-a[0])>0?'#21374d':'#314b63'
     ctx.fill()
    }
   }
   ctx.beginPath();line(ring,h);ctx.closePath()
   ctx.fillStyle=active?(dark?'#ffbd72':'#bf5023'):poi?(dark?'#61c5ac':'#087362'):dark?(strong?'#d5e4ef':'#93aec3'):(strong?'#243952':'#506985')
   ctx.fill();ctx.strokeStyle=active?'#813d2b':dark?'#dae9f3':'#1c344e';ctx.lineWidth=strong?1.6:.95;ctx.stroke()
   hits.push({b,roof})
  }
  if(active||poi||b.code&&b.r*k>22)labels.push({b,active,poi,pos:project(b.x,b.y,h)})
 }
 drawTrail(ctx,project)
 const used=[]
 labels.sort((a,b)=>(b.active*4+!!b.poi*2)-(a.active*4+!!a.poi*2)||b.b.r-a.b.r).forEach(({b,active,poi,pos:[x,y]})=>{
  const big=active||poi
  const diningLabel=filter==='Food'&&poi?({NEST:'Nest cafés',QLCN:'Tim Hortons',FSC:'Tim Hortons',DLAM:'Tim Hortons',KAIS:'Starbucks'}[b.code]||foodNames(b)[0]):''
  const label=diningLabel||(big?(libraries[b.code]?.split(' · ')[0].split(' Library')[0].slice(0,15))||b.code||'Selected':b.code)
  ctx.font=big?'600 12px system-ui':'600 11px system-ui'
  const w=ctx.measureText(label).width+ (big?22:8),h=big?28:16
  const anchorX=x,anchorY=y
  if(big)y-=13
  if(anchorX<0||anchorX>W||anchorY<0||anchorY>H)return
  if(big)y=clamp(y,h/2+3,H-h/2-3)
  x=clamp(x,w/2+3,W-w/2-3)
  if(big){
   if(y<65&&x-w/2<64)x=65+w/2
   if(y<112||y>H-114)x=Math.min(x,W-65-w/2)
   if(y>H-45&&x-w/2<108)y=H-52
  }else if(y<10||y>H-10||x<64&&y<68||x>W-64&&(y<110||y>H-110)||x<116&&y>H-40)return
  if(used.some(a=>Math.abs(a.x-x)<(w+a.w)/2+5&&Math.abs(a.y-y)<(h+a.h)/2+6))return
  used.push({x,y,w,h,b})
  if(big){
   ctx.fillStyle=ctx.strokeStyle=active?'#883512':'#104c48'
   ctx.beginPath();ctx.moveTo(anchorX,anchorY);ctx.lineTo(x,y);ctx.lineWidth=1.6;ctx.stroke()
   ctx.beginPath();ctx.arc(anchorX,anchorY,3,0,2*Math.PI);ctx.fill()
   ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,h/2);ctx.fill()
   ctx.fillStyle='#fffdf4'
  }else ctx.fillStyle=dark?'#fff':'#132f45'
  ctx.textAlign='center';ctx.textBaseline='middle';if(!big){ctx.lineWidth=4;ctx.strokeStyle=dark?'#102638':'#f8fbff';ctx.strokeText(label,x,y)}ctx.fillText(label,x,y)
 })
 if(campus.fix){
  const f=campus.fix,[x,y]=project(f.x,f.y)
  ctx.fillStyle='#1d649827';ctx.beginPath();ctx.ellipse(x,y,k*f.accuracy,k*f.accuracy*tilt,0,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#1969aa';ctx.strokeStyle='white';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fill();ctx.stroke()
 }
 const length=[500,200,100,50,25,10,5].find(d=>d*k<=86)||5
 ctx.fillStyle=dark?'#1a2926':'#fffdf4';ctx.fillRect(12,H-35,length*k+16,26)
 ctx.fillStyle=dark?'white':'#263634';ctx.textAlign='left';ctx.font='11px system-ui';ctx.fillText(length+' m',20,H-24);ctx.fillRect(20,H-16,length*k,2)
 campus.view={hits,used,k,C,S,tilt}
}
function inside(x,y,poly){
 let inPoly=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j]
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inPoly=!inPoly
 }
 return inPoly
}
function mountMap(){
 const el=campus.canvas=$('#terrain')
 campus.observer?.disconnect()
 campus.observer=new ResizeObserver(updateMap);campus.observer.observe(el)
 const pointers=new Map()
 let moved=false,dist=0
 const gap=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 function zoom(factor){camera.zoom=clamp(camera.zoom*factor,.68,7);updateMap()}
 function pan(dx,dy){
  const {k,C,S,tilt}=campus.view
  campus.follow=false
  setCenter(camera.x-(C*dx+S*dy/tilt)/k,camera.y-(-S*dx+C*dy/tilt)/k)
  updateMap()
 }
 el.onpointerdown=e=>{
  if(!campus.view)return
  el.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=pointers.size>1
  if(pointers.size===2)dist=gap()
 }
 el.onpointermove=e=>{
  const p=pointers.get(e.pointerId);if(!p)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(!moved&&Math.hypot(dx,dy)<4)return
  moved=true;p.x=e.clientX;p.y=e.clientY
  if(pointers.size===2){const d=gap();if(dist&&d)zoom(d/dist);dist=d}
  else pan(dx,dy)
 }
 el.onpointercancel=e=>pointers.delete(e.pointerId)
 el.onpointerup=e=>{
  if(!pointers.delete(e.pointerId)||moved)return
  const {hits,used}=campus.view,x=e.offsetX,y=e.offsetY
  const b=used.find(a=>Math.abs(x-a.x)<a.w/2&&Math.abs(y-a.y)<a.h/2)?.b||hits.findLast(a=>inside(x,y,a.roof))?.b
  if(!b)return
  $('#roomInfo').textContent='';campus.selected=b;fitRoute();updateMap()
 }
 el.onwheel=e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(Math.exp(-e.deltaY*.01))}}
 el.onkeydown=e=>{
  const d={ArrowUp:[0,60],ArrowDown:[0,-60],ArrowLeft:[60,0],ArrowRight:[-60,0]}[e.key]
  if(d){e.preventDefault();pan(...d)}
  if(e.key==='+'||e.key==='=')zoom(1.3)
  if(e.key==='-')zoom(1/1.3)
 }

 $('#plus').onclick=()=>zoom(1.4)
 $('#minus').onclick=()=>zoom(1/1.4)
 $('#north').onclick=()=>{camera.angle=0;updateMap()}
 $('#rotate').onclick=()=>{camera.angle+=Math.PI/6;updateMap()}
 $('#tilt').onclick=()=>{camera.tilt=!camera.tilt;updateMap()}
 $('#resetMap').onclick=overview
 $('#track').onclick=locate
 $('#recenter').onclick=()=>{if(campus.fix){campus.follow=true;setCenter(campus.fix.x,campus.fix.y);updateMap()}}
 updateMap()
}
if(typeof module!=='undefined')module.exports={campusXY,building,inside,structures}

