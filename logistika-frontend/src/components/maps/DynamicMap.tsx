"use client";

import dynamic from "next/dynamic";

export const DynamicMap = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="card flex items-center justify-center" style={{ height: 400 }}>
      <span className="text-text-soft">Xarita yuklanmoqda…</span>
    </div>
  ),
});

export default DynamicMap;
