import Link from "next/link";
import { ResetPasswordForm } from "@/components/password-recovery";

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-6 py-16">
      <section className="w-full max-w-md rounded-3xl border border-ink/10 bg-white p-8 sm:p-10">
        <Link href="/" className="text-sm font-semibold text-violet">← MindGate</Link>
        <p className="mt-10 text-xs font-semibold tracking-[.2em] text-violet">ACCOUNT RECOVERY</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">Choose a new password.</h1>
        <p className="mt-3 text-sm leading-6 text-ink/60">Use at least eight characters. You will be returned to your private workspace after the update.</p>
        <ResetPasswordForm />
      </section>
    </main>
  );
}
