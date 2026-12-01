import { useCallback, useEffect, useRef, useState } from "react";
import type { BotComputerRow } from "../../shared/bot-computers";
import { fetchBotComputers, fetchDevicesOverview, type DevicesOverview } from "./devices";

const DEVICES_POLL_INTERVAL_MS = 15_000;

export function useBotComputers(): {
  phase: "loading" | "ready";
  rows: BotComputerRow[];
  refresh(): void;
} {
  const [phase, setPhase] = useState<"loading" | "ready">("loading");
  const [rows, setRows] = useState<BotComputerRow[]>([]);
  const mounted = useRef(true);

  const refresh = useCallback(() => {
    void fetchBotComputers().then((data) => {
      if (mounted.current) {
        setRows(data);
        setPhase("ready");
      }
    });
  }, []);

  useEffect(() => {
    mounted.current = true;
    refresh();
    const interval = setInterval(refresh, DEVICES_POLL_INTERVAL_MS);
    return () => {
      mounted.current = false;
      clearInterval(interval);
    };
  }, [refresh]);

  return { phase, rows, refresh };
}

export function useDevicesOverview(): {
  phase: "loading" | "ready";
  overview: DevicesOverview | null;
  refresh(): void;
} {
  const [phase, setPhase] = useState<"loading" | "ready">("loading");
  const [overview, setOverview] = useState<DevicesOverview | null>(null);
  const mounted = useRef(true);

  const refresh = useCallback(() => {
    void fetchDevicesOverview().then((data) => {
      if (mounted.current) {
        setOverview(data);
        setPhase("ready");
      }
    });
  }, []);

  useEffect(() => {
    mounted.current = true;
    refresh();
    const interval = setInterval(refresh, DEVICES_POLL_INTERVAL_MS);
    return () => {
      mounted.current = false;
      clearInterval(interval);
    };
  }, [refresh]);

  return { phase, overview, refresh };
}

export function useBotComputerRow(botId: string, threadId?: string): BotComputerRow | undefined {
  const { rows } = useBotComputers();
  return rows.find((r) => r.botId === botId && (!threadId || r.threadId === threadId || !r.threadId));
}
