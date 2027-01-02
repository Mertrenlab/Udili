import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.Collections;

/** APK'yı imzalar ve imzayı denetler. Kullanım: java Sign girdi.apk çıktı.apk anahtar.p12 */
public class Sign {
    private static final String AD = "udili";
    private static final char[] PAROLA = "udili-test".toCharArray(); // yerelde üretilen deneme anahtarı
    private static final int EN_DUSUK_SDK = 26;

    public static void main(String[] args) throws Exception {
        File girdi = new File(args[0]);
        File cikti = new File(args[1]);
        KeyStore depo = KeyStore.getInstance("PKCS12");
        try (FileInputStream dosya = new FileInputStream(args[2])) {
            depo.load(dosya, PAROLA);
        }
        PrivateKey anahtar = (PrivateKey) depo.getKey(AD, PAROLA);
        X509Certificate sertifika = (X509Certificate) depo.getCertificate(AD);
        ApkSigner.SignerConfig imzaci =
                new ApkSigner.SignerConfig.Builder(AD, anahtar, Collections.singletonList(sertifika)).build();

        new ApkSigner.Builder(Collections.singletonList(imzaci))
                .setInputApk(girdi)
                .setOutputApk(cikti)
                .setMinSdkVersion(EN_DUSUK_SDK)
                .setV1SigningEnabled(false)
                .setV2SigningEnabled(true)
                .setV3SigningEnabled(true)
                .build()
                .sign();

        ApkVerifier.Result sonuc =
                new ApkVerifier.Builder(cikti).setMinCheckedPlatformVersion(EN_DUSUK_SDK).build().verify();
        System.out.println("imza geçerli=" + sonuc.isVerified() + " " + sonuc.getErrors() + sonuc.getWarnings());
    }
}
