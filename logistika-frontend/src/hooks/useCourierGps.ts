"use client";

import { useEffect, useRef } from "react";
import { courier as courierApi } from "@/lib/services";

export function useCourierGps(enabled: boolean, orderId?: number) {
  const lastSentAt = useRef(0);
  const watchId = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || typeof navigator === "undefined" || !navigator.geolocation) return;

    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastSentAt.current < 8000) return;
        lastSentAt.current = now;
        courierApi
          .ping({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            speed_kmh: pos.coords.speed != null ? pos.coords.speed * 3.6 : undefined,
            heading: pos.coords.heading ?? undefined,
            accuracy_m: pos.coords.accuracy,
            order_id: orderId,
          })
          .catch(() => {});
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );

    return () => {
      if (watchId.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId.current);
      }
      watchId.current = null;
    };
  }, [enabled, orderId]);
}
