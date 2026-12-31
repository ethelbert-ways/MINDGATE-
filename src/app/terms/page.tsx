import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-mist px-6 py-12 text-ink">
      <article className="mx-auto max-w-3xl rounded-3xl border border-ink/10 bg-white p-8 sm:p-12">
        <Link href="/" className="text-sm font-semibold text-violet">← MindGate</Link>
        <p className="mt-10 text-xs font-semibold tracking-[.2em] text-violet">POLICY VERSION V1 · REVIEW DRAFT</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Terms of Service</h1>
        <p className="mt-4 text-sm text-ink/50">Last updated: 31 December 2026</p>
        <div className="mt-10 space-y-8 text-sm leading-7 text-ink/70">
          <section><h2 className="text-lg font-semibold text-ink">1. About MindGate</h2><p>MindGate provides reflective assessments and development resources intended to help people explore how they approach questions, decisions and challenges. MindGate is not an IQ test, clinical assessment, credential, or guarantee of future performance.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">2. Your account</h2><p>Provide accurate registration information, keep your sign-in credentials private, and tell us if you believe your account has been accessed without permission. You are responsible for activity carried out through your account, subject to applicable law.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">3. Assessment limitations</h2><p>Assessment observations are generated from the responses you provide and may be incomplete or mistaken. They are not definitive judgments of your intelligence, character, worth, employability, financial ability or future success. Do not use them as a substitute for qualified professional advice or as the sole basis for consequential decisions.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">4. Acceptable use</h2><p>Do not attempt to disrupt the service, access another person&apos;s account or information, reverse engineer protected systems, submit unlawful material, or use MindGate to make unsupported claims about other people.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">5. Your content</h2><p>You retain rights in the original responses you submit. You give MindGate permission to process those responses only as reasonably necessary to provide, protect and improve the service in accordance with the Privacy Notice and your choices.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">6. Availability and changes</h2><p>We may update, suspend or discontinue parts of the service for maintenance, safety or operational reasons. We will take reasonable steps to communicate material changes where appropriate.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">7. Contact and legal review</h2><p>Questions about these terms can be sent through the contact channel when it becomes available. This is an initial product policy draft and must receive jurisdiction-specific legal review before public commercial launch.</p></section>
        </div>
        <p className="mt-12 border-t border-ink/10 pt-6 text-xs text-ink/45">This draft is not legal advice and is not a substitute for a reviewed agreement.</p>
      </article>
    </main>
  );
}
