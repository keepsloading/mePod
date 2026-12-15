import { useEffect, useState } from "react";

/**
 * Reflects device network connectivity in the iPod battery indicator:
 * - Online: 100% charged and plugged in
 * - Offline: Low battery (15%, red warning) and unplugged
 */
const useBattery = () => {
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    const syncNetworkStatus = () => {
      setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncNetworkStatus();
      }
    };

    syncNetworkStatus();
    window.addEventListener("online", syncNetworkStatus);
    window.addEventListener("offline", syncNetworkStatus);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("online", syncNetworkStatus);
      window.removeEventListener("offline", syncNetworkStatus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return {
    chargePercent: isOnline ? 100 : 15,
    isCharging: isOnline,
  };
};

export default useBattery;
