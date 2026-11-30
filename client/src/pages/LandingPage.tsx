import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FileText,
  Globe2,
  Layers,
  MapPin,
  Mic,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { systemApi } from '../services/api';

export function LandingPage() {
  const { user, enterGuestDemo } = useAuth();
  const navigate = useNavigate();
  const [navError, setNavError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: health } = useQuery({
    queryKey: ['public-health'],
    queryFn: systemApi.health,
    staleTime: 60_000,
  });

  const handleExploreDemo = async () => {
    setNavError(null);
    if (user) {
      navigate(user.role === 'CITIZEN' ? '/dashboard' : '/admin');
      return;
    }
    setBusy(true);
    try {
      await enterGuestDemo('en');
      navigate('/dashboard');
    } catch (err) {
      setNavError(
        err instanceof Error ? err.message : 'Unable to start demo session right now.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleStartReport = async () => {
    setNavError(null);
    setBusy(true);
    try {
      if (!user) {
        await enterGuestDemo('en');
      }
      navigate('/report');
    } catch (err) {
      setNavError(
        err instanceof Error ? err.message : 'Unable to open complaint reporting right now.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-20 pb-20">
      {/* HERO SECTION */}
      <section className="border-b border-slate-200/80 bg-white pt-12 pb-16 sm:pt-16 sm:pb-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-semibold text-[#101B35]">
              English · हिन्दी · मराठी · Civic Grievance Prototype
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl font-extrabold tracking-tight text-[#101B35] sm:text-5xl">
                AWAAZ
              </h1>
              <p className="text-xl font-bold text-[#315EFB] sm:text-2xl">
                Your Voice. Your Rights. Your City.
              </p>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Report civic problems in your own language. Let AI turn your voice into an
                actionable complaint.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleStartReport}
                className="inline-flex items-center gap-2 rounded-xl bg-[#315EFB] px-6 py-3.5 text-base font-bold tracking-wide text-white shadow-sm transition hover:bg-[#254EE0] disabled:opacity-60"
              >
                <Mic className="h-5 w-5" />
                Tell Us What’s Happening
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleExploreDemo}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold tracking-wide text-[#101B35] transition hover:bg-slate-50 disabled:opacity-60"
              >
                Explore Demo
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {navError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {navError}
              </div>
            )}

            <div className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-6 text-xs">
              <div>
                <p className="font-bold text-[#101B35]">3 Languages</p>
                <p className="text-slate-500">English, Hindi, Marathi</p>
              </div>
              <div>
                <p className="font-bold text-[#101B35]">
                  {health?.demoRecordsCount ?? 24} Demo Cases
                </p>
                <p className="text-slate-500">Seeded database records</p>
              </div>
              <div>
                <p className="font-bold text-[#101B35]">Transparent AI</p>
                <p className="text-slate-500">Editable before submit</p>
              </div>
            </div>
          </div>

          {/* Interactive-style Product Preview Bento */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-[#F5F7FC] p-4 shadow-sm sm:p-5">
              <div className="grid gap-3.5 sm:grid-cols-2">
                {/* Preview 1: Voice Interface */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>1. Voice Capture</span>
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-[#315EFB]">MR / HI / EN</span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#315EFB] text-white">
                      <Mic className="h-5 w-5" />
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      “आमच्या सोसायटीबाहेर पाच दिवसांपासून कचरा साचला आहे.”
                    </p>
                  </div>
                </div>

                {/* Preview 2: AI Structured Complaint */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>2. AI Structuring</span>
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-800">HIGH</span>
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-[#101B35]">
                    Garbage accumulation near society (5 days)
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Dept: Municipal Sanitation Department
                  </p>
                </div>

                {/* Preview 3: Tracking Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>3. Demo Tracking</span>
                    <span className="font-mono text-[11px] text-[#315EFB]">AWZ-2026-000101</span>
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2 text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Submitted to AWAAZ Demo</span>
                    </div>
                    <div className="flex items-center gap-2 text-indigo-700">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Assigned & In Progress</span>
                    </div>
                  </div>
                </div>

                {/* Preview 4: Admin Cluster Preview */}
                <div className="rounded-xl border border-slate-200 bg-[#101B35] p-4 text-white">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>4. Admin Clusters</span>
                    <BarChart3 className="h-3.5 w-3.5 text-blue-300" />
                  </div>
                  <p className="mt-2.5 text-xs font-semibold">
                    Kothrud · Sanitation Cluster
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    6 recurring reports flagged for ward-level dispatch
                  </p>
                </div>
              </div>
              <p className="mt-3 text-center text-[11px] text-slate-500">
                Illustrative example preview. Reports submitted in AWAAZ go to the AWAAZ Demo
                System and are not sent to an official government portal.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 1. THE PROBLEM */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#315EFB]">
            1. The Problem
          </span>
          <h2 className="mt-2 text-2xl font-bold text-[#101B35] sm:text-3xl">
            Why everyday civic issues go unreported or unresolved
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Citizens often abandon grievance reporting before ever submitting a complaint.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: 'Complex Portals & Forms',
              desc: 'Multi-page forms require formal English drafting and rigid field selection.',
            },
            {
              title: 'Language Barriers',
              desc: 'Citizens comfortable speaking in Marathi or Hindi struggle with English-only forms.',
            },
            {
              title: 'Unclear Department Routing',
              desc: 'People rarely know whether waterlogging belongs to Drainage, Roads, or Sanitation.',
            },
            {
              title: 'Opaque Status Tracking',
              desc: 'Once submitted, complaints vanish without clear stage-by-stage accountability.',
            },
            {
              title: 'Duplicate & Scattered Reports',
              desc: 'Multiple residents report the same streetlight blackout without visibility into clusters.',
            },
            {
              title: 'Urgency Blindness',
              desc: 'Live wire hazards and routine maintenance requests sit in the same unsorted queue.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <h3 className="text-base font-bold text-[#101B35]">{item.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. HOW AWAAZ WORKS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#315EFB]">
            2. How AWAAZ Works
          </span>
          <h2 className="mt-2 text-2xl font-bold text-[#101B35] sm:text-3xl">
            From natural speech to trackable resolution workflow
          </h2>

          <div className="mt-8 grid gap-6 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Speak or Type',
                desc: 'Choose English, Hindi, or Marathi and describe the issue naturally.',
                icon: Mic,
              },
              {
                step: '02',
                title: 'Add Location & Photo',
                desc: 'Attach GPS coordinates or manual street address and optional photo evidence.',
                icon: MapPin,
              },
              {
                step: '03',
                title: 'AI Structuring & Review',
                desc: 'AWAAZ extracts category, department, priority reason, and missing details for your edit.',
                icon: FileText,
              },
              {
                step: '04',
                title: 'Track & Triage',
                desc: 'Get a unique AWZ complaint ID and follow every admin update on a live timeline.',
                icon: CheckCircle2,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#315EFB]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-400">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#101B35]">{item.title}</h3>
                  <p className="text-sm text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3, 4, 5: VOICE-FIRST, AI CLASSIFICATION, TRACKING */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <Globe2 className="h-6 w-6 text-[#315EFB]" />
          <span className="mt-4 block text-xs font-bold uppercase tracking-wider text-[#315EFB]">
            3. Voice-First Reporting
          </span>
          <h3 className="mt-1 text-lg font-bold text-[#101B35]">
            Built for Indian Languages
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Modular speech provider interface supporting Browser Web Speech API for English,
            Hindi, and Marathi, reliable manual text fallback, and a server-isolated scaffold for
            future Wispr Flow integration.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <FileText className="h-6 w-6 text-[#315EFB]" />
          <span className="mt-4 block text-xs font-bold uppercase tracking-wider text-[#315EFB]">
            4. AI-Powered Classification
          </span>
          <h3 className="mt-1 text-lg font-bold text-[#101B35]">
            Structured & Explainable Triage
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Extracts category, department, duration, and missing information without inventing
            facts. Rule-based Priority Intelligence explains urgency using safety risk and duration
            rather than emotion alone.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <Layers className="h-6 w-6 text-[#315EFB]" />
          <span className="mt-4 block text-xs font-bold uppercase tracking-wider text-[#315EFB]">
            5. Complaint Tracking
          </span>
          <h3 className="mt-1 text-lg font-bold text-[#101B35]">
            End-to-End Audit Timeline
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Every grievance gets a unique code (e.g., AWZ-2026-000101) with a 5-stage visual
            progress bar, duplicate-issue linking, and real-time administrator comments.
          </p>
        </div>
      </section>

      {/* 6 & 7: FOR CITIZENS / FOR CIVIC ADMINISTRATORS */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-7">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#315EFB]">
            <Users className="h-4 w-4" />
            6. For Citizens
          </div>
          <h3 className="mt-2 text-xl font-bold text-[#101B35]">
            Simple, dignified, accessible reporting
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li>• Speak in Marathi, Hindi, or English — original transcript is always preserved.</li>
            <li>• Review and edit AI-drafted formal complaints before submitting.</li>
            <li>• See warnings when similar issues already exist nearby and link optionally.</li>
            <li>• Track every department assignment and field update in one dashboard.</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-[#101B35] p-7 text-white">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-300">
            <ShieldCheck className="h-4 w-4" />
            7. For Civic Administrators
          </div>
          <h3 className="mt-2 text-xl font-bold">
            Actionable clusters & transparent SLAs
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li>• Prioritize critical public safety hazards with rule-based severity explanations.</li>
            <li>• Spot recurring locality clusters (e.g., Kothrud Sanitation, Baner Streetlights).</li>
            <li>• Assign departments, update statuses, and record public or internal notes.</li>
            <li>• Full audit trail for every administrative status or assignment change.</li>
          </ul>
        </div>
      </section>

      {/* 8. CALL TO ACTION */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#315EFB] p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-100">
              8. Try the Interactive Prototype
            </span>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
              Experience the complete Citizen → Admin workflow
            </h2>
            <p className="mt-2 max-w-xl text-sm text-blue-100">
              Launch as a guest citizen in seconds or sign in with the seeded administrator account
              to triage live complaints.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleStartReport}
              className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#101B35] hover:bg-blue-50"
            >
              Report a Problem
            </button>
            <Link
              to="/login"
              className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white hover:bg-white/10"
            >
              Admin / Demo Login
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
