package app.udili.okuyucu;

import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.*;
import java.io.*;

/** Arayuz ve cozucu assets/index.html icindedir; bu sinif kamera izni, dosya secme ve baglanti acmayi saglar. */
public class MainActivity extends Activity {
  static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
  static final int CAM = 1, PICK = 2;
  WebView web; PermissionRequest pending; ValueCallback<Uri[]> picker;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(Color.BLACK);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false); s.setAllowContentAccess(true);
    web.addJavascriptInterface(new Bridge(), "Android");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!HOST.equals(u.getHost())) return null;
        if ("/index.html".equals(u.getPath())) try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html")); } catch (IOException e) { }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost())) return false;
        openLink(r.getUrl()); return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(final PermissionRequest q) {
        boolean video = false; for (String x : q.getResources()) video |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x);
        if (!video || !HOST.equals(q.getOrigin().getHost())) { q.deny(); return; }
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) q.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        else { pending = q; requestPermissions(new String[]{Manifest.permission.CAMERA}, CAM); }
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picker != null) picker.onReceiveValue(null);
        picker = cb;
        try { startActivityForResult(p.createIntent(), PICK); return true; } catch (ActivityNotFoundException e) { picker = null; return false; }
      }
    });
    web.loadUrl(HOME);
  }
  @Override public void onRequestPermissionsResult(int c, String[] p, int[] g) {
    if (c != CAM || pending == null) return;
    PermissionRequest q = pending; pending = null;
    if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) q.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else q.deny();
  }
  @Override protected void onActivityResult(int c, int r, Intent d) {
    if (c == PICK && picker != null) { picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r, d)); picker = null; }
  }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  void openLink(Uri u) {
    String s = u.getScheme();
    if (!"https".equals(s) && !"http".equals(s)) return;
    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { }
  }
  class Bridge {
    @JavascriptInterface public void open(final String url) { runOnUiThread(new Runnable() { public void run() { openLink(Uri.parse(url)); } }); }
    @JavascriptInterface public boolean copy(String t) { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("U Dili", t)); return true; }
    @JavascriptInterface public String savePng(String name, String b64) {
      if (Build.VERSION.SDK_INT < 29) return "Kaydetme Android 10 ve üstünde çalışır; ekran görüntüsü alabilirsin.";
      try {
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, "image/png"); v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/U Dili");
        Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
        try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
        return "Galeriye kaydedildi: U Dili klasörü.";
      } catch (Exception e) { return "Kaydedilemedi."; }
    }
  }
}
