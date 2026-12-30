import asyncio,json,hashlib,os,re,glob
import edge_tts
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def norm(t):
    t=str(t or '').lower()
    t=re.sub(r'[.,!?;:„“"\'’()\[\]]','',t)
    return re.sub(r'\s+',' ',t).strip()
texts=set()
for f in sorted(glob.glob(ROOT+'/data/lessons/*.json')):
    d=json.load(open(f))
    for l in d['lessons']:
        for v in l['vocab']:
            texts.add(v['de'])
            if v.get('ex'): texts.add(v['ex'])
        for e in l['grammar'].get('examples',[]): texts.add(e['de'])
        for dl in l['dialog']: texts.add(dl['de'])
        for x in l['exercises']+l['quiz']:
            if x.get('say'): texts.add(x['say'])
for w in json.load(open(ROOT+'/data/dict.json')): texts.add(w['de'])
ex=json.load(open(ROOT+'/data/exams.json'))
for e in ex['exams']:
    for p in e['parts']:
        for q in p.get('questions',[]):
            if q.get('say'): texts.add(q['say'])
        for t in p.get('tasks',[]):
            if p.get('type')=='speak': texts.add(t['model'])
texts={t for t in texts if t and len(t)<220}
out=ROOT+'/assets/audio/v'; os.makedirs(out,exist_ok=True)
manifest=json.load(open(ROOT+'/data/audio.json')) if os.path.exists(ROOT+'/data/audio.json') else {}
for t in texts: manifest.setdefault(norm(t), hashlib.md5(norm(t).encode()).hexdigest()[:12]+'.mp3')
json.dump(manifest,open(ROOT+'/data/audio.json','w'),ensure_ascii=False,indent=0)
todo=[(t,manifest[norm(t)]) for t in texts if not os.path.exists(os.path.join(out,manifest[norm(t)])) or os.path.getsize(os.path.join(out,manifest[norm(t)]))<800]
print('texts',len(texts),'todo',len(todo))
sem=asyncio.Semaphore(12)
async def gen(t,fn):
    async with sem:
        for _ in range(3):
            try:
                c=edge_tts.Communicate(t,'de-DE-KatjaNeural',rate='-8%')
                await c.save(os.path.join(out,fn));return True
            except Exception: await asyncio.sleep(1.5)
        print('FAIL',t[:40]);return False
async def main():
    ok=0
    for i in range(0,len(todo),100):
        r=await asyncio.gather(*[gen(t,fn) for t,fn in todo[i:i+100]]);ok+=sum(r)
        print('done',min(i+100,len(todo)),'/',len(todo),flush=True)
    print('ok',ok)
asyncio.run(main())
