"use client";

import { useRef, useState } from "react";
import { Upload, CheckCircle2, X, FileText, Loader2 } from "lucide-react";
import { uploadFile, staticUrl } from "@/lib/api";
import { useToast } from "./Toast";

interface Props {
  label: string;
  required?: boolean;
  accept?: string;
  /** Backend'dan qaytgan path (`/uploads/...`). Bo'sh stringga o'rnating tozalash uchun. */
  value: string;
  onChange: (path: string) => void;
}

export function FilePicker({ label, required, accept = "image/*,.pdf", value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  async function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const r = await uploadFile(file);
      onChange(r.url);
      toast({ variant: "success", title: "Yuklandi", body: file.name });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Xatolik";
      toast({ variant: "error", title: "Yuklab bo'lmadi", body: msg });
    } finally {
      setUploading(false);
    }
  }

  const isImage = value && /\.(jpe?g|png|webp|heic)$/i.test(value);

  return (
    <div className="space-y-1.5">
      <label className="label">{label}{required && <span className="text-danger-500"> *</span>}</label>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleSelect}
      />
      {!value ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-border hover:border-brand-500 hover:bg-brand-50 transition-colors rounded-xl py-6 text-sm font-medium text-text-soft disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Yuklanmoqda…
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" /> Faylni tanlash (rasm yoki PDF, &lt; 5MB)
            </>
          )}
        </button>
      ) : (
        <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface-2">
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={staticUrl(value)} alt="" className="h-14 w-14 rounded-lg object-cover shrink-0" />
          ) : (
            <div className="h-14 w-14 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
              <FileText className="h-6 w-6" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium flex items-center gap-1.5 text-success-600">
              <CheckCircle2 className="h-4 w-4" /> Yuklandi
            </div>
            <div className="text-xs text-text-mute truncate">{value.split("/").pop()}</div>
          </div>
          <button
            type="button"
            onClick={() => onChange("")}
            className="p-2 rounded-lg text-text-mute hover:text-danger-600 hover:bg-rose-50"
            title="O'chirish"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-xs link"
          >
            Almashtirish
          </button>
        </div>
      )}
    </div>
  );
}
