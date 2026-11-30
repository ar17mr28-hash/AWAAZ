import { DemoNoticeBanner } from '../components/DemoNoticeBanner';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#315EFB]">
          About AWAAZ
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-[#101B35]">
          Honest Civic Technology Architecture
        </h1>
        <p className="mt-3 text-base text-slate-600">
          AWAAZ (Your Voice. Your Rights. Your City.) is a hackathon prototype designed to bridge
          the gap between everyday citizens and municipal grievance resolution through
          voice-first, multilingual AI structuring.
        </p>
      </div>

      <DemoNoticeBanner />

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-[#101B35]">Three Clear Complaint States</h2>
          <ol className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <strong>1. Drafted by AWAAZ:</strong> AI structures the citizen’s voice/text into a
              formal draft that remains fully editable before submission.
            </li>
            <li>
              <strong>2. Submitted to AWAAZ Demo System:</strong> Stored in the AWAAZ database
              with a unique tracking ID and auditable timeline.
            </li>
            <li>
              <strong>3. Official Government Acknowledgment:</strong> Explicitly{' '}
              <em>not claimed</em> by this prototype. External municipal integration is part of the
              future roadmap.
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-[#101B35]">Speech & AI Safeguards</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>• Provider-abstracted AI engine with deterministic local demo fallback.</li>
            <li>• Emotional sentiment never overrides safety-based priority rules.</li>
            <li>• Original Marathi, Hindi, or English transcript is always preserved.</li>
            <li>
              • Modular <code>SpeechProvider</code> supports Browser Web Speech API, manual text,
              and a future server-isolated Wispr Flow adapter scaffold.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
