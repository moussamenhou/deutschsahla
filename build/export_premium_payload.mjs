import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/* Prepare private Premium content for upload to Supabase Storage.
   This copies content into ../premium-content-export and leaves the public
   repository untouched. The first two A1 modules stay in the free starter. */
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const OUTPUT=path.resolve(ROOT,'..','premium-content-export');
const FREE_A1_MODULES=2;
const PRACTICE_FILES=[
  'dict.json','exams.json','placement.json','vocab.json','trainer.json',
  'trainer-new.json','listening.json','stories.json','reading.json','writing.json'
];

const readJSON=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const writeJSON=async(file,value)=>{
  await fs.mkdir(path.dirname(file),{recursive:true});
  await fs.writeFile(file,JSON.stringify(value),{encoding:'utf8'});
};
const norm=value=>String(value||'').toLowerCase()
  .replace(/[.,!?;:„“"'’()\[\]]/g,'').replace(/\s+/g,' ').trim();
function* strings(value){
  if(typeof value==='string')yield value;
  else if(Array.isArray(value))for(const item of value)yield* strings(item);
  else if(value&&typeof value==='object')for(const item of Object.values(value))yield* strings(item);
}
async function copy(source,target){
  await fs.mkdir(path.dirname(target),{recursive:true});
  await fs.copyFile(source,target);
}

const dataDir=path.join(ROOT,'de','data');
const course=await readJSON(path.join(dataDir,'course.json'));
const modules=(course.modules||[]).slice().sort((a,b)=>String(a.level).localeCompare(String(b.level))||Number(a.n)-Number(b.n));
const a1=modules.filter(m=>m.level==='a1'&&m.status==='ready');
const freeIds=new Set(a1.slice(0,FREE_A1_MODULES).map(m=>m.id));
const premiumModules=modules.filter(m=>m.status==='ready'&&!freeIds.has(m.id));
const privateFiles=[];

for(const module of premiumModules){
  const name=`${module.id}.json`;
  const target=path.join(OUTPUT,'lessons',name);
  await copy(path.join(dataDir,'lessons',name),target);
  privateFiles.push(path.posix.join('lessons',name));
}

const freeTextKeys=new Set();
for(const module of a1.slice(0,FREE_A1_MODULES)){
  const lessonData=await readJSON(path.join(dataDir,'lessons',`${module.id}.json`));
  for(const text of strings(lessonData)){const key=norm(text);if(key)freeTextKeys.add(key);}
}

const audioMap=await readJSON(path.join(dataDir,'audio.json'));
const freeAudio=Object.fromEntries(Object.entries(audioMap).filter(([key])=>freeTextKeys.has(key)));
const privateAudio=Object.fromEntries(Object.entries(audioMap).filter(([key])=>!freeTextKeys.has(key)));
await writeJSON(path.join(OUTPUT,'audio-premium.json'),privateAudio);
privateFiles.push('audio-premium.json');

for(const filename of [...new Set(Object.values(privateAudio))].sort()){
  const target=path.join(OUTPUT,'audio','v',filename);
  await copy(path.join(ROOT,'assets','audio','v',filename),target);
  privateFiles.push(path.posix.join('audio','v',filename));
}

for(const filename of PRACTICE_FILES){
  const source=path.join(dataDir,filename);
  try{
    await fs.access(source);
    await copy(source,path.join(OUTPUT,filename));
    privateFiles.push(filename);
  }catch{}
}

await writeJSON(path.join(OUTPUT,'_public-cutover','audio.json'),freeAudio);
const manifest={
  free_a1_modules:[...freeIds].sort(),
  premium_modules:premiumModules.map(m=>m.id),
  private_file_count:new Set(privateFiles).size,
  private_audio_clips:new Set(Object.values(privateAudio)).size,
  private_files:[...new Set(privateFiles)].sort()
};
await writeJSON(path.join(OUTPUT,'manifest.json'),manifest);
console.log(`Prepared ${manifest.private_file_count} private files in ${OUTPUT}`);
console.log(`Free starter: first ${FREE_A1_MODULES} A1 modules; private audio clips: ${manifest.private_audio_clips}`);
console.log('The public repository was not changed by this script.');
