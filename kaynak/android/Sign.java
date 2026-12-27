import com.android.apksig.*;import java.io.*;import java.security.*;import java.security.cert.X509Certificate;import java.util.*;
public class Sign{public static void main(String[] a)throws Exception{KeyStore k=KeyStore.getInstance("PKCS12");char[] p="udili-test".toCharArray();k.load(new FileInputStream(a[2]),p);
ApkSigner.SignerConfig c=new ApkSigner.SignerConfig.Builder("udili",(PrivateKey)k.getKey("udili",p),Collections.singletonList((X509Certificate)k.getCertificate("udili"))).build();
new ApkSigner.Builder(Collections.singletonList(c)).setInputApk(new File(a[0])).setOutputApk(new File(a[1])).setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(true).setMinSdkVersion(26).build().sign();
ApkVerifier.Result r=new ApkVerifier.Builder(new File(a[1])).setMinCheckedPlatformVersion(26).build().verify();System.out.println("imza gecerli="+r.isVerified()+" v2="+r.isVerifiedUsingV2Scheme()+" v3="+r.isVerifiedUsingV3Scheme()+" "+r.getErrors()+r.getWarnings());}}
