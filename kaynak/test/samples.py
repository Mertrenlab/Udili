import json,subprocess
from PIL import Image,ImageDraw,ImageFont
S=[('Ornek 1 YTU','https://www.yildiz.edu.tr','yildiz.edu.tr'),('Ornek 2 Ufuk Sakarya AVESIS','https://avesis.yildiz.edu.tr/usakarya','avesis.yildiz.edu.tr/usakarya'),('Ornek 3 KN-3','KN-3','KN-3 (düz metin)')]
L=json.loads(subprocess.run(['node','test/render.js'],input=json.dumps([s[1] for s in S]),capture_output=True,text=True,check=True).stdout)
F=ImageFont.truetype(subprocess.run(['fc-match','-f','%{file}','sans:bold'],capture_output=True,text=True).stdout,44)
for (n,t,c),l in zip(S,L):
    P=50;im=Image.new('L',(round(l['w']*P),round(l['h']*P)+90),255);d=ImageDraw.Draw(im)
    for x,y,w,h in l['rects']:d.rectangle([round(x*P),round(y*P),round((x+w)*P)-1,round((y+h)*P)-1],fill=0)
    d.text((im.width/2,im.height-65),c,font=F,fill=70,anchor='mm');im.save(f'ornekler/{n}.png')
