"use client";
import { useEffect, useState } from "react";
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
export function PwaRegister() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  useEffect(() => {
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => console.error("Service worker registration failed", error));
    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      if (!window.matchMedia("(display-mode: standalone)").matches) setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onInstallPrompt);
  }, []);
  if (!installPrompt) return null;
  return <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5">
    <button type="button" onClick={async () => { await installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null); }} className="pointer-events-auto max-w-[calc(100vw-1.5rem)] rounded-full border border-violet/25 bg-white px-4 py-3 text-xs font-semibold text-violet shadow-xl shadow-ink/10 transition hover:-translate-y-0.5 hover:border-violet focus-visible:outline-offset-4">Install MindGate</button>
  </div>;
}
