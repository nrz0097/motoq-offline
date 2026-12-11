package com.vslvctm.motoq;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private int currentSystemBarColor = Color.parseColor("#FFFFFF");
    private boolean currentIsLightBg = true;
    private String pendingBackupJson = null;

    private ActivityResultLauncher<String> createBackupLauncher;
    private ActivityResultLauncher<String[]> openBackupLauncher;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        createBackupLauncher = registerForActivityResult(
            new ActivityResultContracts.CreateDocument("application/json"),
            uri -> handleSaveBackupUri(uri)
        );
        openBackupLauncher = registerForActivityResult(
            new ActivityResultContracts.OpenDocument(),
            uri -> handleOpenBackupUri(uri)
        );

        super.onCreate(savedInstanceState);

        applySystemBarAppearance(currentSystemBarColor, currentIsLightBg);

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
            webView.addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void setBackgroundColor(String hex, boolean isLightBg) {
                    try {
                        int parsed = Color.parseColor(hex);
                        currentSystemBarColor = parsed;
                        currentIsLightBg = isLightBg;
                        runOnUiThread(() -> applySystemBarAppearance(parsed, isLightBg));
                    } catch (IllegalArgumentException ignored) {}
                }
            }, "MotoQSystemBar");

            webView.addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void saveBackup(String fileName, String jsonContent) {
                    pendingBackupJson = jsonContent;
                    runOnUiThread(() -> createBackupLauncher.launch(fileName));
                }

                @JavascriptInterface
                public void openBackup() {
                    runOnUiThread(() -> openBackupLauncher.launch(
                        new String[]{"application/json", "text/plain", "*/*"}
                    ));
                }

                @JavascriptInterface
                public void shareImage(String fileName, String base64Png, String shareTitle) {
                    try {
                        String cleanBase64 = base64Png.contains(",")
                            ? base64Png.substring(base64Png.indexOf(",") + 1)
                            : base64Png;
                        byte[] bytes = Base64.decode(cleanBase64, Base64.DEFAULT);
                        File outFile = new File(getCacheDir(), fileName);
                        try (FileOutputStream fos = new FileOutputStream(outFile)) {
                            fos.write(bytes);
                            fos.flush();
                        }
                        Uri contentUri = FileProvider.getUriForFile(
                            MainActivity.this,
                            getPackageName() + ".fileprovider",
                            outFile
                        );
                        Intent shareIntent = new Intent(Intent.ACTION_SEND);
                        shareIntent.setType("image/png");
                        shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                        shareIntent.putExtra(Intent.EXTRA_SUBJECT, shareTitle);
                        shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        runOnUiThread(() -> startActivity(Intent.createChooser(shareIntent, shareTitle)));
                    } catch (Exception ignored) {}
                }
            }, "MotoQFileBridge");
        }

        Window window = getWindow();
        if (window != null) {
            window.getDecorView().post(() -> applySystemBarAppearance(currentSystemBarColor, currentIsLightBg));
        }
    }

    private void handleSaveBackupUri(Uri uri) {
        if (uri == null || pendingBackupJson == null) {
            pendingBackupJson = null;
            dispatchJs("window.__onMotoQBackupResult && window.__onMotoQBackupResult(false, 'cancelled')");
            return;
        }
        try (OutputStream os = getContentResolver().openOutputStream(uri)) {
            if (os == null) throw new IllegalStateException("Tidak dapat membuka file tujuan");
            os.write(pendingBackupJson.getBytes(StandardCharsets.UTF_8));
            os.flush();
            pendingBackupJson = null;
            dispatchJs("window.__onMotoQBackupResult && window.__onMotoQBackupResult(true, '')");
        } catch (Exception e) {
            pendingBackupJson = null;
            String msg = JSONObject.quote(e.getMessage() != null ? e.getMessage() : "Gagal menulis file");
            dispatchJs("window.__onMotoQBackupResult && window.__onMotoQBackupResult(false, " + msg + ")");
        }
    }

    private void handleOpenBackupUri(Uri uri) {
        if (uri == null) {
            dispatchJs("window.__onMotoQRestoreFile && window.__onMotoQRestoreFile(null, 'cancelled')");
            return;
        }
        try (InputStream is = getContentResolver().openInputStream(uri)) {
            if (is == null) throw new IllegalStateException("Tidak dapat membaca file");
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int n;
            while ((n = is.read(chunk)) != -1) {
                buffer.write(chunk, 0, n);
            }
            String content = buffer.toString(StandardCharsets.UTF_8.name());
            dispatchJs("window.__onMotoQRestoreFile && window.__onMotoQRestoreFile(" + JSONObject.quote(content) + ", '')");
        } catch (Exception e) {
            String msg = JSONObject.quote(e.getMessage() != null ? e.getMessage() : "Gagal membaca file");
            dispatchJs("window.__onMotoQRestoreFile && window.__onMotoQRestoreFile(null, " + msg + ")");
        }
    }

    private void dispatchJs(String script) {
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.post(() -> webView.evaluateJavascript(script, null));
        }
    }

    private void applySystemBarAppearance(int color, boolean isLightBg) {
        Window window = getWindow();
        if (window == null) return;
        window.getDecorView().setBackgroundColor(color);
        window.setStatusBarColor(color);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(isLightBg);
            controller.setAppearanceLightNavigationBars(isLightBg);
        }
    }
}
