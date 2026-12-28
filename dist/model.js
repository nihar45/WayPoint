const wood = 'Woodward Library'
const labURL = 'https://woodward.library.ubc.ca/spaces/teaching-spaces/teaching-lab/'
const entry = ['IRC entrance','Enter the Instructional Resources Centre at 2194 Health Sciences Mall.']
const woodStart = lift => [entry,['Split level',lift ? 'Take the ramp or lift up to the library doors.' : 'Go up the stairs to the library doors.']]
const desk = ['Library entrance','Enter the library and continue straight to the information desk.']
const places = [
 {id:'lab',title:'Teaching Lab',room:'Room 25',floor:'Garden level',building:wood,source:labURL,tag:'workshop computer IRC 2194',icon:'monitor',
 route:lift=>[...woodStart(lift),...(lift?[
 ['Library entrance','Walk straight past the information desk to the elevator.'],
 ['Elevator','Go down to the garden level and enter the main study area.'],
 ['Study area','Look to your right for the door marked Room 25.']]:[
 ['Library entrance','Turn right inside the library. Take the stairs down to the garden level.'],
 ['Double doors','Pass through both doors, then turn left and walk past the copier.'],
 ['Study area','Find Room 25 beside the open study area.']])]},
 {id:'mc',title:'McKechnie Room',room:'Room 109',floor:'Main floor',building:wood,icon:'book',tag:'workshop IRC 2194',source:'https://woodward.library.ubc.ca/spaces/teaching-spaces/mckechnie-room/',
 route:lift=>[...woodStart(lift),desk,['Information desk','Continue past the desk. Room 109 is on your left.']]},
 {id:'loft',title:'GSS Loft',room:'Study lounge',floor:'4th floor',building:'AMS Nest',icon:'coffee',tag:'graduate student society blue chip cookies',source:'https://www.grad.ubc.ca/campus-community/life-campus',onlyLift:true,note:'Graduate study space. Bring your valid graduate student UBC card.',
 route:()=>[['Blue Chip Cookies','Find the north elevator near Blue Chip Cookies in the Nest.'],['North elevator','Take the elevator up to the fourth floor.'],['4th floor','Turn left as you exit, then left again into the hallway.'],['End of hallway','Look for the GSS Loft on the left.']]},
 {id:'office',title:'ORICE Office',room:'Room 216',floor:'2nd floor',building:'Mary Bollert Hall',icon:'case',tag:'appointment community engagement',source:'https://orice.ubc.ca/opportunities/contact-us/',note:'Arrange an appointment before visiting.',
 route:lift=>[['Main doors','Enter Mary Bollert Hall through the main doors.'],lift?['First floor','Use the first-floor elevator to reach the second floor.']:['First floor','Turn left and take the stairs to the second floor.'],['2nd floor','Continue to the far end of the hallway to find Room 216.']]},
 {id:'desk',title:'Information Desk',room:'Library services',floor:'Main floor',building:wood,icon:'info',source:labURL,tag:'help IRC 2194',route:lift=>[...woodStart(lift),desk]}
]
const defaults={mode:'lift',theme:'system',size:'Standard',contrast:false,motion:false,voice:false,speed:'Normal',history:true}
function search(list,query){
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 return list.filter(p=>query.toLowerCase().replace(/room\s*#/g,'room ').trim().split(/\s+/).every(word=>normalize([p.title,p.room,p.floor,p.building,p.tag].join(' ')).includes(normalize(word))))
}
function steps(p,mode){return p.route(p.onlyLift||mode==='lift')}
function restore(raw){
 const d={prefs:{...defaults},saved:[],recent:[],notes:{}}
 try{
  const obj=JSON.parse(raw)
  for(const k of Object.keys(d.prefs)){
   const v=obj.prefs?.[k]
   if(typeof defaults[k]==='boolean'?typeof v==='boolean':({mode:['lift','stairs'],theme:['dark','light','system'],size:['Standard','Large','Largest'],speed:['Slow','Normal','Fast']})[k].includes(v)) d.prefs[k]=v
  }
  for(const k of ['saved','recent']) if(Array.isArray(obj[k]))d[k]=[...new Set(obj[k])].filter(id=>places.some(p=>p.id===id))
  for(const p of places) if(typeof obj.notes?.[p.id]==='string')d.notes[p.id]=obj.notes[p.id].slice(0,240)
 }catch{}
 if(!d.prefs.history)d.recent=[]
 return d
}
if(typeof module!=='undefined')module.exports={places,restore,search,steps}
