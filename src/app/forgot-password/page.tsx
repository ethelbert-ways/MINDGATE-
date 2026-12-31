import Link from "next/link";
import { ForgotPasswordForm } from "@/components/password-recovery";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-6 py-16">
      <section className="w-full max-w-md rounded-3xl border border-ink/10 bg-white p-8 sm:p-10">
        <Link href="/" className="text-sm font-semibold text-violet">← MindGate</Link>
        <p className="mt-10 text-xs font-semibold tracking-[.2em] text-violet">ACCOUNT RECOVERY</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">Reset your password.</h1>
        <p className="mt-3 text-sm leading-6 text-ink/60">Enter the email address associated with your account. If it exists, we will send a secure reset link.</p>
        <ForgotPasswordForm />
        <p className="mt-7 text-center text-sm text-ink/55"><Link href="/login" className="font-semibold text-violet">Return to sign in</Link></p>
      </section>
    </main>
  );
}
