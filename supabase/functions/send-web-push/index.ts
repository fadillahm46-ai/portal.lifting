// Supabase Edge Function: send-web-push
// Mengirim Web Push VAPID (Background Notification) ke HP Android, iOS PWA, & Desktop
// Deploy di Supabase Dashboard -> Edge Functions -> send-web-push (MATIKAN Verify JWT / OFF)
// Secrets yang wajib diset di Supabase:
//   - VAPID_PUBLIC_KEY
//   - VAPID_PRIVATE_KEY
//   - VAPID_SUBJECT          (mis. mailto:admin@portallifting.com)
//   - PUSH_WEBHOOK_SECRET    (harus sama persis dengan x-push-secret di setup_web_push.sql)
//   - SUPABASE_URL           (otomatis tersedia di Supabase Edge Runtime)
//   - SUPABASE_SERVICE_ROLE_KEY (otomatis tersedia di Supabase Edge Runtime)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-push-secret",
};

interface OrderRecord {
  no_wo?: string;
  kategori?: string;
  nrp_pemohon?: string;
  nama_pemohon?: string;
  perusahaan?: string;
  tgl_pelaksanaan?: string;
  jam_pelaksanaan?: string;
  lokasi_angkat?: string;
  status?: string;
  unit?: string;
  operator?: string;
  rigger?: string;
  rigger2?: string;
  alasan_telat?: string;
}

interface PushSub {
  id: number;
  endpoint: string;
  user_key: string;
  nama: string;
  role: string;
  p256dh: string;
  auth: string;
}

