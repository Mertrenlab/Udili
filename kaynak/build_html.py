import re,os
c=open('udili.js').read();assert '</script' not in c
s=open('app.src.html').read();assert '/*CORE*/' in s and '/*MODE*/' in s
D={'scan':('U Dili Okuyucu','Robotik U Dili kodlarını telefon kamerasıyla ya da fotoğraftan okuyan araç. Kodun içindeki web adresini gösterir ve açar; QR kod okuyucuya benzer, ama U biçimli çizgi kodlarını okur.'),
   'make':('U Dili Kod Üretici','Yazılan web adresini ya da kısa metni Robotik U Dili koduna çeviren araç. Kod tam ekran gösterilebilir ve PNG olarak kaydedilebilir; QR kod üreticiye benzer, ama U biçimli çizgi kodu üretir.')}
open('index.html','w').write(s.replace('/*CORE*/',c).replace('/*MODE*/','both').replace('/*SITE*/','0'))
for m,(t,d) in D.items():
    h=re.sub('<title>.*?</title>','<title>'+t+'</title>',s);h=re.sub('(<meta name="claude:search" content=")[^"]*',lambda k:k.group(1)+d,h)
    os.makedirs('web/'+m,exist_ok=True);open('web/'+m+'/index.html','w').write(h.replace('/*CORE*/',c).replace('/*MODE*/',m).replace('/*SITE*/','1'))
os.makedirs('web/ekran',exist_ok=True);open('web/ekran/index.html','w').write(open('ekran.src.html').read().replace('/*CORE*/',c))
