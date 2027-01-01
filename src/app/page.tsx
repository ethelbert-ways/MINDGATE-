import Link from "next/link";
import { FeedbackForm } from "@/components/feedback-form";

const dimensions = [
  "Persistence",
  "Deep Thinking",
  "Cooperation",
  "Innovation",
  "Observation",
  "Ambition",
  "Consistency",
  "Growth Mindset",
  "Judgment & Open-mindedness",
  "Intellectual Responsibility",
  "Financial Intelligence"
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-mist text-ink">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 sm:py-7 lg:px-10">
        <Link href="/" className="flex items-center gap-3" aria-label="MindGate home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-sm font-bold text-signal">M</span>
          <span className="text-lg font-semibold tracking-tight">mindgate<span className="text-violet">.</span></span>
        </Link>
        <div className="hidden items-center gap-8 text-sm text-ink/65 md:flex">
          <a href="#approach" className="transition hover:text-ink">Our approach</a>
          <a href="#dimensions" className="transition hover:text-ink">What we explore</a>
          <a href="#principles" className="transition hover:text-ink">Our principles</a>
        </div>
        <div className="flex items-center gap-4"><Link href="/login" className="hidden text-sm font-semibold text-ink/65 transition hover:text-violet sm:inline">Sign in</Link><Link href="/register" className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white transition hover:bg-violet">Get started <span aria-hidden="true">↗</span></Link></div>
      </nav>

      <section className="relative mx-auto grid max-w-7xl gap-14 px-6 pb-24 pt-16 lg:grid-cols-[1.08fr_.92fr] lg:items-center lg:px-10 lg:pb-32 lg:pt-24">
        <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-violet/10 blur-3xl" />
        <div className="relative">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/70 px-4 py-2 text-xs font-medium tracking-wide text-ink/65">
            <span className="h-2 w-2 rounded-full bg-violet" /> A new perspective on human development
          </div>
          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
            Potential is not a label. <span className="text-violet">It&apos;s a process.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-8 text-ink/65">
            Understand how you think, discover what you can develop, and demonstrate your capabilities through meaningful challenges.
          </p>
          <div id="start" className="mt-10 flex flex-wrap items-center gap-4">
            <Link href="/register" className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-ink/10 transition hover:-translate-y-0.5 hover:bg-violet">Create your space <span aria-hidden="true">↗</span></Link>
            <span className="text-sm text-ink/50">Built around evidence, not assumptions.</span>
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-ink/10 pt-7 sm:mt-16 sm:gap-8">
            <div><p className="text-2xl font-semibold tracking-tight">11</p><p className="mt-1 text-xs text-ink/50">Dimensions explored</p></div>
            <div className="h-9 w-px bg-ink/10" />
            <div><p className="text-2xl font-semibold tracking-tight">01</p><p className="mt-1 text-xs text-ink/50">Person at the centre</p></div>
            <div className="h-9 w-px bg-ink/10" />
            <div><p className="text-2xl font-semibold tracking-tight">∞</p><p className="mt-1 text-xs text-ink/50">Room to develop</p></div>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -right-4 -top-8 h-40 w-40 rounded-full bg-signal/70 blur-2xl" />
          <div className="absolute -bottom-10 -left-8 h-44 w-44 rounded-full bg-violet/20 blur-3xl" />
          <div className="relative rounded-[2rem] border border-white bg-white/80 p-5 shadow-[0_30px_100px_-45px_rgba(16,20,30,.35)] backdrop-blur">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/8 px-2 pb-5">
              <div><p className="text-xs font-medium text-ink/45">MINDGATE / PERSONAL</p><p className="mt-1 text-sm font-semibold">A closer look at your thinking</p></div>
              <span className="rounded-full bg-signal/35 px-3 py-1.5 text-[10px] font-semibold tracking-wide">DEVELOPMENT</span>
            </div>
            <div className="grid gap-3 py-5 sm:grid-cols-2">
              <div className="rounded-2xl bg-ink p-5 text-white sm:row-span-2">
                <p className="text-xs text-white/50">Your journey</p>
                <div className="mt-10 flex h-28 items-end gap-2">
                  {[35, 52, 44, 68, 59, 82, 100].map((height, index) => <div key={index} className="flex-1 rounded-t-md bg-signal/90" style={{ height: `${height}%` }} />)}
                </div>
                <p className="mt-5 text-sm font-medium">Progress is a practice.</p>
                <p className="mt-1 text-xs leading-5 text-white/50">Notice patterns. Reflect. Keep developing.</p>
              </div>
              <div className="rounded-2xl bg-[#F0EEFF] p-5">
                <p className="text-xs text-ink/50">Explore</p><p className="mt-5 text-2xl font-semibold">Think</p><p className="mt-1 text-xs text-ink/55">Reason through open questions.</p>
                <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-violet/15"><div className="h-full w-2/3 rounded-full bg-violet" /></div>
              </div>
              <div className="rounded-2xl bg-[#F2F7E9] p-5">
                <p className="text-xs text-ink/50">Discover</p><p className="mt-5 text-2xl font-semibold">Grow</p><p className="mt-1 text-xs text-ink/55">Turn observations into action.</p>
                <div className="mt-5 flex gap-1.5"><span className="h-2 w-2 rounded-full bg-ink" /><span className="h-2 w-2 rounded-full bg-ink/30" /><span className="h-2 w-2 rounded-full bg-ink/15" /></div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-mist px-4 py-3 text-xs"><span className="text-ink/55">A profile that evolves with you</span><span className="font-semibold text-violet">Explore →</span></div>
          </div>
          <div className="absolute -right-3 top-1/2 hidden -translate-y-1/2 rounded-2xl border border-white bg-white px-4 py-3 shadow-xl sm:block"><p className="text-[10px] text-ink/45">THE MINDGATE PROMISE</p><p className="mt-1 text-xs font-semibold">Understand · Develop · Demonstrate</p></div>
        </div>
      </section>

      <section id="approach" className="bg-ink px-6 py-24 text-white lg:px-10">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <div><p className="text-xs font-semibold tracking-[.22em] text-signal">OUR APPROACH</p><h2 className="mt-5 text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">Look beyond what people say about themselves.</h2></div>
          <div className="grid gap-8 sm:grid-cols-2">
            <div className="border-t border-white/20 pt-5"><span className="text-sm text-signal">01 / Understand</span><h3 className="mt-5 text-xl font-semibold">Explore your thinking</h3><p className="mt-3 text-sm leading-7 text-white/55">Respond to open-ended challenges designed to reveal how you approach ideas, decisions and unfamiliar situations.</p></div>
            <div className="border-t border-white/20 pt-5"><span className="text-sm text-signal">02 / Develop</span><h3 className="mt-5 text-xl font-semibold">Build with intention</h3><p className="mt-3 text-sm leading-7 text-white/55">Use thoughtful observations and practical activities to identify areas worth strengthening.</p></div>
            <div className="border-t border-white/20 pt-5"><span className="text-sm text-signal">03 / Demonstrate</span><h3 className="mt-5 text-xl font-semibold">Show your reasoning</h3><p className="mt-3 text-sm leading-7 text-white/55">Make your approach visible through the quality of your explanations, decisions and reflections.</p></div>
            <div className="border-t border-white/20 pt-5"><span className="text-sm text-signal">04 / Reflect</span><h3 className="mt-5 text-xl font-semibold">Keep your history</h3><p className="mt-3 text-sm leading-7 text-white/55">Review observations over time without reducing a complex person to a single score.</p></div>
          </div>
        </div>
      </section>

      <section id="dimensions" className="mx-auto max-w-7xl px-6 py-24 lg:px-10">
        <div className="max-w-2xl"><p className="text-xs font-semibold tracking-[.22em] text-violet">THE DIMENSIONS</p><h2 className="mt-5 text-4xl font-semibold tracking-[-.04em] sm:text-5xl">Human capability has more than one dimension.</h2><p className="mt-5 leading-7 text-ink/60">MindGate explores a broad set of thinking and development dimensions. They are lenses for reflection, not permanent labels.</p></div>
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dimensions.map((dimension, index) => <div key={dimension} className="group flex items-center gap-4 rounded-2xl border border-ink/10 bg-white/60 p-5 transition hover:-translate-y-1 hover:border-violet/40 hover:bg-white"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-xs font-semibold text-violet">{String(index + 1).padStart(2, "0")}</span><span className="text-sm font-semibold">{dimension}</span><span className="ml-auto text-ink/25 transition group-hover:translate-x-1 group-hover:text-violet">↗</span></div>)}
        </div>
      </section>

      <section id="principles" className="px-6 pb-24 lg:px-10">
        <div className="mx-auto max-w-7xl rounded-[2rem] bg-[#E8E6FF] p-8 sm:p-14 lg:p-16">
          <p className="text-xs font-semibold tracking-[.22em] text-violet">A NOTE ON TRUST</p>
          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_.8fr] lg:items-end">
            <h2 className="text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">People are more than the results of an assessment.</h2>
            <p className="leading-7 text-ink/65">MindGate is designed to offer useful observations, not absolute judgments. Every assessment has limits. We aim to make those limits visible, protect personal information, and keep development in the hands of the individual.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10"><FeedbackForm source="landing" /></section>

      <footer className="border-t border-ink/10 px-6 py-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 text-xs text-ink/45 sm:flex-row"><span>© {new Date().getFullYear()} MindGate. A project by Ethel-devs.</span><span>Understand. Develop. Demonstrate.</span></div>
      </footer>
    </main>
  );
}
