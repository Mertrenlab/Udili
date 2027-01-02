#!/bin/bash
# T: icinde aapt2, r8.jar, apksig.jar, android.jar olan klasor
set -e; cd "$(dirname "$0")"; T=${T:-../../tools}; O=out; rm -rf $O; mkdir -p $O/{cls,assets}
python3 ../derle.py; cp sayfa.html $O/assets/index.html
$T/aapt2 compile --dir res -o $O/res.zip
$T/aapt2 link -I $T/android.jar --manifest AndroidManifest.xml -A $O/assets -o $O/base.apk $O/res.zip
javac -nowarn --release 8 -cp $T/android.jar -d $O/cls $(find src -name '*.java') 2>&1 | grep -v -E "JAVA_TOOL|warning|^$" || true
java -cp $T/r8.jar com.android.tools.r8.D8 --release --min-api 26 --lib $T/android.jar --output $O $(find $O/cls -name '*.class')
python3 - <<'P'
import zipfile
i=zipfile.ZipFile('out/base.apk');o=open('out/aligned.apk','wb');z=zipfile.ZipFile(o,'w')
ent=[(n.filename,i.read(n),n.compress_type) for n in i.infolist()]+[('classes.dex',open('out/classes.dex','rb').read(),8)]
for n,d,c in ent:
    if n=='resources.arsc': c=0
    f=zipfile.ZipInfo(n,(2026,12,27,0,0,0));f.compress_type=c
    if c==0:
        p=(4-(o.tell()+30+len(n.encode()))%4)%4
        f.extra=b'\0'*p
    z.writestr(f,d)
z.close();o.close()
P
[ -f test.p12 ] || keytool -genkeypair -keystore test.p12 -storetype PKCS12 -storepass udili-test -alias udili -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=U Dili Test" 2>/dev/null
javac -cp $T/apksig.jar -d $O Sign.java 2>/dev/null; java -cp $T/apksig.jar:$O Sign $O/aligned.apk ../../indir/U-Dili-Okuyucu.apk test.p12
$T/aapt2 dump badging ../../indir/U-Dili-Okuyucu.apk | grep -E "^package|sdk|target|launchable|permission|label="
