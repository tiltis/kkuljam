package kr.kkuljam;

import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.*;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.io.*;
import java.util.Map;
import java.util.concurrent.*;
import org.json.JSONObject;
import static java.util.Map.entry;

public final class MainActivity extends Activity {
    private static final String BASE = "https://appassets.androidplatform.net/";
    private static final String HOME_PAGE = BASE + "index.html";
    private static final String REPORT = BASE + "phone.html";
    // Every file copied into assets by build.gradle (the whole web app folder) is served by
    // extension. A new file needs no code change here. Unknown extensions are not served.
    private static final Map<String, String> MIME = Map.ofEntries(
            entry("html", "text/html"), entry("js", "application/javascript"), entry("css", "text/css"),
            entry("png", "image/png"), entry("jpg", "image/jpeg"), entry("jpeg", "image/jpeg"),
            entry("webp", "image/webp"), entry("svg", "image/svg+xml"), entry("gif", "image/gif"),
            entry("ttf", "font/ttf"), entry("otf", "font/otf"), entry("woff", "font/woff"), entry("woff2", "font/woff2"),
            entry("json", "application/json"), entry("txt", "text/plain"), entry("glb", "model/gltf-binary"),
            entry("mp3", "audio/mpeg"), entry("ogg", "audio/ogg"), entry("wav", "audio/wav"));
    private static String mimeFor(String encodedPath) {
        if (encodedPath == null || !encodedPath.startsWith("/") || encodedPath.length() < 2) return null;
        String path = Uri.decode(encodedPath);
        if (path.contains("..") || path.contains("//") || path.indexOf(92) >= 0 || path.indexOf(0) >= 0) return null;
        int slash = path.lastIndexOf('/'), dot = path.lastIndexOf('.');
        if (dot <= slash + 1 || dot == path.length() - 1) return null;
        return MIME.get(path.substring(dot + 1).toLowerCase(java.util.Locale.ROOT));
    }
    // Health Connect can deliver a pending callback after the activity is recreated.
    private static final ExecutorService READER = Executors.newSingleThreadExecutor();
    private static final String ROOM_SLEEP_SWITCH = "(function(){try{if(typeof window.roomSleepWanted==='function')return window.roomSleepWanted()===true;"
            + "if(typeof window.roomSleepEnabled==='function')return window.roomSleepEnabled()===true;"
            + "var o=JSON.parse(localStorage.getItem('sumyeon.proto.v4')||'{}');return !!o&&o.rhythmLight===true}catch(e){return false}})()";
    private WebView web;
    private DeviceRecords records;
    private PhoneDialogue phoneDialogue;
    private ValueCallback<Uri[]> picker;
    private int generation;
    private boolean visible, ready;
    private int pendingBackGeneration = -1;
    private final OnBackInvokedCallback platformBack = this::handleBack;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        records = new DeviceRecords(getApplicationContext(), READER);
        web = new WebView(this);
        web.setBackgroundColor(0xfffcf9f0);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        // The page sizes text in CSS px and Chromium already applies the system font scale; a
        // second setTextZoom(fontScale) here would enlarge it twice, so keep it at 100.
        web.getSettings().setTextZoom(100);
        phoneDialogue = new PhoneDialogue(this, (id, text) -> {
            if (visible && ready && HOME_PAGE.equals(web.getUrl())) {
                web.evaluateJavascript("window.receivePhoneDialogue?.(" + JSONObject.quote(id) + "," + JSONObject.quote(text) + ")", null);
            }
        });
        web.addJavascriptInterface(phoneDialogue, "KkulPhoneModel");
        web.addJavascriptInterface(new Object() {
            // The page calls this after the sleep-record setting is switched on.
            @JavascriptInterface public void refreshRoomSleep() { runOnUiThread(MainActivity.this::refresh); }
        }, "KkulHost");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(BASE)) {
                    String path = req.getUrl().getEncodedPath();
                    String mime = mimeFor(path);
                    if (mime != null) {
                        boolean text = mime.startsWith("text/") || mime.equals("application/javascript") || mime.equals("application/json") || mime.equals("image/svg+xml");
                        try { return new WebResourceResponse(mime, text ? "UTF-8" : null,
                                getAssets().open(Uri.decode(path).substring(1))); } catch (IOException ignored) { }
                    }
                }
                if (!req.isForMainFrame() && isDialogueRequest(url, req.getMethod())) return null;
                return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                if (!req.isForMainFrame()) return true;
                Uri uri = req.getUrl();
                if (HOME_PAGE.equals(uri.toString()) || REPORT.equals(uri.toString())) return false;
                if (req.hasGesture() && HOME_PAGE.equals(view.getUrl()) && "kkuljam://rest".equals(uri.toString())) {
                    moveTaskToBack(true);
                    return true;
                }
                if (req.hasGesture() && "tel".equals(uri.getScheme())) launch(new Intent(Intent.ACTION_DIAL, uri));
                if (req.hasGesture() && REPORT.equals(view.getUrl()) && "kkuljam".equals(uri.getScheme())) {
                    if ("sleep".equals(uri.getHost())) {
                        if (checkSelfPermission(DeviceRecords.READ_SLEEP) != PackageManager.PERMISSION_GRANTED &&
                                (!getPreferences(0).getBoolean("asked",false) || shouldShowRequestPermissionRationale(DeviceRecords.READ_SLEEP))) {
                            getPreferences(0).edit().putBoolean("asked",true).apply();
                            requestPermissions(new String[]{DeviceRecords.READ_SLEEP}, 42);
                        } else launch(new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS")
                                .putExtra(Intent.EXTRA_PACKAGE_NAME, getPackageName()));
                    } else if ("usage".equals(uri.getHost())) launch(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
                }
                return true;
            }
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                phoneDialogue.setForeground(false);
                generation++; ready = false;
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (!url.equals(view.getUrl())) return;
                if (HOME_PAGE.equals(url) && !BuildConfig.DIALOGUE_ORIGIN.isEmpty()) {
                    view.evaluateJavascript("window.KKUL_DIALOGUE_ORIGIN=" + JSONObject.quote(BuildConfig.DIALOGUE_ORIGIN), null);
                }
                ready = REPORT.equals(url) || HOME_PAGE.equals(url);
                phoneDialogue.setForeground(visible && HOME_PAGE.equals(url));
                refresh();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> result, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = result;
                try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("*/*"), 41); } catch (ActivityNotFoundException e) { picker.onReceiveValue(null); picker=null; }
                return true;
            }
        });
        setContentView(web);
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, platformBack);
        web.loadUrl(HOME_PAGE);
    }

    private void launch(Intent intent) {
        try { startActivity(intent); }
        catch (ActivityNotFoundException e) { Toast.makeText(this,"휴대폰 설정에서 해당 권한을 확인해 주세요.",Toast.LENGTH_LONG).show(); }
    }
    private static boolean isDialogueRequest(String url, String method) {
        String origin = BuildConfig.DIALOGUE_ORIGIN;
        if (origin.isEmpty()) return false;
        return ((method.equals("GET") || method.equals("OPTIONS")) && url.equals(origin + "/dialogue/v1/status"))
                || ((method.equals("POST") || method.equals("OPTIONS")) && url.equals(origin + "/dialogue/v1/reply"));
    }
    private void refresh() {
        if (!ready || !visible) return;
        String page = web.getUrl();
        if (!REPORT.equals(page) && !HOME_PAGE.equals(page)) return;
        int current = ++generation;
        java.util.function.Consumer<JSONObject> deliver = data -> runOnUiThread(() -> {
            if (current != generation || !visible || !ready || !page.equals(web.getUrl())) return;
            String receiver = REPORT.equals(page) ? "acceptDevice" : "acceptRoomSleep";
            web.evaluateJavascript("window." + receiver + "(" + data + ")", null);
        });
        if (REPORT.equals(page)) READER.execute(() -> records.load(deliver));
        else web.evaluateJavascript(ROOM_SLEEP_SWITCH, answer -> {
            // Read watch records only when the person switched the setting on in the app.
            if (current != generation || !visible || !ready || !page.equals(web.getUrl())) return;
            if ("true".equals(answer)) READER.execute(() -> records.loadRoomSleep(deliver));
            else web.evaluateJavascript("window.acceptRoomSleep&&window.acceptRoomSleep(null)", null);
        });
    }
    @Override public void onRequestPermissionsResult(int req, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(req, permissions, grants); if (req==42) refresh();
    }
    @Override public void onActivityResult(int req, int code, Intent intent) {
        super.onActivityResult(req, code, intent);
        if (req==41 && picker!=null) {
            picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(code,intent)); picker=null;
        }
    }
    @Override public void onResume() { super.onResume(); visible=true; phoneDialogue.setForeground(ready && HOME_PAGE.equals(web.getUrl())); refresh(); }
    @Override public void onPause() {
        visible=false; generation++; phoneDialogue.setForeground(false);
        if (ready && REPORT.equals(web.getUrl())) web.evaluateJavascript("window.clearDevice()",null);
        if (ready && HOME_PAGE.equals(web.getUrl())) web.evaluateJavascript("window.suspendRoomSleep()",null);
        super.onPause();
    }
    // Dark mode, font size, rotation and similar changes are declared in the manifest, so the
    // activity (and the page the person is on) survives; nothing to rebuild here.
    @Override public void onConfigurationChanged(android.content.res.Configuration config) { super.onConfigurationChanged(config); }
    @Override public void onBackPressed() { handleBack(); }

    private void handleBack() {
        if (!visible) return;
        if (!ready || !HOME_PAGE.equals(web.getUrl())) { navigateBack(); return; }
        int current = generation;
        if (pendingBackGeneration == current) return;
        pendingBackGeneration = current;
        web.evaluateJavascript("typeof window.closeRoomOverlay === 'function' && window.closeRoomOverlay() === true", closed -> {
            if (pendingBackGeneration != current) return;
            pendingBackGeneration = -1;
            if (visible && ready && current == generation && HOME_PAGE.equals(web.getUrl()) && !"true".equals(closed))
                navigateBack();
        });
    }

    private void navigateBack() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    @Override public void onDestroy() {
        generation++;
        getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(platformBack);
        phoneDialogue.close();
        web.removeJavascriptInterface("KkulPhoneModel");
        web.destroy();
        super.onDestroy();
    }
}
