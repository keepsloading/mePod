import { useEffect, useState } from "react";

const PROBE_TIMEOUT_MS = 4000;
const ONLINE_POLL_MS = 15000;
const OFFLINE_POLL_MS = 5000;

/**
 * Reflects device network connectivity in the iPod battery indicator:
 * - Online: 100% charged and plugged in
 * - Offline: Low battery (15%, red warning) and unplugged
 */
const useBattery = () => {
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    let activeController: AbortController | null = null;
    let timerId: number | null = null;

    const scheduleNext = (online: boolean) => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (cancelled || document.visibilityState !== "visible") return;
      timerId = window.setTimeout(
        () => {
          void verifyConnectivity();
        },
        online ? ONLINE_POLL_MS : OFFLINE_POLL_MS
      );
    };

    const verifyConnectivity = async () => {
      if (cancelled) return;

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setIsOnline(false);
        scheduleNext(false);
        return;
      }

      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        PROBE_TIMEOUT_MS
      );

      let reachable = false;
      try {
        // /api/* is NetworkOnly in the service worker, so this tests real connectivity.
        const response = await fetch("/api/health", {
          method: "HEAD",
          cache: "no-store",
          signal: controller.signal,
        });
        reachable = response.ok;
      } catch {
        reachable = false;
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (!cancelled) {
        setIsOnline(reachable);
        scheduleNext(reachable);
      }
    };

    const handleOffline = () => {
      activeController?.abort();
      setIsOnline(false);
      scheduleNext(false);
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void verifyConnectivity();
      } else if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    void verifyConnectivity();
    window.addEventListener("online", verifyConnectivity);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      cancelled = true;
      activeController?.abort();
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      window.removeEventListener("online", verifyConnectivity);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, []);

  return {
    chargePercent: isOnline ? 100 : 15,
    isCharging: isOnline,
  };
};

export default useBattery;
