"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AuthFormProps = { mode: "login" | "register" };

function getAuthRedirectUrl() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
  return new URL("/auth/callback", siteUrl).toString();
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [aiConsent, setAiConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [canResendVerification, setCanResendVerification] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    setCanResendVerification(false);

    const supabase = createClient();
    try {
      if (isRegister) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: {
              display_name: name.trim(),
              accepted_terms: terms,
              accepted_privacy: privacy,
              accepted_ai_processing: aiConsent
            },
            emailRedirectTo: getAuthRedirectUrl()
          }
        });

        if (signUpError) throw signUpError;

        if (!data.session) {
          setMessage("Your account request is ready. Check your inbox for the verification link, then return here to sign in.");
        } else {
          router.replace("/dashboard");
          router.refresh();
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password
        });
        if (signInError) {
          if (signInError.code === "email_not_confirmed") setCanResendVerification(true);
          throw signInError;
        }
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: resendError } = await createClient().auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: getAuthRedirectUrl() }
      });
      if (resendError) throw resendError;
      setMessage("A fresh verification link has been sent. Check your inbox.");
      setCanResendVerification(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to resend the verification email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-9">
        <Link href="/" className="inline-flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-sm font-bold text-signal">M</span>
          <span className="text-lg font-semibold tracking-tight text-ink">mindgate<span className="text-violet">.</span></span>
        </Link>
        <p className="mt-10 text-xs font-semibold tracking-[.2em] text-violet">{isRegister ? "YOUR NEXT CHAPTER" : "WELCOME BACK"}</p>
        <h1 className="mt-3 break-words text-3xl font-semibold tracking-[-.045em] text-ink sm:text-4xl">{isRegister ? "Create your space." : "Continue your journey."}</h1>
        <p className="mt-3 text-sm leading-6 text-ink/60">{isRegister ? "A place to explore your thinking, reflect on what you demonstrate, and keep developing." : "Sign in to return to your private MindGate workspace."}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {isRegister && (
          <label className="block text-sm font-medium text-ink">
            Display name
            <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={60} autoComplete="name" className="mt-2 w-full rounded-xl border border-ink/15 bg-white px-4 py-3.5 outline-none transition focus:border-violet focus:ring-4 focus:ring-violet/10" placeholder="How should we address you?" />
          </label>
        )}
        <label className="block text-sm font-medium text-ink">
          Email address
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" className="mt-2 w-full rounded-xl border border-ink/15 bg-white px-4 py-3.5 outline-none transition focus:border-violet focus:ring-4 focus:ring-violet/10" placeholder="you@example.com" />
        </label>
        <label className="block text-sm font-medium text-ink">
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete={isRegister ? "new-password" : "current-password"} className="mt-2 w-full rounded-xl border border-ink/15 bg-white px-4 py-3.5 outline-none transition focus:border-violet focus:ring-4 focus:ring-violet/10" placeholder="At least 8 characters" />
        </label>

        {isRegister && (
          <div className="space-y-3 rounded-2xl bg-white/75 p-4 text-xs leading-5 text-ink/65">
            <label className="flex items-start gap-3"><input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} required className="mt-1 accent-violet" /><span>I agree to the <Link className="font-semibold text-violet underline" href="/terms" target="_blank" rel="noopener noreferrer">Terms of Service</Link>.</span></label>
            <label className="flex items-start gap-3"><input type="checkbox" checked={privacy} onChange={(event) => setPrivacy(event.target.checked)} required className="mt-1 accent-violet" /><span>I have read the <Link className="font-semibold text-violet underline" href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Notice</Link>.</span></label>
            <label className="flex items-start gap-3"><input type="checkbox" checked={aiConsent} onChange={(event) => setAiConsent(event.target.checked)} required className="mt-1 accent-violet" /><span>I understand that assessment responses are processed by an AI service to produce my requested observations. My responses will not be used to make an automatic decision about my eligibility for work, education or other opportunities.</span></label>
          </div>
        )}

        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {canResendVerification && <button type="button" onClick={resendVerification} disabled={busy || !email.trim()} className="w-full rounded-xl border border-violet/30 px-4 py-3 text-sm font-semibold text-violet disabled:opacity-50">Resend verification email</button>}\n        {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}

        <button type="submit" disabled={busy || (isRegister && (!terms || !privacy || !aiConsent))} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-semibold text-white transition hover:bg-violet disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"} <span aria-hidden="true">↗</span>
        </button>
      </form>

      {!isRegister && <p className="mt-4 text-right text-xs"><Link href="/forgot-password" className="font-semibold text-violet hover:underline">Forgot password?</Link></p> }
      <p className="mt-7 text-center text-sm text-ink/55">
        {isRegister ? "Already have an account?" : "New to MindGate?"}{" "}
        <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-violet hover:underline">{isRegister ? "Sign in" : "Create an account"}</Link>
      </p>
      <p className="mt-10 text-center text-[11px] leading-5 text-ink/40">MindGate offers developmental observations, not fixed labels or definitive judgments about a person.</p>
    </div>
  );
}
