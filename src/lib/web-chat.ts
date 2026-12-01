import type { AppPayload } from "../../packages/phone-protocol/src/app";
import { BOT_HTML_NETWORK } from "../../shared/app-frame/csp";
import type { Action, Message, MausColor } from "../state/store";
import { getConfiguredProviderKey, getLocalOpenRouterKey } from "./web-providers";

export interface StoredAppPage {
  appId: string;
  threadId: string;
  messageId: string;
  title: string;
  html: string;
  format?: "jsx";
  rev: number;
  revs: string[];
  updatedAt: number;
}

const STORAGE_KEY_PREFIX = "grabbots:app-page:";

const inMemoryPages: Record<string, string> = {};

export function saveLocalAppPage(page: StoredAppPage): void {
  const key = `${STORAGE_KEY_PREFIX}${page.threadId}:${page.messageId}`;
  if (typeof localStorage === "undefined") {
    inMemoryPages[key] = JSON.stringify(page);
    return;
  }
  try {
    localStorage.setItem(key, JSON.stringify(page));
  } catch {}
}

export function getLocalAppPage(threadId: string, messageId: string): StoredAppPage | null {
  const key = `${STORAGE_KEY_PREFIX}${threadId}:${messageId}`;
  if (typeof localStorage === "undefined") {
    const raw = inMemoryPages[key];
    return raw ? (JSON.parse(raw) as StoredAppPage) : null;
  }
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as StoredAppPage) : null;
  } catch {
    return null;
  }
}

export function parseGrabbotPage(
  replyText: string,
  threadId: string,
  messageId: string
): { isApp: boolean; appPayload?: AppPayload; cleanText: string; pageDoc?: StoredAppPage } {
  const pageRegex = /<grabbot-page\s+(?:title="([^"]*)")?[^>]*>([\s\S]*?)<\/grabbot-page>/i;
  const match = pageRegex.exec(replyText);

  if (!match) {
    const standaloneHtmlRegex = /```html\s*(<!doctype html>[\s\S]*?<\/html>)\s*```/i;
    const htmlMatch = standaloneHtmlRegex.exec(replyText);
    if (htmlMatch) {
      const html = htmlMatch[1];
      const title = "Generated Page";
      const bytes = new TextEncoder().encode(html).length;
      const cleanText = replyText.replace(standaloneHtmlRegex, "").trim();

      const docObj: StoredAppPage = {
        appId: `app-${messageId}`,
        threadId,
        messageId,
        title,
        html,
        rev: 0,
        revs: [html],
        updatedAt: Date.now(),
      };
      saveLocalAppPage(docObj);

      const appPayload: AppPayload = {
        v: 1,
        source: "html",
        title,
        doc: html,
        rev: 0,
        bytes,
        border: true,
        network: BOT_HTML_NETWORK,
      };

      return { isApp: true, appPayload, cleanText, pageDoc: docObj };
    }

    return { isApp: false, cleanText: replyText };
  }

  const title = match[1]?.trim() || "Web App";
  const html = match[2].trim();
  const bytes = new TextEncoder().encode(html).length;
  const cleanText = replyText.replace(pageRegex, "").trim();

  const isJsx = html.includes("export default") || html.includes("function App");
  const docObj: StoredAppPage = {
    appId: `app-${messageId}`,
    threadId,
    messageId,
    title,
    html,
    format: isJsx ? "jsx" : undefined,
    rev: 0,
    revs: [html],
    updatedAt: Date.now(),
  };
  saveLocalAppPage(docObj);

  const appPayload: AppPayload = {
    v: 1,
    source: "html",
    title,
    doc: html,
    format: isJsx ? "jsx" : undefined,
    rev: 0,
    bytes,
    border: true,
    network: BOT_HTML_NETWORK,
  };

  return { isApp: true, appPayload, cleanText, pageDoc: docObj };
}

export interface WebChatBotInfo {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  modelSelection?: { instanceId?: string; model?: string };
  messages?: readonly Message[];
  color?: MausColor;
}

