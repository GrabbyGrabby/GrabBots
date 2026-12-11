import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const androidWorkspaceDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(androidWorkspaceDir, "../..");
const distDir = path.join(repoRoot, "dist");
const capacitorProjectDir = path.join(androidWorkspaceDir, "android");
const localCapBin = path.join(
  androidWorkspaceDir,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "cap.cmd" : "cap",
);

function invokeSync(command, args, options) {
  const needsCmdWrapper = process.platform === "win32" && /\.(cmd|bat)$/i.test(command);
  if (needsCmdWrapper) {
    const comspec = process.env.ComSpec ?? "cmd.exe";
    return spawnSync(comspec, ["/d", "/s", "/c", command, ...args], options);
  }
  return spawnSync(command, args, options);
}

function probeCommand(command, args) {
  const result = invokeSync(command, args, {
    cwd: androidWorkspaceDir,
    encoding: "utf8",
  });
  return {
    ok: !result.error && result.status === 0,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim(),
  };
}

function findAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.platform === "win32" && process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, "Android", "Sdk")
      : undefined,
    process.env.HOME ? path.join(process.env.HOME, "Android", "Sdk") : undefined,
    process.env.HOME ? path.join(process.env.HOME, "Library", "Android", "sdk") : undefined,
  ].filter(Boolean);

  return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

function resolveCapacitorCommand() {
  if (existsSync(localCapBin)) {
    return { command: localCapBin, prefixArgs: [] };
  }
  const npxCommand = process.platform === "win32" ? "npx.cmd" : "npx";
  const npxProbe = probeCommand(npxCommand, ["--no-install", "cap", "--version"]);
  if (npxProbe.ok) {
    return { command: npxCommand, prefixArgs: ["--no-install", "cap"] };
  }
  return null;
}

function runStep(command, args, cwd) {
  const result = invokeSync(command, args, {
    cwd,
    stdio: "inherit",
  });
  return !result.error && result.status === 0;
}

const ANDROID_PERMISSIONS = [
  '<uses-permission android:name="android.permission.CAMERA" />',
  '<uses-permission android:name="android.permission.RECORD_AUDIO" />',
  '<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />',
  '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />',
  '<uses-permission android:name="android.permission.WAKE_LOCK" />',
  '<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />',
  '<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />',
  '<uses-permission android:name="android.permission.CALL_PHONE" />',
  '<uses-permission android:name="android.permission.READ_PHONE_STATE" />',
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />',
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />',
];

const ANDROID_FEATURES = [
  '<uses-feature android:name="android.hardware.microphone" android:required="false" />',
  '<uses-feature android:name="android.hardware.camera" android:required="false" />',
  '<uses-feature android:name="android.hardware.telephony" android:required="false" />',
];

const ANDROID_CALL_QUERIES = `    <queries>
        <intent>
            <action android:name="android.intent.action.DIAL" />
            <data android:scheme="tel" />
        </intent>
        <intent>
            <action android:name="android.intent.action.CALL" />
            <data android:scheme="tel" />
        </intent>
    </queries>`;

export function patchAndroidManifest(manifest) {
  let next = manifest;
  const missingEntries = [...ANDROID_PERMISSIONS, ...ANDROID_FEATURES].filter((tag) => {
    const match = /android:name="([^"]+)"/.exec(tag);
    return match ? !next.includes(match[1]) : false;
  });
  if (missingEntries.length > 0 && next.includes("<application")) {
    next = next.replace(
      "<application",
      `${missingEntries.map((line) => `    ${line}`).join("\n")}\n\n    <application`,
    );
  }
  if (!next.includes("android.intent.action.DIAL") && next.includes("</manifest>")) {
    next = next.replace("</manifest>", `${ANDROID_CALL_QUERIES}\n</manifest>`);
  }
  if (!next.includes("android:usesCleartextTraffic")) {
    next = next.replace(
      "<application",
      '<application\n        android:usesCleartextTraffic="true"',
    );
  }
  return next;
}

