import cv2,numpy as np,json,subprocess,sys,os
rng=np.random.default_rng(int(sys.argv[2]) if len(sys.argv)>2 else 1)
T=['https://www.yildiz.edu.tr','https://avesis.yildiz.edu.tr/usakarya','KN-3','https://www.youtube.com/watch?v=dQw4w9WgXcQ']
L=json.loads(subprocess.run(['node','test/render.js'],input=json.dumps(T),capture_output=True,text=True,check=True).stdout)
P=40;src=[]
for l in L:
    im=np.full((round(l['h']*P),round(l['w']*P)),255,np.uint8)
    for x,y,w,h in l['rects']: im[round(y*P):round((y+h)*P),round(x*P):round((x+w)*P)]=12
    src.append(im)
W,H=1280,720
def bg():
    b=cv2.resize(rng.integers(60,200,(9,16),np.uint8),(W,H),interpolation=cv2.INTER_CUBIC)
    for _ in range(25):
        a=tuple(int(v) for v in rng.integers(0,W,2)%[W,H]);c=tuple(int(v) for v in rng.integers(0,W,2)%[W,H])
        cv2.rectangle(b,a,c,int(rng.integers(20,235)),int(rng.integers(1,6)))
    for i in range(12): cv2.putText(b,'Lorem ipsum 123',(int(rng.integers(0,W)),int(rng.integers(0,H))),0,float(rng.uniform(.4,1.6)),int(rng.integers(0,90)),2)
    return b
def frame(im,px,tilt,rot,blur,motion,noise,shade):
    h,w=im.shape; s=px/ max(w,h)
    c=np.array([[0,0],[w,0],[w,h],[0,h]],float)-[w/2,h/2]; c*=s
    a=np.deg2rad(rot);t=np.deg2rad(tilt);ph=rng.uniform(0,2*np.pi); f=1100.
    c3=np.c_[c@np.array([[np.cos(a),np.sin(a)],[-np.sin(a),np.cos(a)]]),np.zeros(4)]
    ax=np.array([np.cos(ph),np.sin(ph),0]);R,_=cv2.Rodrigues(ax*t);c3=c3@R.T
    q=c3[:,:2]*f/(f+c3[:,2:]);q+=np.array([W/2,H/2])+rng.uniform(-25,25,2)
    q=q.astype(np.float32);b=bg()
    sm=im if s>.5 else cv2.GaussianBlur(im,(0,0),.42/s)
    M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),q)
    o=cv2.warpPerspective(sm,M,(W,H),dst=b.copy(),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_TRANSPARENT)
    o=cv2.addWeighted(o,.78,np.zeros_like(o),0,20)
    if shade: 
        g=cv2.resize(rng.uniform(1-shade,1,(2,2)).astype(np.float32),(W,H));o=cv2.multiply(o,g,dtype=cv2.CV_8U)
    if blur:o=cv2.GaussianBlur(o,(0,0),blur)
    if motion:
        k=np.zeros((motion*2+1,)*2,np.float32);an=rng.uniform(0,np.pi);d=np.array([np.cos(an),np.sin(an)])*motion/2
        cv2.line(k,tuple(int(round(v)) for v in motion-d),tuple(int(round(v)) for v in motion+d),1.);o=cv2.filter2D(o,-1,k/k.sum())
    if noise:o=cv2.add(o,rng.normal(0,noise,o.shape),dtype=cv2.CV_8U)
    return o
S=dict(temiz=(620,0,'k',.6,0,2,0),donuk=(600,0,'r',.8,0,4,.3),egik30=(600,30,'r',.8,0,4,.4),egik45=(600,45,'r',.8,0,4,.4),kucuk300=(300,15,'r',.7,0,3,.3),kucuk200=(200,10,'r',.6,0,3,.2),netsiz2=(600,15,'r',2.2,0,4,.3),netsiz35=(600,15,'r',3.5,0,4,.3),hareket8=(600,15,'r',.7,8,4,.3),hareket14=(600,15,'r',.7,14,4,.3),gurultu14=(600,15,'r',.8,0,14,.4),golge=(600,20,'r',.8,0,5,.75))
n=int(sys.argv[1]);os.makedirs('/tmp/f',exist_ok=True);meta=[]
with open('/tmp/f/all.raw','wb') as fh:
    for name,(px,ti,ro,bl,mo,no,sh) in S.items():
        for i in range(n):
            k=i%len(T);o=frame(src[k],px,ti,rng.uniform(0,360) if ro=='r' else 0,bl,mo,no,sh);fh.write(o.tobytes());meta.append([name,T[k]])
            if i==1:cv2.imwrite(f'/tmp/f/{name}.jpg',o)
    for i in range(n): fh.write(cv2.add(bg(),rng.normal(0,4,(H,W)),dtype=cv2.CV_8U).tobytes());meta.append(['kodsuz',None])
json.dump(meta,open('/tmp/f/meta.json','w'))
