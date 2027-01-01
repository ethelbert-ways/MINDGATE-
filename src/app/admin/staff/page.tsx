import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StaffRoleControls } from "@/components/admin/staff-role-controls";

type StaffMember = { user_id: string; email: string | null; display_name: string; role: string; granted_at: string };
type StaffRpcClient = { rpc: (name: "admin_staff_directory") => Promise<{ data: unknown; error: { message: string } | null }> };

export default async function AdminStaffPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_mindgate_admin");
  if (!isAdmin) redirect("/dashboard");
  const client = supabase as unknown as StaffRpcClient;
  const { data, error } = await client.rpc("admin_staff_directory");
  const staff = (data || []) as StaffMember[];

  return <main className="min-h-screen bg-mist text-ink">
    <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6">
      <Link href="/admin" className="text-sm font-semibold text-violet">← Admin board</Link>
      <span className="text-sm font-semibold">MindGate / Staff governance</span>
    </nav>
    <section className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6">
      <p className="text-xs font-semibold tracking-[.2em] text-violet">ACCESS GOVERNANCE</p>
      <h1 className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-4xl">Staff roles</h1>
      <p className="mt-3 text-sm leading-7 text-ink/60">Keep administrative access limited to people who need it. Reviewer access is read-only for user reviews; administrator access includes operational controls and staff governance.</p>
      <div className="mt-8"><StaffRoleControls /></div>
      <section className="mt-10 rounded-2xl border border-ink/10 bg-white p-6">
        <h2 className="text-lg font-semibold">Current staff</h2>
        {error ? <p className="mt-4 text-sm text-rose-700">Unable to load the staff directory.</p> : !staff.length ? <p className="mt-4 text-sm text-ink/50">No staff roles are assigned.</p> : <div className="mt-4 divide-y divide-ink/8">{staff.map(person=><div key={person.user_id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm font-semibold">{person.display_name || "Unnamed account"}</p><p className="mt-1 break-all text-xs text-ink/50">{person.email}</p></div><div className="text-right"><span className="rounded-full bg-violet/10 px-3 py-1 text-xs font-semibold capitalize text-violet">{person.role}</span><p className="mt-2 text-[10px] text-ink/40">Granted {new Date(person.granted_at).toLocaleDateString()}</p></div></div>)}</div>}
      </section>
    </section>
  </main>;
}
