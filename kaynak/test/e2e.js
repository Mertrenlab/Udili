const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const http=require('http'),fs=require('fs');
(async()=>{const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync('index.html'))}).listen(8123);
for(const [v,want] of [['avesis','https://avesis.yildiz.edu.tr/usakarya'],['ytu','https://www.yildiz.edu.tr']]){
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/tmp/f/'+v+'.y4m']});
 const c=await b.newContext({viewport:{width:393,height:830},deviceScaleFactor:2,hasTouch:true,isMobile:true,permissions:['camera']});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&er.push(m.text()));
 await p.addInitScript(()=>{window.Android={opened:[],open(u){this.opened.push(u)},copy(){return true},savePng(n,b){window.png=[n,b];return 'ok'}}});
 await p.goto('http://localhost:8123/');await p.waitForTimeout(700);if(v==='avesis')await p.screenshot({path:'/tmp/f/s_scan.png'});
 await p.waitForSelector('#res:not([hidden])',{timeout:15000});await p.waitForTimeout(200);
 console.log(v,(await p.textContent('#rt'))===want,await p.getAttribute('#open','href'),await p.textContent('#ri'),'hatalar',er);
 await p.screenshot({path:'/tmp/f/s_res_'+v+'.png'});
 if(v==='avesis'){await p.click('#tMake');await p.waitForTimeout(200);await p.screenshot({path:'/tmp/f/s_make.png'});await p.click('#save');const g=await p.evaluate(()=>window.png);fs.writeFileSync('/tmp/f/save.png',Buffer.from(g[1],'base64'));console.log(g[0]);
  await p.check('#auto');await p.click('#tScan');await p.waitForSelector('#res:not([hidden])',{timeout:15000});console.log('otomatik acilan',await p.evaluate(()=>Android.opened));
  await p.setInputFiles('#pic','/tmp/f/egik30.jpg');await p.waitForTimeout(1500);console.log('fotograf',await p.textContent('#rt'));}
 await b.close();}
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1100,height:760}});await p.goto('http://localhost:8123/');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/f/s_desk.png'});await p.click('#tScan');await p.click('#go');await p.waitForTimeout(500);console.log('kamerasiz:',await p.textContent('#msg'));await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)})
