# python3 src/build.py : يبني index.html من src/app.html و src/client.js و server/engine.js
import os,json,re,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
rd=lambda f:open(f,encoding='utf8').read()
VER='72' # زيده مع كل تحديث: الجوالات تحدّث نفسها بناءً عليه
t=rd('src/app.html').replace('VERSION',VER).replace('<!--GAME-->','<script>\n{\n'+rd('server/engine.js').replace('export ','')+rd('server/games.js').replace('export ','').replace('import { LIMIT, SLOW, RK, N, rnd, shuf, pack, label, decide } from "./engine.js";\n','')+re.sub(r'(?m)^import .*\n','',rd('server/more.js')+rd('server/party.js')+rd('server/jackaroo.js')+rd('server/traitor.js')).replace('export ','')+rd('src/client.js').replace('//MUSIC\n',rd('src/music.js')).replace('//VOICE\n',rd('src/voice.js')).replace('//GAMES\n',rd('src/games.js')).replace('//MORE\n',rd('src/more.js')).replace('//PARTY\n',rd('src/icons.js')+rd('src/party.js')+rd('src/jackaroo.js')+rd('src/traitor.js'))+'}\n</script>')
if len(sys.argv)>2 and sys.argv[1]=='--khayen':
    # صفحة الخاين لتحدي المجلس: ملف واحد، بدون تثبيت ولا خدمة المستور
    i=t.index('<meta name="claude:search"');j=t.index('\n',i);k=t[:i]+t[j+1:]
    k=k.replace('<title>لعبة المستور</title>','<title>الخاين | تحدي المجلس</title><link rel="icon" href="/kids-192.png"><link rel="apple-touch-icon" href="/kids-apple.png"><meta name="theme-color" content="#74102a">').replace('<script>\n{\n',"<script>window.SOLO='t'</script>\n<script>\n{\n",1)
    # ألوان وخطوط تحدي المجلس
    i=k.index('<link href="https://fonts');j=k.index('\n',i);k=k[:i]+'<link href="https://fonts.googleapis.com/css2?family=Rakkas&family=Tajawal:wght@500;700;800&display=swap" rel="stylesheet">'+k[j:]
    for a,c in(('Lalezar','Rakkas'),('Readex Pro','Tajawal'),('#74102a','#6d1023'),('#4d0719','#45081a')):k=k.replace(a,c)
    k=k.replace('</head>','<style>.sadu{background:repeating-linear-gradient(135deg,#0000 0 8px,#2a0a12 8px 11px,#0000 11px 16px),repeating-linear-gradient(45deg,#c8232f 0 8px,#fff4e0 8px 11px,#c8232f 11px 16px)!important;border-block:4px solid #2a0a12}</style>\n</head>',1)
    open(sys.argv[2],'w',encoding='utf8').write(k);sys.exit()
if len(sys.argv)>1:open(sys.argv[1],'w',encoding='utf8').write(t)
A='U+0600-06FF,U+0750-077F,U+0870-088E,U+08A0-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FEFC'
css=''
for fam,f,ws in(('Lalezar','lalezar',[400]),('Readex Pro','readex-pro',[400,600,700])):
    for w in ws:
        for s in('arabic','latin'):
            css+=f"@font-face{{font-family:'{fam}';font-weight:{w};font-display:swap;src:url(fonts/{f}-{s}-{w}-normal.woff2) format('woff2'){';unicode-range:'+A if s=='arabic' else ';unicode-range:U+0000-00FF,U+2000-200B,U+2012-206F'}}}\n"
i=t.index('<link href="https://fonts');j=t.index('\n',i)
D='لعبة ورق عربية: احفظ كروتك، غيّرها بذكاء، وخلّ مجموعك أقل واحد. العب مع ربعك أونلاين أو ضد البوتات.'
head=f'''<meta name="description" content="{D}">
<meta name="theme-color" content="#74102a">
<meta property="og:type" content="website">
<meta property="og:title" content="المستور | لعبة ورق">
<meta property="og:description" content="{D}">
<meta property="og:image" content="https://almastoor.pages.dev/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="apple-mobile-web-app-title" content="المستور">
<meta name="mobile-web-app-capable" content="yes">
<style>
{css}</style>'''
t=t[:i]+head+t[j:]
i=t.index('<meta name="claude:search"');j=t.index('\n',i);t=t[:i]+t[j+1:]
t=t.replace('</body>',"<script>if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{})</script>\n</body>")
open('index.html','w',encoding='utf8').write(t);open('version.txt','w').write(VER)
json.dump({"name":"المستور","short_name":"المستور","description":D,"lang":"ar","dir":"rtl","start_url":"./","scope":"./","display":"standalone","orientation":"portrait","background_color":"#74102a","theme_color":"#74102a","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open('manifest.webmanifest','w',encoding='utf8'),ensure_ascii=False,indent=1)
files=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png']+['fonts/'+x for x in sorted(os.listdir('fonts'))]
open('sw.js','w').write("""/* Network first, so updates show at once; the saved copy is for playing offline. */
const C='mastoor-"""+VER+"""',F="""+json.dumps(files)+""";
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||e.request.headers.get('range')||e.request.url.endsWith('.mp4')||new URL(e.request.url).origin!==location.origin||e.request.url.includes('version.txt'))return;
  e.respondWith(fetch(e.request,e.request.mode==='navigate'?{cache:'no-store'}:{}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))));
});
""")
