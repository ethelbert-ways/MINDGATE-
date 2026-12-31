import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen bg-mist lg:grid-cols-[1fr_.85fr]">
      <section className="flex items-center justify-center px-6 py-14"><AuthForm mode="register" /></section>
      <aside className="relative hidden overflow-hidden bg-ink px-12 py-16 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 top-20 h-80 w-80 rounded-full bg-violet/35 blur-3xl" />
        <p className="relative text-xs font-semibold tracking-[.22em] text-signal">MINDGATE / PERSONAL</p>
        <div className="relative max-w-xl"><p className="text-sm text-white/45">A NEW PERSPECTIVE ON HUMAN DEVELOPMENT</p><h2 className="mt-6 text-5xl font-semibold leading-tight tracking-[-.05em]">Potential is a process, not a label.</h2><p className="mt-6 max-w-md text-sm leading-7 text-white/55">Start with curiosity. Explore your approach to meaningful challenges. Build an understanding that can evolve over time.</p></div>
        <p className="relative text-xs text-white/35">A project by Ethel-devs.</p>
      </aside>
    </main>
  );
}
