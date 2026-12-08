import { describe, expect, it, vi } from "vitest";

import { buildOTPEmail, createOTPEmailSender, resolveEmailDeliveryConfig } from "../src/email";

describe("control-plane OTP email delivery", () => {
  it("formats GrabBots OTP emails with an 8-digit spaced code", () => {
    const msg = buildOTPEmail("noreply@grabots.fun", {
      email: "user@gmail.com",
      otp: "12345678",
      type: "sign-in",
    });
    expect(msg.from).toEqual({ email: "noreply@grabots.fun", name: "GrabBots" });
    expect(msg.subject).toBe("Your GrabBots sign-in code");
    expect(msg.text).toContain("1234 5678");
    expect(msg.html).toContain("1234 5678");
  });

  it("prefers Gmail OAuth2 REST delivery when Gmail credentials are set", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "ya29.test" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "msg-1" }), { status: 200 }));
    const env = {
      GMAIL_CLIENT_ID: "cid",
      GMAIL_CLIENT_SECRET: "csec",
      GMAIL_REFRESH_TOKEN: "rtok",
      GMAIL_SENDER: "relay@gmail.com",
      EMAIL: { send: vi.fn() },
    } as unknown as Env;

    expect(resolveEmailDeliveryConfig(env, "noreply@grabots.fun").provider).toBe("gmail");
    const { sender, provider } = createOTPEmailSender(env, "noreply@grabots.fun", fetchMock);
    expect(provider).toBe("gmail");

    await sender.send(buildOTPEmail("noreply@grabots.fun", {
      email: "user@gmail.com",
      otp: "87654321",
      type: "sign-in",
    }));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://oauth2.googleapis.com/token");
    expect(fetchMock.mock.calls[1]?.[0]).toBe("https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    const payload = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body));
    const decoded = atob(payload.raw.replace(/-/g, "+").replace(/_/g, "/"));
    expect(decoded).toContain("From: GrabBots <relay@gmail.com>");
    expect(decoded).toContain("To: user@gmail.com");
    expect(decoded).toContain("8765 4321");
  });

  it("falls back to Resend or Cloudflare send_email when Gmail secrets are absent", async () => {
    const cloudflareSend = vi.fn(async () => {});
    const cfEnv = { EMAIL: { send: cloudflareSend } } as unknown as Env;
    const cf = createOTPEmailSender(cfEnv, "noreply@grabots.fun");
    expect(cf.provider).toBe("cloudflare");
    await cf.sender.send(buildOTPEmail("noreply@grabots.fun", { email: "a@b.com", otp: "11112222", type: "sign-in" }));
    expect(cloudflareSend).toHaveBeenCalledTimes(1);

    const resendFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response("{}", { status: 200 }));
    const resendEnv = { RESEND_API_KEY: "re_test_123", EMAIL: { send: cloudflareSend } } as unknown as Env;
    const rs = createOTPEmailSender(resendEnv, "noreply@grabots.fun", resendFetch);
    expect(rs.provider).toBe("resend");
    await rs.sender.send(buildOTPEmail("noreply@grabots.fun", { email: "a@b.com", otp: "11112222", type: "sign-in" }));
    expect(resendFetch).toHaveBeenCalledTimes(1);
    expect(resendFetch.mock.calls[0]?.[0]).toBe("https://api.resend.com/emails");
  });
});
