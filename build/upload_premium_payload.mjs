import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/* Upload a prepared Premium payload. Read secrets only from the process
   environment; never add a Supabase service-role key to the repository. */
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const PAYLOAD=path.resolve(ROOT,'..','premium-content-export');
const BUCKET='premium-content';
const baseURL=String(process.env.SUPABASE_URL||'').replace(/\/$/,'');
const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY||'';
if(!baseURL.startsWith('https://')||!serviceKey){
  throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the local environment first.');
}

async function walk(dir){
  const out=[];
  for(const entry of await fs.readdir(dir,{withFileTypes:true})){
    const file=path.join(dir,entry.name);
    if(entry.isDirectory())out.push(...await walk(file));
    else out.push(file);
  }
  return out;
}
const all=await walk(PAYLOAD).catch(()=>[]);
const files=all.filter(file=>{
  const rel=path.relative(PAYLOAD,file).split(path.sep);
  return !rel.includes('_public-cutover')&&path.basename(file)!=='manifest.json';
}).sort();
if(!files.length)throw new Error(`No prepared payload at ${PAYLOAD}. Run export_premium_payload.mjs first.`);

for(let index=0;index<files.length;index++){
  const file=files[index];
  const key=path.relative(PAYLOAD,file).split(path.sep).join('/');
  const url=`${baseURL}/storage/v1/object/${BUCKET}/${key.split('/').map(encodeURIComponent).join('/')}`;
  const type=key.endsWith('.json')?'application/json':key.endsWith('.mp3')?'audio/mpeg':'application/octet-stream';
  const response=await fetch(url,{
    method:'POST',
    headers:{Authorization:`Bearer ${serviceKey}`,apikey:serviceKey,'Content-Type':type,'x-upsert':'true'},
    body:await fs.readFile(file)
  });
  if(!response.ok)throw new Error(`Upload failed for ${key}: HTTP ${response.status}`);
  console.log(`Uploaded ${index+1}/${files.length}: ${key}`);
}
