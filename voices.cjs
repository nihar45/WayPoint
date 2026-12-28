// Build local fallback prompts for browsers without a working speech engine.
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const {places,steps}=require('./dist/model.js')
const phrases=new Set(['Spoken directions are on.','Waypoint. Continue straight to the information desk.','Route complete.'])
for(const p of places)for(const mode of ['stairs','lift'])for(const [,direction] of steps(p,mode))phrases.add(direction)
const voices={}
for(const phrase of phrases){
 const spoken=phrase.replaceAll(',', ' ').replace('2194','twenty one ninety four').replace('109','one oh nine').replace('216','two sixteen').replace('GSS','G S S')
 const buf=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','flite=voice=slt:text='+spoken,'-ar','16000','-ac','1','-b:a','32k','-f','mp3','pipe:1'])
 if(buf.length<1000)throw Error(phrase)
 voices[phrase]=buf.toString('base64')
}
fs.writeFileSync('dist/voice.js','const prompts='+JSON.stringify(voices)+'\n')
console.log(phrases.size+' speech prompts built')

