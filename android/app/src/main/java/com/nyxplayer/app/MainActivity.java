package com.nyxplayer.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;

public class MainActivity extends Activity {

    private static final String START_URL = "https://nyxplayer-nine.vercel.app/inicio";
    private static final String HOME_HOST = Uri.parse(START_URL).getHost();
    // true no APK de TV Box: foco por setas e sem barra de status.
    private static final boolean IS_TV = false;
    private static final int REQ_INSTALL_PERMISSION = 4101;

    private WebView webView;
    private boolean isTv;
    private ProgressBar progress;
    private FrameLayout root;
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;
    private WebChromeClient chromeClient;
    private LinearLayout errorView;

    private long currentVersionCode;
    private String currentVersionName = "";
    private View updateView;
    private TextView updateTitle;
    private TextView updateBody;
    private TextView updateStatus;
    private ProgressBar updateProgress;
    private Button updateNow;
    private Button updateLater;
    private JSONObject availableUpdate;
    private volatile boolean downloading;
    private boolean updateDismissed;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        isTv = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_TYPE_MASK)
                == Configuration.UI_MODE_TYPE_TELEVISION;

        try {
            PackageInfo self = getPackageManager().getPackageInfo(getPackageName(), 0);
            currentVersionCode = Build.VERSION.SDK_INT >= 28 ? self.getLongVersionCode() : self.versionCode;
            currentVersionName = self.versionName == null ? "" : self.versionName;
        } catch (Exception ignored) {
            currentVersionCode = 0;
        }

        Window window = getWindow();
        window.setStatusBarColor(Color.parseColor("#08090E"));
        window.setNavigationBarColor(Color.parseColor("#08090E"));

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#08090E"));

        // Na TV o teclado do sistema nunca é aberto: quem digita é o teclado
        // próprio do app (dentro da página), controlado pelas setas e OK.
        webView = new WebView(this) {
            @Override
            public InputConnection onCreateInputConnection(EditorInfo outAttrs) {
                if (isTv) return null;
                return super.onCreateInputConnection(outAttrs);
            }
        };
        webView.setBackgroundColor(Color.parseColor("#08090E"));
        webView.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + (isTv ? " NyxPlayerTV/1.3" : " NyxPlayerApp/1.3"));

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progress.setVisibility(View.GONE);
                errorView.setVisibility(View.GONE);
                webView.setVisibility(View.VISIBLE);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showError();
            }

        });

        chromeClient = new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progress.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
                progress.setProgress(newProgress);
            }

            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) {
                    callback.onCustomViewHidden();
                    return;
                }
                customView = view;
                customViewCallback = callback;
                root.addView(view, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                webView.setVisibility(View.GONE);
                setFullscreen(true);
            }

            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                root.removeView(customView);
                customView = null;
                webView.setVisibility(View.VISIBLE);
                if (customViewCallback != null) {
                    customViewCallback.onCustomViewHidden();
                    customViewCallback = null;
                }
                setFullscreen(false);
            }
        };
        webView.setWebChromeClient(chromeClient);

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setIndeterminate(false);
        FrameLayout.LayoutParams progressParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(3));
        progressParams.gravity = Gravity.TOP;
        progress.setLayoutParams(progressParams);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            progress.setProgressTintList(ColorStateList.valueOf(Color.parseColor("#FFFFFF")));
            progress.setProgressBackgroundTintList(ColorStateList.valueOf(Color.TRANSPARENT));
        }

        errorView = buildErrorView();
        errorView.setVisibility(View.GONE);

        updateView = buildUpdateView();
        updateView.setVisibility(View.GONE);

        root.addView(webView);
        root.addView(progress);
        root.addView(errorView);
        root.addView(updateView);
        setContentView(root);

        webView.loadUrl(START_URL);
        checkForUpdates();

        if (isTv) {
            // Controle remoto: o WebView precisa de foco para receber as setas.
            webView.setFocusable(true);
            webView.setFocusableInTouchMode(true);
            webView.requestFocus();
            setFullscreen(true);
            window.setFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
                    WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    }

    private LinearLayout buildErrorView() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(Color.parseColor("#08090E"));
        box.setPadding(dp(32), dp(32), dp(32), dp(32));
        box.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        TextView title = new TextView(this);
        title.setText("Sem conexão");
        title.setTextColor(Color.WHITE);
        title.setTextSize(20);
        title.setGravity(Gravity.CENTER);

        TextView text = new TextView(this);
        text.setText("Verifique sua internet e tente de novo.");
        text.setTextColor(Color.parseColor("#98A1B2"));
        text.setTextSize(14);
        text.setGravity(Gravity.CENTER);
        text.setPadding(0, dp(8), 0, dp(20));

        Button retry = new Button(this);
        retry.setText("Tentar de novo");
        retry.setAllCaps(false);
        retry.setTextColor(Color.parseColor("#08090E"));
        retry.setBackgroundColor(Color.parseColor("#FFFFFF"));
        retry.setOnClickListener(v -> {
            errorView.setVisibility(View.GONE);
            webView.setVisibility(View.VISIBLE);
            webView.reload();
        });

        box.addView(title);
        box.addView(text);
        box.addView(retry);
        return box;
    }

    private View buildUpdateView() {
        FrameLayout overlay = new FrameLayout(this);
        overlay.setBackgroundColor(Color.parseColor("#08090E"));
        overlay.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        overlay.setClickable(true);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        int cardWidth = Math.min(dp(440), getResources().getDisplayMetrics().widthPixels - dp(32));
        if (cardWidth < dp(240)) cardWidth = getResources().getDisplayMetrics().widthPixels - dp(16);
        FrameLayout.LayoutParams cardParams = new FrameLayout.LayoutParams(
                cardWidth, ViewGroup.LayoutParams.WRAP_CONTENT);
        cardParams.gravity = Gravity.CENTER;
        card.setLayoutParams(cardParams);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#10131A"));
        bg.setCornerRadius(dp(16));
        bg.setStroke(dp(1), Color.parseColor("#232A36"));
        card.setBackground(bg);
        card.setPadding(dp(24), dp(24), dp(24), dp(24));

        TextView badge = new TextView(this);
        badge.setText("ATUALIZAÇÃO");
        badge.setTextColor(Color.parseColor("#FFFFFF"));
        badge.setTextSize(11);
        badge.setLetterSpacing(0.12f);
        card.addView(badge);

        updateTitle = new TextView(this);
        updateTitle.setTextColor(Color.WHITE);
        updateTitle.setTextSize(22);
        updateTitle.setTypeface(Typeface.DEFAULT_BOLD);
        updateTitle.setPadding(0, dp(8), 0, 0);
        card.addView(updateTitle);

        updateBody = new TextView(this);
        updateBody.setTextColor(Color.parseColor("#98A1B2"));
        updateBody.setTextSize(14);
        updateBody.setLineSpacing(dp(3), 1f);
        updateBody.setPadding(0, dp(10), 0, 0);
        card.addView(updateBody);

        updateProgress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        updateProgress.setMax(100);
        updateProgress.setVisibility(View.GONE);
        LinearLayout.LayoutParams progressParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        progressParams.topMargin = dp(18);
        updateProgress.setLayoutParams(progressParams);
        updateProgress.setProgressTintList(ColorStateList.valueOf(Color.parseColor("#FFFFFF")));
        updateProgress.setProgressBackgroundTintList(ColorStateList.valueOf(Color.parseColor("#1E2430")));
        card.addView(updateProgress);

        updateStatus = new TextView(this);
        updateStatus.setTextColor(Color.parseColor("#98A1B2"));
        updateStatus.setTextSize(13);
        updateStatus.setPadding(0, dp(10), 0, 0);
        card.addView(updateStatus);

        updateNow = makeButton("Atualizar agora", true);
        LinearLayout.LayoutParams nowParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        nowParams.topMargin = dp(20);
        updateNow.setLayoutParams(nowParams);
        updateNow.setOnClickListener(v -> startInstallFlow());
        card.addView(updateNow);

        updateLater = makeButton("Depois", false);
        LinearLayout.LayoutParams laterParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        laterParams.topMargin = dp(10);
        updateLater.setLayoutParams(laterParams);
        updateLater.setOnClickListener(v -> {
            if (downloading) return;
            overlay.setVisibility(View.GONE);
            updateDismissed = true;
            if (isTv && webView != null) webView.requestFocus();
        });
        card.addView(updateLater);

        overlay.addView(card);
        return overlay;
    }

    private Button makeButton(String label, boolean primary) {
        Button button = new Button(this);
        button.setText(label);
        button.setAllCaps(false);
        button.setTextSize(15);
        button.setTypeface(Typeface.DEFAULT_BOLD);
        button.setTextColor(Color.parseColor(primary ? "#08090E" : "#FFFFFF"));
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(12));
        if (primary) {
            bg.setColor(Color.parseColor("#FFFFFF"));
        } else {
            bg.setColor(Color.parseColor("#161A22"));
            bg.setStroke(dp(1), Color.parseColor("#2A3140"));
        }
        button.setBackground(bg);
        button.setPadding(dp(16), dp(12), dp(16), dp(12));
        button.setMinimumHeight(dp(48));
        return button;
    }

    private String siteBase() {
        Uri uri = Uri.parse(START_URL);
        return uri.getScheme() + "://" + uri.getEncodedAuthority();
    }

    private String resolveUpdateUrl(String raw) {
        if (raw == null || raw.trim().isEmpty()) throw new IllegalArgumentException("url");
        Uri uri;
        String value = raw.trim();
        if (value.startsWith("http://") || value.startsWith("https://")) {
            uri = Uri.parse(value);
        } else {
            uri = Uri.parse(siteBase() + (value.startsWith("/") ? value : "/" + value));
        }
        if (!"https".equals(uri.getScheme())) throw new IllegalArgumentException("esquema inválido");
        if (HOME_HOST == null || !HOME_HOST.equalsIgnoreCase(uri.getHost())) {
            throw new IllegalArgumentException("host inválido");
        }
        return uri.toString();
    }

    private void checkForUpdates() {
        if (updateDismissed) return;
        final String variant = isTv ? "tv" : "phone";
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                String checkUrl = siteBase() + "/api/app/update?variant=" + variant + "&t=" + System.currentTimeMillis();
                conn = (HttpURLConnection) new URL(checkUrl).openConnection();
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.setRequestProperty("Accept", "application/json");
                conn.setRequestProperty("Cache-Control", "no-cache");
                if (conn.getResponseCode() != HttpURLConnection.HTTP_OK) return;
                String body = readText(conn.getInputStream());
                JSONObject json = new JSONObject(body);
                if (!json.optBoolean("ok", false)) return;
                long remoteCode = json.optLong("versionCode", 0);
                String url = json.optString("url", "");
                String sha = json.optString("sha256", "");
                if (remoteCode <= currentVersionCode || url.isEmpty() || sha.length() != 64) return;
                // Valida antes de exibir que a URL aponta para o próprio site.
                resolveUpdateUrl(url);
                runOnUiThread(() -> {
                    if (isFinishing() || updateDismissed) return;
                    showUpdateDialog(json);
                });
            } catch (Exception ignored) {
                // Sem conexão ou sem atualização: abre o app normalmente.
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    private String readText(InputStream in) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) sb.append(line).append('\n');
        }
        return sb.toString();
    }

    private void showUpdateDialog(JSONObject info) {
        availableUpdate = info;
        downloading = false;
        String newName = info.optString("versionName", "").trim();
        if (newName.isEmpty()) newName = "nova versão";
        String notes = info.optString("notes", "").trim();

        StringBuilder body = new StringBuilder();
        body.append("Versão ").append(newName).append(" disponível.");
        if (!currentVersionName.isEmpty()) body.append(" Você está usando a ").append(currentVersionName).append(".");
        body.append("\n\n");
        if (!notes.isEmpty()) body.append(notes).append("\n\n");
        body.append("O download e a instalação acontecem pelo próprio aplicativo, assinado digitalmente. Sua conta e seus dados continuam iguais.");

        updateTitle.setText("Atualização disponível");
        updateBody.setText(body.toString());
        updateStatus.setTextColor(Color.parseColor("#98A1B2"));
        updateStatus.setText("Toque em Atualizar agora para baixar e instalar.");
        updateProgress.setVisibility(View.GONE);
        updateProgress.setProgress(0);
        updateNow.setText("Atualizar agora");
        updateNow.setEnabled(true);
        updateLater.setEnabled(true);
        updateView.setVisibility(View.VISIBLE);
        if (isTv) updateNow.requestFocus();
    }

    private void startInstallFlow() {
        if (availableUpdate == null || downloading) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            updateStatus.setTextColor(Color.parseColor("#98A1B2"));
            updateStatus.setText("Autorize a instalação de aplicativos desta fonte para continuar.");
            try {
                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName()));
                startActivityForResult(i, REQ_INSTALL_PERMISSION);
            } catch (ActivityNotFoundException e) {
                try {
                    startActivityForResult(new Intent(Settings.ACTION_SECURITY_SETTINGS), REQ_INSTALL_PERMISSION);
                } catch (ActivityNotFoundException ignored) {
                    failUpdate("Não foi possível abrir a tela de permissão de instalação.");
                }
            }
            return;
        }
        startDownload();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_INSTALL_PERMISSION) return;
        if (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls()) {
            startDownload();
        } else {
            failUpdate("Permissão não concedida. Sem ela não é possível instalar a atualização.");
        }
    }

    private void startDownload() {
        if (availableUpdate == null || downloading) return;
        final JSONObject info = availableUpdate;
        downloading = true;
        updateNow.setEnabled(false);
        updateNow.setText("Baixando...");
        updateLater.setEnabled(false);
        updateProgress.setVisibility(View.VISIBLE);
        updateProgress.setIndeterminate(false);
        updateProgress.setProgress(0);
        updateStatus.setTextColor(Color.parseColor("#98A1B2"));
        updateStatus.setText("Baixando atualização... 0%");
        new Thread(() -> downloadAndInstall(info)).start();
    }

    private void downloadAndInstall(final JSONObject info) {
        File part = new File(getCacheDir(), "nyx-update.apk.part");
        File apk = new File(getCacheDir(), "nyx-update.apk");
        HttpURLConnection conn = null;
        try {
            if (part.exists()) part.delete();
            if (apk.exists()) apk.delete();

            URL url = new URL(resolveUpdateUrl(info.optString("url", "")));
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(45000);
            conn.setInstanceFollowRedirects(true);
            conn.setRequestProperty("Accept-Encoding", "identity");
            conn.setRequestProperty("Cache-Control", "no-cache");
            if (conn.getResponseCode() != HttpURLConnection.HTTP_OK) throw new IOException("http");

            long expectedSize = info.optLong("size", -1);
            long total = expectedSize > 0 ? expectedSize : conn.getContentLengthLong();
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            long read = 0;
            int lastPct = -1;
            try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(part)) {
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) != -1) {
                    out.write(buf, 0, n);
                    digest.update(buf, 0, n);
                    read += n;
                    if (total > 0) {
                        int pct = (int) Math.min(100, (read * 100) / total);
                        if (pct != lastPct && (pct - lastPct >= 2 || pct == 100)) {
                            lastPct = pct;
                            final int shown = pct;
                            runOnUiThread(() -> {
                                if (!downloading || isFinishing()) return;
                                updateProgress.setProgress(shown);
                                updateStatus.setText("Baixando atualização... " + shown + "%");
                            });
                        }
                    }
                }
                out.getFD().sync();
            }
            if (read <= 0 || (expectedSize > 0 && read != expectedSize)) throw new IOException("tamanho");
            String expectedHash = info.optString("sha256", "").toLowerCase(Locale.US);
            String actualHash = hex(digest.digest());
            if (expectedHash.length() != 64 || !expectedHash.equals(actualHash)) throw new IOException("hash");
            if (!part.renameTo(apk)) throw new IOException("arquivo");
            verifyDownloadedApk(apk);

            runOnUiThread(() -> {
                if (isFinishing()) return;
                updateProgress.setProgress(100);
                updateStatus.setText("Abrindo instalador...");
            });
            installApk(apk);
        } catch (Exception e) {
            if (conn != null) conn.disconnect();
            if (part.exists()) part.delete();
            if (apk.exists()) apk.delete();
            failUpdate("Não foi possível baixar ou verificar a atualização. Verifique sua conexão e tente novamente.");
            return;
        }
        if (conn != null) conn.disconnect();
        downloading = false;
        runOnUiThread(() -> {
            if (isFinishing() || updateView == null) return;
            updateProgress.setVisibility(View.GONE);
            updateStatus.setTextColor(Color.parseColor("#98A1B2"));
            updateStatus.setText("Siga as instruções na tela de instalação. Se cancelar, toque em Atualizar agora para tentar de novo.");
            updateNow.setText("Atualizar agora");
            updateNow.setEnabled(true);
            updateLater.setEnabled(true);
            if (isTv) updateNow.requestFocus();
        });
    }

    private void verifyDownloadedApk(File file) throws Exception {
        PackageManager pm = getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28
                ? PackageManager.GET_SIGNING_CERTIFICATES
                : PackageManager.GET_SIGNATURES;
        PackageInfo archive = pm.getPackageArchiveInfo(file.getAbsolutePath(), flags);
        if (archive == null) throw new IOException("arquivo inválido");
        if (!getPackageName().equals(archive.packageName)) throw new IOException("pacote diferente");
        long newCode = Build.VERSION.SDK_INT >= 28 ? archive.getLongVersionCode() : archive.versionCode;
        if (newCode <= currentVersionCode) throw new IOException("versão inválida");
        byte[] archiveCert = signerCert(archive);
        byte[] currentCert = signerCert(pm.getPackageInfo(getPackageName(), flags));
        if (archiveCert == null || currentCert == null) throw new IOException("certificado ausente");
        if (!MessageDigest.isEqual(sha256(archiveCert), sha256(currentCert))) {
            throw new IOException("assinatura diferente");
        }
    }

    @SuppressWarnings("deprecation")
    private byte[] signerCert(PackageInfo info) {
        if (Build.VERSION.SDK_INT >= 28 && info.signingInfo != null) {
            SigningInfo signingInfo = info.signingInfo;
            Signature[] signatures = signingInfo.getApkContentsSigners();
            if (signatures != null && signatures.length > 0) return signatures[0].toByteArray();
        }
        if (info.signatures != null && info.signatures.length > 0) {
            return info.signatures[0].toByteArray();
        }
        return null;
    }

    private byte[] sha256(byte[] data) throws Exception {
        return MessageDigest.getInstance("SHA-256").digest(data);
    }

    private String hex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) sb.append(String.format(Locale.US, "%02x", b & 0xff));
        return sb.toString();
    }

    private void installApk(File file) throws Exception {
        PackageInstaller installer = getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(
                PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(getPackageName());
        params.setSize(file.length());
        int sessionId = installer.createSession(params);
        PackageInstaller.Session session = installer.openSession(sessionId);
        try {
            try (InputStream in = new FileInputStream(file);
                 OutputStream out = session.openWrite("nyx-update.apk", 0, file.length())) {
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                session.fsync(out);
            }
            session.close();
            Intent intent = new Intent(this, UpdateInstallReceiver.class);
            intent.setAction(UpdateInstallReceiver.ACTION_INSTALL_STATUS);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
            PendingIntent pending = PendingIntent.getBroadcast(this, sessionId, intent, flags);
            session.commit(pending.getIntentSender());
        } catch (Exception e) {
            try { session.abandon(); } catch (Exception ignored) { /* sessão já encerrada */ }
            throw e;
        }
    }

    private void failUpdate(String message) {
        downloading = false;
        runOnUiThread(() -> {
            if (isFinishing() || updateStatus == null) return;
            updateProgress.setVisibility(View.GONE);
            updateStatus.setTextColor(Color.parseColor("#FF6B7A"));
            updateStatus.setText(message);
            updateNow.setText("Tentar novamente");
            updateNow.setEnabled(true);
            updateLater.setEnabled(true);
            if (isTv) updateNow.requestFocus();
        });
    }

    private void showError() {
        progress.setVisibility(View.GONE);
        webView.setVisibility(View.GONE);
        errorView.setVisibility(View.VISIBLE);
    }

    private boolean handleUrl(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme();
        String host = uri.getHost() == null ? "" : uri.getHost();

        if (scheme.equals("http") || scheme.equals("https")) {
            if (HOME_HOST != null && host.equalsIgnoreCase(HOME_HOST)) return false;
            openExternal(uri);
            return true;
        }
        if (scheme.equals("whatsapp") || scheme.equals("tel") || scheme.equals("mailto") || scheme.equals("intent")) {
            openExternal(uri);
            return true;
        }
        return false;
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException ignored) {
            // Nenhum app para abrir o link.
        }
    }

    private void setFullscreen(boolean on) {
        if (on) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        } else {
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onBackPressed() {
        if (updateView != null && updateView.getVisibility() == View.VISIBLE) {
            if (downloading) return;
            updateView.setVisibility(View.GONE);
            updateDismissed = true;
            if (isTv && webView != null) webView.requestFocus();
            return;
        }
        if (customView != null) {
            chromeClient.onHideCustomView();
            return;
        }
        if (isTv && webView != null) {
            webView.evaluateJavascript(
                    "(function(){try{return !!(window.__nyxOnBack && window.__nyxOnBack());}catch(e){return false;}})()",
                    value -> {
                        if ("true".equals(value)) return;
                        handleBackNavigation();
                    });
            return;
        }
        handleBackNavigation();
    }

    private void handleBackNavigation() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        performDefaultBack();
    }

    private void performDefaultBack() {
        super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
        webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
    }

    @Override
    protected void onDestroy() {
        CookieManager.getInstance().flush();
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.destroy();
        }
        super.onDestroy();
    }
}