export function renderMainActivityJava() {
  return `package com.grabbots.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends BridgeActivity {
    private static final int PERMISSION_REQUEST_CODE = 4201;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestMissingAudioAndCallPermissions();
        configureWebViewForCalls();
    }

    private void requestMissingAudioAndCallPermissions() {
        List<String> needed = new ArrayList<>();
        String[] basePermissions = new String[] {
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.CAMERA,
            Manifest.permission.CALL_PHONE,
            Manifest.permission.READ_PHONE_STATE
        };
        for (String perm : basePermissions) {
            if (ContextCompat.checkSelfPermission(this, perm) != PackageManager.PERMISSION_GRANTED) {
                needed.add(perm);
            }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.BLUETOOTH_CONNECT);
            }
        }
        if (!needed.isEmpty()) {
            ActivityCompat.requestPermissions(this, needed.toArray(new String[0]), PERMISSION_REQUEST_CODE);
        }
    }

    private void configureWebViewForCalls() {
        if (this.bridge == null || this.bridge.getWebView() == null) {
            return;
        }
        WebView webView = this.bridge.getWebView();
        WebSettings settings = webView.getSettings();
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        webView.setWebChromeClient(new BridgeWebChromeClient(this.bridge) {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                if (request == null) {
                    return;
                }
                boolean needsAudio = false;
                boolean needsVideo = false;
                for (String res : request.getResources()) {
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                        needsAudio = true;
                    } else if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                        needsVideo = true;
                    }
                }
                boolean hasAudio = !needsAudio || ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
                boolean hasVideo = !needsVideo || ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
                if (hasAudio && hasVideo) {
                    runOnUiThread(() -> request.grant(request.getResources()));
                    return;
                }
                super.onPermissionRequest(request);
            }
        });
        this.bridge.setWebViewClient(new BridgeWebViewClient(this.bridge) {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request != null ? request.getUrl() : null;
                if (url != null && "tel".equalsIgnoreCase(url.getScheme())) {
                    Intent dial = new Intent(Intent.ACTION_DIAL, url);
                    startActivity(dial);
                    return true;
                }
                return super.shouldOverrideUrlLoading(view, request);
            }
        });
    }
}
`;
}

