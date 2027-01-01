import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-mist px-6 py-12 text-ink">
      <article className="mx-auto max-w-3xl rounded-3xl border border-ink/10 bg-white p-8 sm:p-12">
        <Link href="/" className="text-sm font-semibold text-violet">← MindGate</Link>
        <p className="mt-10 text-xs font-semibold tracking-[.2em] text-violet">POLICY VERSION V1 · REVIEW DRAFT</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Privacy Notice</h1>
        <p className="mt-4 text-sm text-ink/50">Last updated: 31 December 2026</p>
        <div className="mt-10 space-y-8 text-sm leading-7 text-ink/70">
          <section><h2 className="text-lg font-semibold text-ink">1. Information we collect</h2><p>For the initial personal experience, MindGate may collect your email address, display name, account and security events, assessment responses, assessment history, and the consent choices you make. We aim not to collect phone numbers or unrelated sensitive personal details for Stage One.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">2. How information is used</h2><p>We use information to create and secure your account, save your assessment progress, generate the observations you request, display your private history, respond to support requests, and maintain service reliability and security.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">3. AI processing</h2><p>If you choose to use AI-assisted assessments, the relevant question, assessment criteria and response text are sent to the configured AI processing provider to produce your requested observations. We intend to minimise personal identifiers in those requests. AI outputs can be inaccurate and are not automatic decisions about your eligibility for opportunities.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">4. Service providers</h2><p>MindGate uses infrastructure providers for application hosting, authentication, database storage and, when enabled, AI processing. Those providers process information to support the service under their applicable terms and privacy practices. The final public policy must identify the actual providers, locations, retention terms and applicable safeguards after the production configuration is confirmed.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">5. Feedback and support</h2><p>If you submit feedback while signed in, we store the category, optional rating, message, submission time and your verified account email so authorised MindGate staff can review it and respond. When email notifications are enabled, the submission is sent to the MindGate feedback inbox using an email delivery provider, with your verified address set as the reply-to address. Feedback is not public and is visible only to authorised staff.</p></section>\n          <section><h2 className="text-lg font-semibold text-ink">6. Access and sharing</h2><p>Your personal assessment history is intended to remain private to your account. We do not design Stage One to expose your responses to other users or organisations. We will not publish or share your assessment content as a public profile without a separate, clear action from you.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">7. Retention and account control</h2><p>We retain account and assessment information while needed to provide the service, meet legitimate security needs and comply with applicable obligations. Account deletion and data export controls are planned product capabilities and must be implemented and verified before launch; contact support for assistance in the meantime.</p></section>
          <section><h2 className="text-lg font-semibold text-ink">8. Your choices and contact</h2><p>Marketing communications, if introduced, will require a separate optional choice. You can withdraw optional consent and ask privacy questions through the contact channel when available. This notice is an initial draft and will be updated after provider, retention and legal reviews.</p></section>
        </div>
        <p className="mt-12 border-t border-ink/10 pt-6 text-xs text-ink/45">This draft is not legal advice. It must be reviewed for applicable privacy laws and actual provider configurations before public launch.</p>
      </article>
    </main>
  );
}
