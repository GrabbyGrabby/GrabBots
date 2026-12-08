import { describe, expect, it } from "vitest";

import { patchAndroidManifest, renderMainActivityJava } from "../../apps/android/build-apk.mjs";

const TEMPLATE_MANIFEST = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:label="GrabBots">
    </application>
    <uses-permission android:name="android.permission.INTERNET" />
</manifest>`;

describe("Android APK permissions and MainActivity", () => {
  it("injects microphone, audio, bluetooth, wake-lock, and call permissions idempotently", () => {
    const once = patchAndroidManifest(TEMPLATE_MANIFEST);
    expect(once).toContain("android.permission.RECORD_AUDIO");
    expect(once).toContain("android.permission.MODIFY_AUDIO_SETTINGS");
    expect(once).toContain("android.permission.CAMERA");
    expect(once).toContain("android.permission.BLUETOOTH_CONNECT");
    expect(once).toContain("android.permission.CALL_PHONE");
    expect(once).toContain("android.permission.READ_PHONE_STATE");
    expect(once).toContain("android.permission.FOREGROUND_SERVICE_MICROPHONE");
    expect(once).toContain("android.hardware.microphone");
    expect(once).toContain("android.hardware.telephony");
    expect(once).toContain("android.intent.action.DIAL");
    expect(once).toContain('android:usesCleartextTraffic="true"');

    const twice = patchAndroidManifest(once);
    expect(twice).toBe(once);
  });

  it("generates MainActivity requesting audio/call permissions and enabling media playback without user gesture", () => {
    const java = renderMainActivityJava();
    expect(java).toContain("package com.grabbots.app;");
    expect(java).toContain("Manifest.permission.RECORD_AUDIO");
    expect(java).toContain("Manifest.permission.CALL_PHONE");
    expect(java).toContain("Manifest.permission.BLUETOOTH_CONNECT");
    expect(java).toContain("setMediaPlaybackRequiresUserGesture(false)");
    expect(java).toContain("Intent.ACTION_DIAL");
  });
});
