"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
type NotificationItem = { id: string; title: string; body: string; href: string; created_at: string; read_at: string | null };
function decodeApplicationServerKey(value: string) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const decoded = window.atob((value + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(decoded, (character) => character.charCodeAt(0));
}
export function NotificationCenter({ userId }: { userId: string }) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const unread = useMemo(() => items.filter((item) => !item.read_at).length, [items]);
  const refresh = useCallback(async () => {
    const response = await fetch("/api/notifications", { cache: "no-store" });
    if (response.ok) { const payload = await response.json(); setItems(payload.notifications || []); }
  }, []);
  useEffect(() => {
    void refresh();
    const supabase = createClient();
    const channel = supabase.channel("mindgate-notifications-" + userId).on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: "user_id=eq." + userId }, () => void refresh()).subscribe();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 45000);
    return () => { window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [refresh, userId]);
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);
  async function markRead(id: string) {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setItems((current) => current.map((item) => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
  }
  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) });
    setItems((current) => current.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })));
  }
  async function enablePush() {
    setBusy(true); setNotice("");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) { setNotice("This browser does not support background push. In-app alerts remain available."); return; }
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) { setNotice("Background push is not configured yet. In-app alerts are active."); return; }
      if (await Notification.requestPermission() !== "granted") { setNotice("Notifications were not enabled. Check your browser settings."); return; }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeApplicationServerKey(publicKey) });
      const response = await fetch("/api/push-subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(subscription.toJSON()) });
      if (!response.ok) throw new Error("Could not save this device's settings.");
      setNotice("Push alerts are enabled on this device.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to enable push alerts."); }
    finally { setBusy(false); }
  }
  return <div ref={containerRef} className="relative shrink-0">
    <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-controls="mindgate-notification-panel" className="whitespace-nowrap rounded-full border border-ink/15 bg-white px-3 py-2 text-xs font-semibold transition hover:border-violet">
      Notifications{unread > 0 && <span className="ml-2 rounded-full bg-violet px-2 py-0.5 text-[10px] text-white">{unread}</span>}
    </button>
    {open && <section id="mindgate-notification-panel" aria-label="Your notifications" className="fixed left-3 right-3 top-[calc(env(safe-area-inset-top)+4.5rem)] z-50 flex max-h-[min(72vh,38rem)] flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[min(92vw,24rem)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b p-4"><p className="text-sm font-semibold">Notifications <span className="text-ink/45">· {unread} unread</span></p><button type="button" onClick={markAllRead} className="text-[11px] font-semibold text-violet">Mark all read</button></header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {!items.length ? <p className="p-6 text-sm text-ink/50">Important updates will appear here.</p> : items.map((item) => <button type="button" key={item.id} onClick={() => { void markRead(item.id); setOpen(false); router.push(item.href); }} className={"block w-full border-b p-4 text-left transition hover:bg-mist " + (!item.read_at ? "bg-violet/[.04]" : "")}>
          <span className="block break-words text-sm font-semibold">{item.title}</span><span className="mt-1 block break-words text-xs leading-5 text-ink/60">{item.body}</span><span className="mt-2 block text-[10px] text-ink/35">{new Date(item.created_at).toLocaleString()}</span>
        </button>)}
      </div>
      <footer className="border-t p-3"><button type="button" onClick={() => void enablePush()} disabled={busy} className="w-full rounded-xl bg-ink px-4 py-3 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Enabling…" : "Enable push alerts on this device"}</button>{notice && <p role="status" className="mt-2 break-words text-[11px] text-ink/55">{notice}</p>}</footer>
    </section>}
  </div>;
}
