import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type Num = number | string | null | undefined;

export function toNum(v: Num): number {
  if (v == null || v === "") return 0;
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

export function fixed(v: Num, digits = 2): string {
  return toNum(v).toFixed(digits);
}

export function formatUZS(value: Num): string {
  return new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 0 }).format(toNum(value)) + " so'm";
}

export function formatKm(km: Num): string {
  const n = toNum(km);
  if (!n) return "0 km";
  return `${n.toFixed(n < 10 ? 2 : 1)} km`;
}

export function formatMin(min: Num): string {
  const n = Math.round(toNum(min));
  if (!n) return "—";
  if (n < 60) return `${n} daqiqa`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} soat ${m} daqiqa` : `${h} soat`;
}

/** Backend `datetime.utcnow()` timezone'siz ISO yuboradi. Bunday string'larni UTC deb talqin qilamiz. */
export function parseServerDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const hasTz = /[zZ]|[+-]\d{2}:?\d{2}$/.test(iso);
  const d = new Date(hasTz ? iso : iso + "Z");
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatRelative(iso: string | null | undefined): string {
  const d = parseServerDate(iso);
  if (!d) return "—";
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 0 && diff > -60) return "hozirgina";
  if (diff < 60) return "hozirgina";
  if (diff < 3600) return `${Math.floor(diff / 60)} daq oldin`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} soat oldin`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} kun oldin`;
  return d.toLocaleDateString("uz-UZ");
}

export function formatDateTime(iso: string | null | undefined): string {
  const d = parseServerDate(iso);
  if (!d) return "—";
  return d.toLocaleString("uz-UZ", { dateStyle: "medium", timeStyle: "short" });
}

export function haversineKm(a: [number, number], b: [number, number]): number {
  const r = 6371;
  const toRad = (n: number) => (n * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(s));
}

interface NominatimResp {
  display_name?: string;
  address?: {
    road?: string;
    house_number?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
}

export async function reverseGeocode(lat: number, lng: number, signal?: AbortSignal): Promise<string | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=uz,ru,en`;
    const res = await fetch(url, {
      signal,
      headers: { Accept: "application/json", "Accept-Language": "uz,ru,en" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as NominatimResp;
    const a = data.address || {};
    const street = [a.road, a.house_number].filter(Boolean).join(" ");
    const district = a.neighbourhood || a.suburb;
    const city = a.city || a.town || a.village;
    const compact = [street, district, city].filter(Boolean).join(", ");
    return compact || data.display_name || null;
  } catch {
    return null;
  }
}
