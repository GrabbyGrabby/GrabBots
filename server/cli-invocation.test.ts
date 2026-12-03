import { describe, expect, it } from "vitest";

import { cliCommand, cliPrefix } from "./cli-invocation.ts";

describe("cliPrefix", () => {
  it("prints commands the way the CLI was started", () => {
    expect(cliPrefix({}, "/home/me/.npm/_npx/1a2b/node_modules/grabbots/dist-server/grabbots.js")).toBe("npx grabbots");
    expect(cliPrefix({ npm_command: "exec" }, "/repo/node_modules/vitest/vitest.mjs"), "another tool run by npx").toBe("grabbots");
    expect(cliPrefix({ npm_lifecycle_event: "omb" }, "/repo/server/grabbots.ts")).toBe("pnpm omb");
    expect(cliPrefix({ OMB_CLI_PREFIX: "docker compose exec omb grabbots" }, "/app/dist-server/grabbots.js")).toBe("docker compose exec omb grabbots");
    expect(cliPrefix({}, "/usr/lib/node_modules/grabbots/dist-server/grabbots.js")).toBe("grabbots");
    expect(cliCommand("pair", {}, "C:\\Users\\me\\AppData\\Local\\npm-cache\\_npx\\9\\node_modules\\grabbots\\x.js")).toBe("npx grabbots pair");
  });
});
