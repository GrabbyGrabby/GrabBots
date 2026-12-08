export interface TransactionalEmailMessage {
  to: string;
  from: { email: string; name: string };
  subject: string;
  html: string;
  text: string;
}

export interface TransactionalEmailSender {
  send(message: TransactionalEmailMessage): Promise<void>;
}

export interface OTPEmailInput {
  email: string;
  otp: string;
  type: "sign-in" | "email-verification" | "forget-password" | "change-email";
}

export type EmailDeliveryProvider = "gmail" | "resend" | "cloudflare";

export interface EmailDeliveryConfig {
  provider: EmailDeliveryProvider;
  gmail?: {
    clientId: string;
    clientSecret: string;
    refreshToken: string;
    sender: string;
  };
  resendApiKey?: string;
}

const SUBJECTS = {
  "sign-in": "Your GrabBots sign-in code",
  "email-verification": "Verify your GrabBots email",
  "forget-password": "Reset your GrabBots password",
  "change-email": "Confirm your GrabBots email change",
} as const satisfies Record<OTPEmailInput["type"], string>;

export function buildOTPEmail(from: string, input: OTPEmailInput): TransactionalEmailMessage {
  const subject = SUBJECTS[input.type];
  const spaced = input.otp.length === 8 ? `${input.otp.slice(0, 4)} ${input.otp.slice(4)}` : input.otp;
  const text = `${subject}\n\nYour one-time code is: ${spaced}\n\nIt expires in 10 minutes. If you did not request this code, you can ignore this email.`;
  const html = `<!doctype html><html><body><h1>${subject}</h1><p>Your one-time code is:</p><p style="font-size:32px;font-weight:700;letter-spacing:0.15em">${spaced}</p><p>It expires in 10 minutes. If you did not request this code, you can ignore this email.</p></body></html>`;
  return {
    to: input.email,
    from: { email: from, name: "GrabBots" },
    subject,
    html,
    text,
  };
}

function envText(env: Record<string, unknown>, key: string): string {
  const value = env[key];
  return typeof value === "string" ? value.trim() : "";
}

export function resolveEmailDeliveryConfig(
  rawEnv: Env | Partial<Record<string, unknown>>,
  fallbackFrom: string,
): EmailDeliveryConfig {
  const env = rawEnv as Partial<Record<string, unknown>>;
  const clientId = envText(env, "GMAIL_CLIENT_ID");
  const clientSecret = envText(env, "GMAIL_CLIENT_SECRET");
  const refreshToken = envText(env, "GMAIL_REFRESH_TOKEN");
  if (clientId && clientSecret && refreshToken) {
    const sender = envText(env, "GMAIL_SENDER") || fallbackFrom;
    return {
      provider: "gmail",
      gmail: { clientId, clientSecret, refreshToken, sender },
    };
  }
  const resendApiKey = envText(env, "RESEND_API_KEY");
  if (resendApiKey) {
    return { provider: "resend", resendApiKey };
  }
  return { provider: "cloudflare" };
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function buildMimeMessage(message: TransactionalEmailMessage, senderEmail: string): string {
  const boundary = `grabbots_${crypto.randomUUID().replace(/-/g, "")}`;
  const cleanSubject = message.subject.replace(/[\r\n]+/g, " ").trim();
  const cleanTo = message.to.replace(/[\r\n]+/g, "").trim();
  return [
    `From: ${message.from.name} <${senderEmail}>`,
    `To: ${cleanTo}`,
    `Subject: ${cleanSubject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    message.text,
    "",
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "",
    message.html,
    "",
    `--${boundary}--`,
  ].join("\r\n");
}

async function sendViaGmail(
  gmail: NonNullable<EmailDeliveryConfig["gmail"]>,
  message: TransactionalEmailMessage,
  fetchImpl: typeof fetch,
): Promise<void> {
  const tokenRes = await fetchImpl("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: gmail.clientId,
      client_secret: gmail.clientSecret,
      refresh_token: gmail.refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`gmail_oauth_failed_${tokenRes.status}`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: unknown };
  if (typeof tokenJson.access_token !== "string" || !tokenJson.access_token) {
    throw new Error("gmail_oauth_missing_token");
  }
  const raw = encodeBase64Url(buildMimeMessage(message, gmail.sender));
  const sendRes = await fetchImpl("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      authorization: `Bearer ${tokenJson.access_token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ raw }),
  });
  if (!sendRes.ok) {
    throw new Error(`gmail_send_failed_${sendRes.status}`);
  }
}

async function sendViaResend(
  apiKey: string,
  message: TransactionalEmailMessage,
  fetchImpl: typeof fetch,
): Promise<void> {
  const response = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: `${message.from.name} <${message.from.email}>`,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  });
  if (!response.ok) {
    throw new Error(`resend_send_failed_${response.status}`);
  }
}

export function createOTPEmailSender(
  env: Env,
  fallbackFrom: string,
  fetchImpl: typeof fetch = fetch,
): { sender: TransactionalEmailSender; provider: EmailDeliveryProvider } {
  const delivery = resolveEmailDeliveryConfig(env, fallbackFrom);
  if (delivery.provider === "gmail" && delivery.gmail) {
    const gmail = delivery.gmail;
    return {
      provider: "gmail",
      sender: {
        send: (message) => sendViaGmail(gmail, message, fetchImpl),
      },
    };
  }
  if (delivery.provider === "resend" && delivery.resendApiKey) {
    const apiKey = delivery.resendApiKey;
    return {
      provider: "resend",
      sender: {
        send: (message) => sendViaResend(apiKey, message, fetchImpl),
      },
    };
  }
  return {
    provider: "cloudflare",
    sender: {
      async send(message) {
        await env.EMAIL.send(message);
      },
    },
  };
}

export async function sendOTPEmail(
  sender: TransactionalEmailSender,
  from: string,
  input: OTPEmailInput,
  requestId: string,
  provider: EmailDeliveryProvider = "cloudflare",
): Promise<void> {
  try {
    await sender.send(buildOTPEmail(from, input));
  } catch (error) {
    // Authentication responses stay enumeration-safe. Do not log the address,
    // code, message object, or any credential material.
    const reason = error instanceof Error ? error.message.slice(0, 64) : "unknown";
    console.error(JSON.stringify({ message: "transactional email send failed", requestId, provider, reason }));
  }
}