async function main() {
  const checkOnly = process.argv.includes("--check");
  const releaseBuild = process.argv.includes("--release");

  const hasWebDist = existsSync(path.join(distDir, "index.html"));
  const capCommand = resolveCapacitorCommand();
  const javaProbe = probeCommand("java", ["-version"]);
  const androidSdk = findAndroidSdk();
  const hasGradleProject = existsSync(capacitorProjectDir);

  console.log("=========================================================");
  console.log("   GrabBots · Android APK Build ($0 Capacitor / PWA)     ");
  console.log("=========================================================");
  console.log(`Web bundle (../../dist):  ${hasWebDist ? "ready" : "missing (run: pnpm build)"}`);
  console.log(`Capacitor CLI:            ${capCommand ? "installed" : "missing (run: pnpm install inside apps/android)"}`);
  console.log(`Java JDK:                 ${javaProbe.ok ? "detected" : "missing (install OpenJDK 17+)"}`);
  console.log(`Android SDK:              ${androidSdk ?? "missing (set ANDROID_HOME / install Android Studio)"}`);
  console.log(`Native Android project:   ${hasGradleProject ? capacitorProjectDir : "not initialized (runs: cap add android)"}`);

  const missing = [];
  if (!hasWebDist) missing.push("built web assets in ../../dist");
  if (!capCommand) missing.push("Capacitor CLI in apps/android/node_modules");
  if (!javaProbe.ok) missing.push("Java JDK 17+");
  if (!androidSdk) missing.push("Android SDK (ANDROID_HOME or ANDROID_SDK_ROOT)");

  if (missing.length > 0) {
    console.error("\n[GrabBots APK] Cannot build APK yet. Missing prerequisites:");
    for (const item of missing) {
      console.error(`  - ${item}`);
    }
    console.log("\nFree ($0) local APK setup instructions:");
    console.log("  1. Install OpenJDK 17+ and Android Studio (or Android Command-Line Tools) and set ANDROID_HOME.");
    console.log("  2. Build the web app from repo root: pnpm build");
    console.log("  3. Install Capacitor dependencies: cd apps/android && pnpm install");
    console.log("  4. Run from repo root: pnpm build:apk");
    console.log("\nNo-SDK alternative ($0): serve GrabBots and install the PWA via public/manifest.webmanifest.");
    process.exitCode = checkOnly ? 0 : 1;
    return;
  }

  if (checkOnly) {
    console.log("\n[GrabBots APK] All Android APK build prerequisites are satisfied.");
    return;
  }

  if (!hasGradleProject) {
    console.log("\n[GrabBots APK] Initializing Capacitor Android project...");
    if (!runStep(capCommand.command, [...capCommand.prefixArgs, "add", "android"], androidWorkspaceDir)) {
      process.exitCode = 1;
      return;
    }
  }

  console.log("\n[GrabBots APK] Syncing ../../dist into Capacitor Android project...");
  if (!runStep(capCommand.command, [...capCommand.prefixArgs, "sync", "android"], androidWorkspaceDir)) {
    process.exitCode = 1;
    return;
  }

  // Keep APK <= 25 MB by removing duplicate legacy font formats (.woff/.ttf; .woff2 works on all modern Android WebViews) and desktop-only rail.html.
  const syncedPublicDir = path.join(capacitorProjectDir, "app", "src", "main", "assets", "public");
  const syncedAssetsDir = path.join(syncedPublicDir, "assets");
  if (existsSync(syncedAssetsDir)) {
    for (const file of readdirSync(syncedAssetsDir)) {
      if (/\.(ttf|woff|map)$/i.test(file)) {
        try { unlinkSync(path.join(syncedAssetsDir, file)); } catch {}
      }
    }
  }
  const syncedRail = path.join(syncedPublicDir, "rail.html");
  if (existsSync(syncedRail)) {
    try { unlinkSync(syncedRail); } catch {}
  }

  const appGradlePath = path.join(capacitorProjectDir, "app", "build.gradle");
  if (existsSync(appGradlePath)) {
    let gradle = readFileSync(appGradlePath, "utf8");
    if (!gradle.includes("abiFilters") && gradle.includes("defaultConfig {")) {
      gradle = gradle.replace(
        "defaultConfig {",
        'defaultConfig {\n        ndk {\n            abiFilters "arm64-v8a", "armeabi-v7a"\n        }',
      );
      writeFileSync(appGradlePath, gradle, "utf8");
    }
  }

  // GitHub-hosted runners share IPs that Maven Central rate-limits (HTTP 429); prefer Google's official Maven Central mirror.
  const rootGradlePath = path.join(capacitorProjectDir, "build.gradle");
  if (existsSync(rootGradlePath)) {
    let rootGradle = readFileSync(rootGradlePath, "utf8");
    if (!rootGradle.includes("maven-central.storage-download.googleapis.com") && rootGradle.includes("mavenCentral()")) {
      rootGradle = rootGradle.replaceAll(
        "mavenCentral()",
        'maven { url "https://maven-central.storage-download.googleapis.com/maven2" }\n        mavenCentral()',
      );
      writeFileSync(rootGradlePath, rootGradle, "utf8");
    }
  }

  const manifestPath = path.join(capacitorProjectDir, "app", "src", "main", "AndroidManifest.xml");
  if (existsSync(manifestPath)) {
    const manifest = readFileSync(manifestPath, "utf8");
    writeFileSync(manifestPath, patchAndroidManifest(manifest), "utf8");
  }

  const mainActivityDir = path.join(capacitorProjectDir, "app", "src", "main", "java", "com", "grabbots", "app");
  if (existsSync(path.join(capacitorProjectDir, "app", "src", "main"))) {
    mkdirSync(mainActivityDir, { recursive: true });
    writeFileSync(path.join(mainActivityDir, "MainActivity.java"), renderMainActivityJava(), "utf8");
  }

  const iconSource = existsSync(path.join(repoRoot, "public", "app-icon-512.png"))
    ? path.join(repoRoot, "public", "app-icon-512.png")
    : path.join(repoRoot, "build", "icon-1024.png");
  const resDir = path.join(capacitorProjectDir, "app", "src", "main", "res");
  if (existsSync(iconSource) && existsSync(resDir)) {
    for (const entry of readdirSync(resDir)) {
      const dir = path.join(resDir, entry);
      if (entry.startsWith("mipmap-")) {
        for (const name of ["ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"]) {
          const target = path.join(dir, name);
          if (existsSync(target)) copyFileSync(iconSource, target);
        }
      }
      if (entry.startsWith("drawable")) {
        const splashTarget = path.join(dir, "splash.png");
        const isLand = entry.includes("land");
        const splashSource = path.join(repoRoot, "build", isLand ? "android-splash-land.png" : "android-splash.png");
        if (existsSync(splashTarget) && existsSync(splashSource)) copyFileSync(splashSource, splashTarget);
      }
    }
  }

  const gradlew = path.join(capacitorProjectDir, process.platform === "win32" ? "gradlew.bat" : "gradlew");
  if (!existsSync(gradlew)) {
    console.error(`[GrabBots APK] Gradle wrapper not found at ${gradlew}`);
    process.exitCode = 1;
    return;
  }

  const initScriptPath = path.join(capacitorProjectDir, "maven-mirror.init.gradle");
  writeFileSync(
    initScriptPath,
    `def mirrorUrl = "https://maven-central.storage-download.googleapis.com/maven2"
def rewriteRepo = { ArtifactRepository repo ->
    if (repo instanceof MavenArtifactRepository) {
        def url = repo.url.toString()
        if (url.startsWith("https://repo.maven.apache.org/maven2") || url.startsWith("https://repo1.maven.org/maven2")) {
            repo.url = uri(mirrorUrl)
        }
    }
}

beforeSettings { settings ->
    settings.pluginManagement {
        repositories {
            all rewriteRepo
        }
    }
}

allprojects {
    buildscript {
        repositories {
            all rewriteRepo
        }
    }
    repositories {
        all rewriteRepo
    }
}
`,
    "utf8",
  );

  const gradleTask = releaseBuild ? "assembleRelease" : "assembleDebug";
  console.log(`\n[GrabBots APK] Building ${gradleTask}...`);
  if (!runStep(gradlew, ["--init-script", initScriptPath, gradleTask], capacitorProjectDir)) {
    process.exitCode = 1;
    return;
  }

  const outputVariant = releaseBuild ? "release" : "debug";
  const outputName = releaseBuild ? "app-release-unsigned.apk" : "app-debug.apk";
  const apkPath = path.join(capacitorProjectDir, "app", "build", "outputs", "apk", outputVariant, outputName);
  const sizeMb = existsSync(apkPath) ? (statSync(apkPath).size / (1024 * 1024)).toFixed(2) : "unknown";
  console.log(`\n[GrabBots APK] Build finished (${sizeMb} MB). Output: ${apkPath}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main();
}