export async function callMultiProviderChat(
  threadId: string,
  userText: string,
  botInfo: WebChatBotInfo,
  parentId: string | null,
  rawDispatch: (action: Action) => void,
  from?: { botId: string; name: string; color: MausColor }
): Promise<void> {
  const chosenInstance = botInfo.modelSelection?.instanceId;
  const chosenModel = botInfo.modelSelection?.model;

  const orKey = getLocalOpenRouterKey();
  const oaKey = getConfiguredProviderKey("openai");
  const antKey = getConfiguredProviderKey("anthropic");
  const gemKey = getConfiguredProviderKey("gemini");
  const grokKey = getConfiguredProviderKey("xai");
  const deepKey = getConfiguredProviderKey("deepseek");

  const history = (botInfo.messages ?? [])
    .filter((m) => (m.kind === "text" || m.kind === "app") && typeof m.text === "string" && m.text.trim().length > 0)
    .slice(-12)
    .map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("assistant" as const),
      content: m.text!,
    }));

  const systemPrompt = `You are ${botInfo.name || "GrabBot"}, ${botInfo.title || "AI Assistant"}. ${botInfo.description || ""}
When requested to build, create, or modify an interactive page, tool, dashboard, game, or calculator, output the full standalone HTML inside:
<grabbot-page title="Page Title">
<!DOCTYPE html>
<html>
...
</html>
</grabbot-page>`;

  const makeBotMessage = (text: string): Message => {
    const messageId = `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const parsed = parseGrabbotPage(text, threadId, messageId);

    if (parsed.isApp && parsed.appPayload) {
      return {
        id: messageId,
        role: "bot",
        kind: "app",
        text: parsed.cleanText || `Created app: ${parsed.appPayload.title}`,
        app: parsed.appPayload,
        at: Date.now(),
        parentId,
        ...(from ? { from } : {}),
      };
    }

    return {
      id: messageId,
      role: "bot",
      kind: "text",
      text,
      at: Date.now(),
      parentId,
      ...(from ? { from } : {}),
    };
  };

  if (chosenInstance === "openai" && oaKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${oaKey}` },
        body: JSON.stringify({
          model: chosenModel || "gpt-4o-mini",
          messages: [{ role: "system", content: systemPrompt }, ...history, { role: "user", content: userText }],
        }),
      });
      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (content) {
        rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(content) });
        return;
      }
      throw new Error(data.error?.message || `OpenAI HTTP ${res.status}`);
    } catch (e) {
      rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(`OpenAI Error: ${e instanceof Error ? e.message : String(e)}`) });
      return;
    }
  }

  if (chosenInstance === "claudeApi" && antKey) {
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": antKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: chosenModel || "claude-3-5-haiku-20241022",
          max_tokens: 4096,
          system: systemPrompt,
          messages: [...history, { role: "user", content: userText }],
        }),
      });
      const data = await res.json();
      const content = data.content?.[0]?.text;
      if (content) {
        rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(content) });
        return;
      }
      throw new Error(data.error?.message || `Anthropic HTTP ${res.status}`);
    } catch (e) {
      rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(`Anthropic Error: ${e instanceof Error ? e.message : String(e)}`) });
      return;
    }
  }

  if ((chosenInstance === "gemini" || (!chosenInstance && !orKey)) && gemKey) {
    try {
      const modelId = (chosenModel || "gemini-flash-latest").replace(/^models\//, "");
      const contents = [
        ...history.map((m) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }],
        })),
        { role: "user", parts: [{ text: userText }] },
      ];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "X-goog-api-key": gemKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
          }),
        },
      );
      const data = await res.json();
      const parts = data.candidates?.[0]?.content?.parts as Array<{ text?: string }> | undefined;
      const content = parts?.map((p) => p.text ?? "").join("") ?? "";
      if (content) {
        rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(content) });
        return;
      }
      throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
    } catch (e) {
      rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(`Gemini Error: ${e instanceof Error ? e.message : String(e)}`) });
      return;
    }
  }

  if (chosenInstance === "xaiApi" && grokKey) {
    try {
      const res = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${grokKey}` },
        body: JSON.stringify({
          model: chosenModel || "grok-beta",
          messages: [{ role: "system", content: systemPrompt }, ...history, { role: "user", content: userText }],
        }),
      });
      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (content) {
        rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(content) });
        return;
      }
      throw new Error(data.error?.message || `xAI HTTP ${res.status}`);
    } catch (e) {
      rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(`xAI Error: ${e instanceof Error ? e.message : String(e)}`) });
      return;
    }
  }

  if (chosenInstance === "deepseek" && deepKey) {
    try {
      const res = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${deepKey}` },
        body: JSON.stringify({
          model: chosenModel || "deepseek-chat",
          messages: [{ role: "system", content: systemPrompt }, ...history, { role: "user", content: userText }],
        }),
      });
      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (content) {
        rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(content) });
        return;
      }
      throw new Error(data.error?.message || `DeepSeek HTTP ${res.status}`);
    } catch (e) {
      rawDispatch({ type: "messageAdded", threadId, message: makeBotMessage(`DeepSeek Error: ${e instanceof Error ? e.message : String(e)}`) });
      return;
    }
  }

  if (!orKey) {
    rawDispatch({
      type: "messageAdded",
      threadId,
      message: {
        id: `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "bot",
        kind: "text",
        text: "Add your API key (OpenRouter, OpenAI, Anthropic, Gemini, Grok, or DeepSeek) in Settings (⚙️) → Keys to chat with your squad.",
        at: Date.now(),
        parentId,
        ...(from ? { from } : {}),
      },
    });
    return;
  }

  const primary = chosenModel || "deepseek/deepseek-chat";
  const candidateModels = [
    primary,
    "deepseek/deepseek-chat",
    "meta-llama/llama-3.3-70b-instruct",
    "anthropic/claude-3.5-sonnet",
    "qwen/qwen-2.5-72b-instruct",
    "openai/gpt-4o-mini",
  ];
  const uniqueCandidates = [...new Set(candidateModels)];

  let lastErr = "";
  for (const m of uniqueCandidates) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${orKey}`,
          "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "http://localhost",
          "X-Title": "GrabBots",
        },
        body: JSON.stringify({
          model: m,
          messages: [
            { role: "system", content: systemPrompt },
            ...history,
            { role: "user", content: userText },
          ],
        }),
      });
      const data = await res.json();
      if (data.choices?.[0]?.message?.content) {
        rawDispatch({
          type: "messageAdded",
          threadId,
          message: makeBotMessage(data.choices[0].message.content),
        });
        return;
      }
      if (data.error?.message) {
        throw new Error(data.error.message);
      }
      if (!res.ok) {
        throw new Error(`OpenRouter HTTP ${res.status}: ${res.statusText}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      lastErr = msg;
      if (
        msg.includes("allowed providers") ||
        msg.includes("No allowed providers") ||
        msg.includes("not available") ||
        msg.includes("not found")
      ) {
        continue;
      }
      break;
    }
  }

  rawDispatch({
    type: "messageAdded",
    threadId,
    message: {
      id: `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: "bot",
      kind: "text",
      text: `OpenRouter error: ${lastErr}`,
      at: Date.now(),
      parentId,
      ...(from ? { from } : {}),
    },
  });
}
