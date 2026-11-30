import { Link } from 'react-router-dom';
import { CheckCircle2, MapPin, Mic, ShieldCheck, Sparkles } from 'lucide-react';

export function HowItWorksPage() {
  const steps = [
    {
      title: 'Step 1 — Select Language (English, Hindi, Marathi)',
      desc: 'Citizens start in a language they are comfortable speaking or typing. The original transcript is preserved verbatim alongside the structured English summary.',
      icon: Mic,
    },
    {
      title: 'Step 2 — Speak or Type Naturally',
      desc: 'Large accessible microphone controls use the Browser Web Speech API where available, paired with a reliable manual text editor and demo sample prompts.',
      icon: Sparkles,
    },
    {
      title: 'Step 3 — Confirm Location & Attach Evidence',
      desc: 'Users may explicitly share GPS coordinates or enter city, locality, street address, and landmarks manually, plus attach up to 4 verified photo files.',
      icon: MapPin,
    },
    {
      title: 'Step 4 — AI Structuring, Duplicate Check & Review',
      desc: 'The backend analyzes category, suggested department, priority reason, and missing details, checks for nearby similar complaints without silent merging, and lets the citizen edit everything.',
      icon: CheckCircle2,
    },
    {
      title: 'Step 5 — Trackable Workflow & Admin Triage',
      desc: 'Submitted grievances receive a unique AWZ ID. Administrators assign departments, log notes, and update statuses with an immutable audit trail visible on the citizen timeline.',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#315EFB]">
          Workflow Walkthrough
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-[#101B35]">
          How AWAAZ Turns Voice Into Action
        </h1>
      </div>

      <div className="space-y-4">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#315EFB]">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#101B35]">{step.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-3">
        <Link
          to="/login"
          className="rounded-xl bg-[#315EFB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#254EE0]"
        >
          Try Demo Login
        </Link>
        <Link
          to="/register"
          className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#101B35] hover:bg-slate-50"
        >
          Create Citizen Account
        </Link>
      </div>
    </div>
  );
}
