package com.nexdrum.echogenesis;

import android.app.Activity;
import android.content.Intent;
import android.webkit.JavascriptInterface;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;
import java.io.ByteArrayInputStream;

public final class MainActivity extends Activity {
    private WebView web;
    private static final int EXPORT_BACKUP=7201, IMPORT_BACKUP=7202, MAX_BACKUP=1024*1024;
    private String pendingBackup;
    private void backupResult(String kind,String value) {
        if(web!=null)web.evaluateJavascript("window.__sanctuaryBackupResult?.("+JSONObject.quote(kind)+","+JSONObject.quote(value)+")",null);
    }
    public final class BackupBridge {
        @JavascriptInterface public void exportFile(String value) {
            if(value==null||value.length()>MAX_BACKUP)return;
            runOnUiThread(()->{try{pendingBackup=value;Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType("application/json");intent.putExtra(Intent.EXTRA_TITLE,"echogenesis-progression.json");startActivityForResult(intent,EXPORT_BACKUP);}catch(Exception ex){pendingBackup=null;backupResult("status","Export unavailable");}});
        }
        @JavascriptInterface public void quitGame() { runOnUiThread(()->finish()); }
        @JavascriptInterface public void importFile() {
            runOnUiThread(()->{try{Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType("*/*");startActivityForResult(intent,IMPORT_BACKUP);}catch(Exception ex){backupResult("status","Restore unavailable");}});
        }
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode!=EXPORT_BACKUP&&requestCode!=IMPORT_BACKUP)return;
        if(resultCode!=RESULT_OK||data==null||data.getData()==null){pendingBackup=null;backupResult("status","Canceled");return;}
        try {
            if(requestCode==EXPORT_BACKUP){String value=pendingBackup;pendingBackup=null;if(value==null)throw new IllegalStateException();try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){if(out==null)throw new IllegalStateException();out.write(value.getBytes(StandardCharsets.UTF_8));}backupResult("status","Backup exported");}
            else {try(InputStream in=getContentResolver().openInputStream(data.getData()); ByteArrayOutputStream bytes=new ByteArrayOutputStream()){if(in==null)throw new IllegalStateException();byte[] chunk=new byte[4096];int n;while((n=in.read(chunk))!=-1){if(bytes.size()+n>MAX_BACKUP)throw new IllegalArgumentException("Backup too large");bytes.write(chunk,0,n);}backupResult("import",new String(bytes.toByteArray(),StandardCharsets.UTF_8));}}
        }catch(Exception ex){pendingBackup=null;backupResult("status","Backup transfer failed");}
    }
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        immersive();
        web = new WebView(this);
        web.setBackgroundColor(0xff02060f);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false); s.setBuiltInZoomControls(false); s.setDisplayZoomControls(false);
        s.setUseWideViewPort(false); web.setInitialScale(0);
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClientCompat() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                WebResourceResponse response=loader.shouldInterceptRequest(req.getUrl());
                return response!=null?response:new WebResourceResponse("text/plain","UTF-8",404,"Not Found",java.util.Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !"appassets.androidplatform.net".equals(req.getUrl().getHost());
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new BackupBridge(),"EchogenesisBackup");
        setContentView(web);
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }
    @Override public void onWindowFocusChanged(boolean focused) { super.onWindowFocusChanged(focused); if(focused)immersive(); }
    @Override protected void onPause() {
        if(web!=null){web.evaluateJavascript("if(window.__game?.running&&!window.__game.paused&&!window.__game.pendingEvolve&&!window.__game.over)document.getElementById('pauseBtn').click();window.__saveSanctuaryCheckpoint?.();window.__music?.ctx?.suspend();",null);web.onPause();}
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();if(web!=null){web.onResume();web.evaluateJavascript("window.__music?.ctx?.resume();",null);}immersive();
    }
    @Override public void onBackPressed() {
        if(web!=null)web.evaluateJavascript("if(window.__game?.running&&!window.__game.pendingEvolve&&!window.__game.over)document.getElementById('pauseBtn').click();",null);
    }
    @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
