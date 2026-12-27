const U=require('../udili.js');let bad=0;
// RS: rastgele hata+silinti
let R=(s=>()=>((s=Math.imul(s^s>>>15,s|1)+0x6D2B79F5|0)>>>0)/4294967296)(7);const ri=n=>Math.floor(R()*n);
let mis=0;for(let t=0;t<20000;t++){const r=1+ri(7),np=[0,4,6,8,8,10,12,14][r],n=8*r,d=Array.from({length:n-np},()=>ri(64)),c=U.rsEncode(d,np),x=c.slice();
 const s=ri(np-1),e=Math.floor((np-2-s)/2),pos=[];while(pos.length<s+e){const p=ri(n);if(!pos.includes(p))pos.push(p)}
 pos.forEach((p,i)=>{x[p]^=(i<s?ri(64):1+ri(63))});const o=U.rsDecode(x,np,pos.slice(0,s));if(!o||o.data.join()!==d.join())bad++;}
let N=200000;for(let t=0;t<N;t++){const r=1+ri(7),np=[0,4,6,8,8,10,12,14][r];if(U.rsDecode(Array.from({length:8*r},()=>ri(64)),np))mis++;}
console.log('RS hatali:',bad,' rastgele kabul:',mis,'/',N);
for(const s of ['https://www.yildiz.edu.tr','https://avesis.yildiz.edu.tr/usakarya','KN-3','Merhaba YTÜ, şğıöç!','https://github.com/a?x=1&Y=2','x']){const e=U.encode(s);console.log(e.rows.length,'satir',U.unpack(U.pack(s))===s,s)}
