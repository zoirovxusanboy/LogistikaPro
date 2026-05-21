"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef } from "react";
import L, { LatLngExpression, Map as LMap } from "leaflet";

interface Marker {
  position: LatLngExpression;
  label?: string;
  color?: string;
}

interface Props {
  center: LatLngExpression;
  zoom?: number;
  markers?: Marker[];
  routeGeometry?: { type: string; coordinates: number[][] } | null;
  height?: string | number;
  className?: string;
  onMapClick?: (lat: number, lng: number) => void;
}

function makeIcon(color: string = "#4f46e5") {
  return L.divIcon({
    className: "",
    html: `<div style="
      width:30px;height:30px;border-radius:50% 50% 50% 0;
      background:${color};transform:rotate(-45deg);
      border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.25);
      display:flex;align-items:center;justify-content:center;">
      <div style="width:10px;height:10px;border-radius:50%;background:#fff;transform:rotate(45deg)"></div>
    </div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });
}

export default function MapView({
  center,
  zoom = 13,
  markers = [],
  routeGeometry,
  height = 400,
  className,
  onMapClick,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LMap | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const onMapClickRef = useRef<typeof onMapClick>(onMapClick);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      zoomControl: true,
      fadeAnimation: false,
      zoomAnimation: false,
      markerZoomAnimation: false,
    }).setView(center, zoom);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);
    markerLayerRef.current = L.layerGroup().addTo(map);
    map.on("click", (e) => {
      onMapClickRef.current?.(e.latlng.lat, e.latlng.lng);
    });
    mapRef.current = map;
    return () => {
      try {
        map.off();
        map.remove();
      } catch {
        /* Strict-mode double-invoke yoki transition runtime'ida xato bo'lishi mumkin — yutamiz */
      }
      mapRef.current = null;
      markerLayerRef.current = null;
      routeLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, zoom, { animate: false });
  }, [center, zoom]);

  useEffect(() => {
    const layer = markerLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    markers.forEach((m) => {
      const marker = L.marker(m.position, { icon: makeIcon(m.color) });
      if (m.label) marker.bindTooltip(m.label, { direction: "top", offset: [0, -28] });
      marker.addTo(layer);
    });
  }, [markers]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }
    if (routeGeometry?.coordinates?.length) {
      const points: LatLngExpression[] = routeGeometry.coordinates.map(([lng, lat]) => [lat, lng]);
      const line = L.polyline(points, { color: "#4f46e5", weight: 5, opacity: 0.85 }).addTo(map);
      routeLayerRef.current = line;
      map.fitBounds(line.getBounds(), { padding: [40, 40], animate: false });
    }
  }, [routeGeometry]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ height: typeof height === "number" ? `${height}px` : height, width: "100%", borderRadius: "1rem", overflow: "hidden" }}
    />
  );
}