function normalizeName(str?: string): string {
  return String(str || "")
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeRole(role?: string): string {
  return String(role || "").toUpperCase().trim();
}

function isGlOrAdminRole(role: string): boolean {
  return ["ADMIN", "GL", "GROUP LEADER", "LEADER"].includes(role);
}

function isMpRole(role: string): boolean {
  return ["MANPOWER", "MP", "OPERATOR", "RIGGER"].includes(role);
}

function getTodayWitaDateString(): string {
  // Waktu WITA (UTC+8) dengan batas shift 05:00 pagi mengikuti aplikasi
  const witaNow = new Date(Date.now() + 8 * 60 * 60 * 1000);
  if (witaNow.getUTCHours() < 5) {
    witaNow.setUTCDate(witaNow.getUTCDate() - 1);
  }
  return witaNow.toISOString().substring(0, 10);
}

function buildNotificationsForSub(
  sub: PushSub,
  eventType: string,
  newRec: OrderRecord,
  oldRec: OrderRecord | null
): { title: string; body: string; tag: string } | null {
  const role = normalizeRole(sub.role);
  const myNrp = String(sub.user_key || "").toUpperCase().trim();
  const myName = normalizeName(sub.nama);

  const wo = String(newRec.no_wo || "").trim();
  if (!wo) return null;

  const statusChanged = !oldRec || oldRec.status !== newRec.status;
  const op = normalizeName(newRec.operator);
  const rg1 = normalizeName(newRec.rigger);
  const rg2 = normalizeName(newRec.rigger2);
  const isAssignedToMe = Boolean(myName && (op === myName || rg1 === myName || rg2 === myName));

  const oldOp = oldRec ? normalizeName(oldRec.operator) : "";
  const oldRg1 = oldRec ? normalizeName(oldRec.rigger) : "";
  const oldRg2 = oldRec ? normalizeName(oldRec.rigger2) : "";
  const wasAssignedToMe = Boolean(myName && (oldOp === myName || oldRg1 === myName || oldRg2 === myName));
  const newlyAssigned = isAssignedToMe && !wasAssignedToMe;

  const ownerNrp = String(newRec.nrp_pemohon || "").toUpperCase().trim();
  const isOrderOwner = Boolean(myNrp && ownerNrp && myNrp === ownerNrp);

  // 1. NOTIFIKASI UNTUK ADMIN & GL
  if (isGlOrAdminRole(role)) {
    if (eventType === "INSERT") {
      return {
        title: "Orderan Baru Masuk!",
        body: `${wo} (${newRec.kategori || "Armada"}) dari ${newRec.nama_pemohon || "User"} (${newRec.perusahaan || "-"}).`,
        tag: `wo-new-${wo}`,
      };
    }
    if (eventType === "UPDATE" && statusChanged) {
      if (newRec.status === "COMPLETED") {
        return {
          title: "Job Selesai Dikerjakan!",
          body: `${wo} (${newRec.unit || "-"}) telah diselesaikan oleh ${newRec.operator || "MP"}.`,
          tag: `wo-done-${wo}`,
        };
      }
      if (newRec.status === "PENDING") {
        return {
          title: "Job Dipending di Lapangan!",
          body: `${wo} dipending. Memerlukan penanganan / validasi shift berikutnya.`,
          tag: `wo-pend-${wo}`,
        };
      }
      if (newRec.status === "CANCELED") {
        return {
          title: "Job Dibatalkan!",
          body: `${wo} telah dibatalkan oleh lapangan.`,
          tag: `wo-cancel-${wo}`,
        };
      }
      if (newRec.status === "ON PROGRESS" && oldRec?.status === "OPEN") {
        return {
          title: "Job Di-Pickup Lapangan!",
          body: `${wo} (${newRec.unit || "-"}) mulai dikerjakan oleh kru.`,
          tag: `wo-prog-${wo}`,
        };
      }
      if (["SCHEDULED", "UNSCHEDULED"].includes(String(newRec.status || ""))) {
        return {
          title: "Order Butuh Validasi!",
          body: `${wo} memerlukan penugasan unit atau approval GL.`,
          tag: `wo-val-${wo}`,
        };
      }
    }
  }

  // 2. NOTIFIKASI UNTUK MANPOWER (OPERATOR & RIGGER)
  if (isMpRole(role) && isAssignedToMe) {
    // Pekerjaan bertanggal masa depan (besok/minggu depan) tidak membunyikan HP MP sampai harinya tiba
    const schedDate = newRec.tgl_pelaksanaan ? String(newRec.tgl_pelaksanaan).substring(0, 10) : "";
    if (schedDate && /^\d{4}-\d{2}-\d{2}$/.test(schedDate) && schedDate > getTodayWitaDateString()) {
      return null;
    }
    const isActiveState = ["OPEN", "ON PROGRESS", "SCHEDULED"].includes(String(newRec.status || ""));
    if ((eventType === "INSERT" || newlyAssigned || (statusChanged && isActiveState)) && isActiveState) {
      return {
        title: "Penugasan Job Baru!",
        body: `${wo} (${newRec.kategori || "Armada"}) - Unit: ${newRec.unit || "-"}. Lokasi: ${newRec.lokasi_angkat || "-"}. Segera Pickup Job.`,
        tag: `wo-assign-${wo}`,
      };
    }
    if (statusChanged && newRec.status === "CANCELED") {
      return {
        title: "Job Dibatalkan",
        body: `Job ${wo} yang ditugaskan kepada Anda telah dibatalkan.`,
        tag: `wo-mp-cancel-${wo}`,
      };
    }
    if (statusChanged && newRec.status === "PENDING") {
      return {
        title: "Job Dipending",
        body: `Job ${wo} ditandai pending. Menunggu validasi GL.`,
        tag: `wo-mp-pend-${wo}`,
      };
    }
  }

  // 3. NOTIFIKASI UNTUK USER (PEMOHON)
  if (isOrderOwner) {
    if (eventType === "INSERT" && wo.includes("-L")) {
      return {
        title: "Order Lanjutan Diterbitkan!",
        body: `Order ${wo} otomatis dibuat untuk melanjutkan pekerjaan sebelumnya.`,
        tag: `wo-lanjutan-${wo}`,
      };
    }
    if (statusChanged) {
      let userMsg = "";
      if (newRec.status === "OPEN") {
        userMsg = `Order ${wo} telah divalidasi (OPEN) dengan unit ${newRec.unit || "-"}. Menunggu pickup tim lapangan.`;
      } else if (newRec.status === "ON PROGRESS") {
        userMsg = `Order ${wo} sedang dikerjakan oleh unit ${newRec.unit || "-"} (${newRec.operator || "Operator"}).`;
      } else if (newRec.status === "COMPLETED") {
        userMsg = `Order ${wo} telah selesai dikerjakan (COMPLETED). Terima kasih.`;
      } else if (newRec.status === "PENDING") {
        userMsg = `Order ${wo} dipending. Menunggu penanganan shift berikutnya.`;
      } else if (newRec.status === "CANCELED") {
        userMsg = `Order ${wo} telah dibatalkan${newRec.alasan_telat ? ": " + newRec.alasan_telat : "."}`;
      } else if (newRec.status === "SCHEDULED" && oldRec?.status === "UNSCHEDULED") {
        userMsg = `Order ${wo} telah dijadwalkan untuk ${newRec.tgl_pelaksanaan || "-"}.`;
      }

      if (userMsg) {
        return {
          title: `Update Order: ${newRec.status}`,
          body: userMsg,
          tag: `wo-user-${wo}-${newRec.status}`,
        };
      }
    }
  }

  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 1. Validasi Webhook Secret
    const expectedSecret = Deno.env.get("PUSH_WEBHOOK_SECRET") || "";
    const providedSecret = req.headers.get("x-push-secret") || "";
    if (!expectedSecret || providedSecret !== expectedSecret) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Konfigurasi VAPID
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY") || "";
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@portallifting.com";
    if (!vapidPublicKey || !vapidPrivateKey) {
      return new Response(JSON.stringify({ error: "VAPID keys belum dikonfigurasi" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    // 3. Parse Body dari Trigger pg_net
    const body = await req.json();
    const eventType: string = String(body.eventType || "INSERT").toUpperCase();
    const newRec: OrderRecord = body.record || {};
    const oldRec: OrderRecord | null = body.old_record || null;

    if (!newRec || !newRec.no_wo) {
      return new Response(JSON.stringify({ ok: true, skipped: "no_wo kosong" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 4. Ambil seluruh perangkat aktif dari push_subscriptions
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: subs, error: subErr } = await supabase
      .from("push_subscriptions")
      .select("id, endpoint, user_key, nama, role, p256dh, auth")
      .eq("is_active", true);

    if (subErr || !Array.isArray(subs) || subs.length === 0) {
      return new Response(JSON.stringify({ ok: true, sent: 0, reason: "Tidak ada subscriber aktif" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 5. Kirim Web Push paralel hanya ke target yang relevan + Auto-cleanup 404/410
    const deadSubIds: number[] = [];
    let sentCount = 0;
    let skippedCount = 0;

    await Promise.all(
      (subs as PushSub[]).map(async (sub) => {
        const notif = buildNotificationsForSub(sub, eventType, newRec, oldRec);
        if (!notif) {
          skippedCount++;
          return;
        }

        const payload = JSON.stringify({
          title: notif.title,
          body: notif.body,
          tag: notif.tag,
          url: `./#monitoring`,
          data: {
            url: `./#monitoring`,
            no_wo: newRec.no_wo,
            status: newRec.status || "",
          },
        });

        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload,
            { TTL: 86400 } // Berlaku 24 jam jika HP sedang mati/offline
          );
          sentCount++;
        } catch (err: unknown) {
          const statusCode = (err as { statusCode?: number })?.statusCode;
          // Auto-cleanup endpoint mati/unsubscribed (404 / 410) agar hemat kuota
          if (statusCode === 404 || statusCode === 410) {
            deadSubIds.push(sub.id);
          } else {
            console.warn(`Gagal kirim push ke ${sub.user_key} (status ${statusCode}):`, err);
          }
        }
      })
    );

    if (deadSubIds.length > 0) {
      await supabase
        .from("push_subscriptions")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .in("id", deadSubIds);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        no_wo: newRec.no_wo,
        sent: sentCount,
        skipped: skippedCount,
        cleaned_dead: deadSubIds.length,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
