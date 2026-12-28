// Run with the three upstream GeoJSON paths described in ARCHITECTURE.md
const fs=require('node:fs')
const [footprints,streets,paths]=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8')).features)
const xy=([lon,lat])=>[Math.round((lon+123.25)*72780),Math.round((49.266-lat)*111220)]
const compact=line=>line.map(xy).filter(([x,y],i,a)=>!i||x!==a[i-1][0]||y!==a[i-1][1])
const inArea=([x,y])=>x>=-1200&&x<=1050&&y>=-1000&&y<=1250
const lines=features=>features.flatMap(({geometry:g})=>g.type==='LineString'?[g.coordinates]:g.coordinates).map(compact).filter(a=>a.length>1&&a.some(inArea))
const buildings=[]
for(const {properties:p,geometry:g} of footprints){
 const rings=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(a=>compact(a[0]))
 if(!rings.some(r=>r.some(inArea)))continue
 buildings.push([p.BLDG_CODE||'',p.NAME,p.PRIMARY_ADDRESS||'',Math.round(p.BLDG_HEIGHT||0),rings])
}
fs.writeFileSync('dist/terrain.js','const terrain='+JSON.stringify({buildings,roads:lines(streets),walks:lines(paths)})+'\n')
console.log(buildings.length,lines(streets).length,lines(paths).length)
