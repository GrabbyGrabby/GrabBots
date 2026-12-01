// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LocalApp } from "../../../shared/local-apps";
import { LocalAppCard } from "./LocalAppCard";
import { LocalAppMark } from "./LocalAppMark";
import { LocalAppsSection } from "./LocalAppsSection";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fixture = vi.hoisted(() => ({
  state: {
    bots: [{ id: "bot-1", name: "Coder Bot", color: "blue", threadId: "thread-1" }],
    groups: [],
  },
  dispatch: vi.fn(),
  apps: [] as LocalApp[],
  deleteCalls: [] as string[],
  renameCalls: [] as { id: string; name: string }[],
}));

vi.mock("@/state/store", () => ({
  useStore: () => ({ state: fixture.state, dispatch: fixture.dispatch }),
}));

vi.mock("@/lib/local-apps", () => ({
  useLocalApps: () => ({
    phase: "ready",
    apps: fixture.apps,
    refresh: vi.fn(),
  }),
  deleteLocalApp: async (id: string) => {
    fixture.deleteCalls.push(id);
  },
  renameLocalApp: async (id: string, name: string) => {
    fixture.renameCalls.push({ id, name });
  },
  pinLocalAppRev: vi.fn(),
}));

let root: Root;
let host: HTMLElement;

const SAMPLE_APP: LocalApp = {
  id: "la_1234567890abcdef",
  name: "Expense Tracker",
  botId: "bot-1",
  bot: { name: "Coder Bot", color: "blue" },
  threadId: "thread-1",
  messageId: "msg-1",
  versions: [{ rev: 0, at: 1000 }, { rev: 1, at: 2000 }],
  rev: 1,
  createdAt: 1000,
  updatedAt: 2000,
  manifest: { name: "Expense Tracker" },
  chat: true,
};

beforeEach(() => {
  fixture.apps = [SAMPLE_APP];
  fixture.deleteCalls.length = 0;
  fixture.renameCalls.length = 0;
  fixture.dispatch.mockReset();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("LocalApps UI components", () => {
  it("renders LocalAppMark with initial letter", () => {
    act(() => {
      root.render(createElement(LocalAppMark, { name: "Calculator" }));
    });
    expect(host.textContent).toContain("C");
  });

  it("renders LocalAppCard with title and bot details", () => {
    act(() => {
      root.render(
        createElement(LocalAppCard, {
          app: SAMPLE_APP,
          onOpen: vi.fn(),
          onDelete: async () => {},
        })
      );
    });
    expect(host.querySelector("h2")?.textContent).toBe("Expense Tracker");
    expect(host.textContent).toContain("Coder Bot");
    expect(host.textContent).toContain("Local App");
  });

  it("renders LocalAppsSection listing saved apps", () => {
    act(() => {
      root.render(createElement(LocalAppsSection, {}));
    });
    expect(host.textContent).toContain("Saved Local Apps");
    expect(host.textContent).toContain("Expense Tracker");
  });
});
