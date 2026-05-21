"use client";

import { useEffect, useState } from "react";
import { Phone, Mail, Truck, CheckCircle2, XCircle } from "lucide-react";
import { dispatcher } from "@/lib/services";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { ApiError, staticUrl } from "@/lib/api";
import type { CourierWithProfile } from "@/types/api";

export default function ActivationsPage() {
  const { toast } = useToast();
  const [list, setList] = useState<CourierWithProfile[] | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [interviewCalled, setInterviewCalled] = useState(false);
  const [busy, setBusy] = useState<"approve" | "reject" | "interview" | null>(null);

  function reload() {
    dispatcher.pendingCouriers().then(setList).catch(() => setList([]));
  }

  useEffect(() => {
    reload();
  }, []);

  async function decide(decision: "approved" | "rejected" | "interview_scheduled") {
    if (active == null) return;
    setBusy(decision === "approved" ? "approve" : decision === "rejected" ? "reject" : "interview");
    try {
      await dispatcher.reviewCourier(active, {
        decision,
        interview_notes: notes || undefined,
        interview_called: interviewCalled,
      });
      toast({ variant: "success", title: "Saqlandi" });
      setActive(null);
      setNotes("");
      setInterviewCalled(false);
      reload();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Bajarilmadi", body: msg });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Kuryer aktivatsiyalari</h1>
        <p className="text-text-soft">Kuryerga qo'ng'iroq qiling, savollar bering, keyin tasdiqlang yoki rad eting.</p>
      </div>

      {list === null ? (
        <FullPageSpinner />
      ) : list.length === 0 ? (
        <div className="card p-10 text-center text-text-soft">
          Aktivatsiya kutayotgan kuryer yo'q.
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {list.map((c) => {
            const p = c.courier_profile;
            const expanded = active === c.id;
            return (
              <div key={c.id} className={`card p-5 transition-all ${expanded ? "ring-2 ring-brand-500" : ""}`}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-12 w-12 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold text-lg">
                    {c.first_name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold">{c.first_name} {c.last_name || ""}</div>
                    <div className="text-xs text-text-mute">Status: {p?.status}</div>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-text-mute" /> {c.email}</div>
                  <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-text-mute" /> <a href={`tel:${c.phone_number}`} className="link">{c.phone_number}</a></div>
                  {p?.vehicle_type && <div className="flex items-center gap-2"><Truck className="h-4 w-4 text-text-mute" /> {p.vehicle_type} · {p.vehicle_plate}</div>}
                  {p?.licence_number && <div className="text-text-soft">Guvohnoma: <span className="font-medium text-text">{p.licence_number}</span></div>}
                  {p?.licence_photo_url && <a className="link" target="_blank" rel="noreferrer" href={staticUrl(p.licence_photo_url)}>Hujjat rasmi</a>}
                </div>

                <div className="mt-4">
                  {!expanded ? (
                    <Button block onClick={() => setActive(c.id)}>Ko'rib chiqish</Button>
                  ) : (
                    <div className="space-y-3 animate-slideUp">
                      <Textarea
                        label="Suhbat yozuvi (savollar, javoblar)"
                        placeholder="Mashina holati, tajribasi, ish vaqti..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={interviewCalled}
                          onChange={(e) => setInterviewCalled(e.target.checked)}
                          className="h-4 w-4 rounded border-border"
                        />
                        Telefon orqali bog'landim
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button variant="success" loading={busy === "approve"} onClick={() => decide("approved")}>
                          <CheckCircle2 className="h-4 w-4" /> Tasdiqlash
                        </Button>
                        <Button variant="danger" loading={busy === "reject"} onClick={() => decide("rejected")}>
                          <XCircle className="h-4 w-4" /> Rad etish
                        </Button>
                      </div>
                      <Button variant="ghost" block onClick={() => setActive(null)}>Yopish</Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
