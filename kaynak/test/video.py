import sys;sys.argv=['gen.py','0','5'];exec(open('test/gen.py').read())
import subprocess as sp
for idx,name in ((1,'avesis'),(0,'ytu')):
    p=sp.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','gray','-s','1280x720','-r','15','-i','-','-pix_fmt','yuv420p',f'/tmp/f/{name}.y4m'],stdin=sp.PIPE)
    b=bg()
    for i in range(45):
        if i<20:o=cv2.add(b,rng.normal(0,4,(H,W)),dtype=cv2.CV_8U)
        else:o=frame(src[idx],430,22,6,1.2,5,6,.4)
        p.stdin.write(o.tobytes())
    p.stdin.close();p.wait()
