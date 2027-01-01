"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Role = "admin" | "reviewer";
type RoleRpcClient = {
  rpc: (name: "admin_set_staff_role", args: { p_email: string; p_role: Role | null }) =>
    Promise<{ data: boolean | null; error: { message: string } | null }>;
};

export function StaffRoleControls() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("reviewer");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function changeRole(nextRole: Role | null) {
    if (!email.trim()) { setError("Enter the exact email address for the account."); return; }
    if (nextRole === null && !window.confirm("Remove staff access from this account?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const client = createClient() as unknown as RoleRpcClient;
      const { error: rpcError } = await client.rpc("admin_set_staff_role", {
        p_email: email.trim(), p_role: nextRole
      });
      if (rpcError) throw new Error(rpcError.message);
      setMessage(nextRole ? `Access updated: ${email.trim()} is now ${nextRole}.` : `Staff access removed from ${email.trim()}.`);
      setEmail("");
      router.refresh();
    } catch (err) {
      const code = err instanceof Error ? err.message : "Unable to update staff access.";
      const messages: Record<string,string> = {
        USER_NOT_FOUND: "No account was found with that email address.",
        LAST_ADMIN_PROTECTED: "The final administrator cannot be removed or demoted.",
        SELF_ROLE_REMOVAL_BLOCKED: "You cannot remove your own staff access here.",
        ADMIN_REQUIRED: "Only an administrator can change staff roles."
      };
      setError(messages[code] || code);
    } finally { setBusy(false); }
  }

  return <section className="rounded-2xl border border-ink/10 bg-white p-6">
    <h2 className="text-lg font-semibold">Grant or change staff access</h2>
    <p className="mt-2 text-sm leading-6 text-ink/55">Use the exact email address of an existing, verified MindGate account. Administrators can manage the platform; reviewers can inspect user reports but cannot manage roles or retry background jobs.</p>
    <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_180px]">
      <label className="block"><span className="mb-2 block text-xs font-semibold text-ink/55">ACCOUNT EMAIL</span><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="person@example.com" className="w-full rounded-xl border border-ink/15 bg-mist px-4 py-3 text-sm outline-none focus:border-violet"/></label>
      <label className="block"><span className="mb-2 block text-xs font-semibold text-ink/55">STAFF ROLE</span><select value={role} onChange={e=>setRole(e.target.value as Role)} className="w-full rounded-xl border border-ink/15 bg-mist px-4 py-3 text-sm outline-none focus:border-violet"><option value="reviewer">Reviewer</option><option value="admin">Administrator</option></select></label>
    </div>
    <div className="mt-4 flex flex-wrap gap-3">
      <button disabled={busy} onClick={()=>changeRole(role)} className="rounded-full bg-ink px-5 py-3 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Grant / update role"}</button>
      <button disabled={busy} onClick={()=>changeRole(null)} className="rounded-full border border-rose-200 px-5 py-3 text-xs font-semibold text-rose-700 disabled:opacity-50">Remove staff access</button>
    </div>
    {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="mt-4 text-sm text-emerald-700">{message}</p>}
    <p className="mt-4 text-xs leading-5 text-ink/40">Safeguards: role changes are audit-logged, self-removal is blocked, and the final administrator is protected from removal or demotion.</p>
  </section>;
}
