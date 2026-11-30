import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Link2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { EvidenceUploader } from '../components/EvidenceUploader';
import { LocationPicker, type LocationValue } from '../components/LocationPicker';
import { PriorityBadge } from '../components/PriorityBadge';
import { VoiceRecorder } from '../components/VoiceRecorder';
import { complaintsApi } from '../services/api';
import { SUPPORTED_SPEECH_LANGUAGES } from '../services/speech';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  DuplicateMatch,
  StructuredComplaintAnalysis,
  SupportedLanguage,
} from '../types';
import { CATEGORY_LABELS, formatDateTime } from '../utils/format';

const CATEGORIES = Object.keys(CATEGORY_LABELS) as ComplaintCategory[];
const PRIORITIES: ComplaintPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export function ReportComplaintPage() {
  const queryClient = useQueryClient();

  // Step 1: Language
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  // Step 2: Voice / Text
  const [transcript, setTranscript] = useState('');
  // Step 3: Location
  const [location, setLocation] = useState<LocationValue>({
    city: 'Pune',
    locality: '',
    address: '',
    landmark: '',
    latitude: null,
    longitude: null,
    confirmed: false,
  });
  // Step 4: Evidence
  const [files, setFiles] = useState<File[]>([]);

  // Step 5 & 6: AI Analysis & Editable Review
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<StructuredComplaintAnalysis | null>(null);
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatch[]>([]);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [linkedParentId, setLinkedParentId] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  // Editable Draft Fields
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftCategory, setDraftCategory] = useState<ComplaintCategory>('SANITATION');
  const [draftDepartment, setDraftDepartment] = useState('');
  const [draftPriority, setDraftPriority] = useState<ComplaintPriority>('MEDIUM');

  // Step 7: Submission Confirmation
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);

  const handleAnalyze = async () => {
    setAnalyzeError(null);
    if (transcript.trim().length < 8) {
      setAnalyzeError('Please speak or type at least a short description (8+ characters).');
      return;
    }

    setAnalyzing(true);
    try {
      const res = await complaintsApi.analyze({
        transcript,
        language,
        city: location.city || undefined,
        locality: location.locality || undefined,
        landmark: location.landmark || undefined,
      });

      const a = res.analysis;
      setAnalysis(a);
      setDraftTitle(a.title);
      setDraftDescription(a.description);
      setDraftCategory(a.category);
      setDraftDepartment(a.department);
      setDraftPriority(a.priority);

      if (location.city.trim() && location.locality.trim()) {
        const dupRes = await complaintsApi.checkDuplicates({
          category: a.category,
          city: location.city,
          locality: location.locality,
          description: `${a.title} ${a.description}`,
          latitude: location.latitude,
          longitude: location.longitude,
        });
        setDuplicateWarning(dupRes.warning);
        setDuplicateMatches(dupRes.matches);
      } else {
        setDuplicateWarning(null);
        setDuplicateMatches([]);
      }
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'Unable to analyze complaint'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!analysis) {
      setSubmitError('Please click Analyze first to structure your complaint.');
      return;
    }
    if (location.city.trim().length < 2 || location.locality.trim().length < 2 || location.address.trim().length < 3) {
      setSubmitError('Please complete City, Locality, and Street Address in Step 3.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await complaintsApi.create(
        {
          title: draftTitle,
          description: draftDescription,
          originalTranscript: transcript,
          language,
          category: draftCategory,
          subcategory: analysis.subcategory,
          suggestedDepartment: draftDepartment,
          priority: draftPriority,
          priorityReason: analysis.priorityReason,
          severity: analysis.severity,
          sentiment: analysis.sentiment,
          issueDuration: analysis.issueDuration,
          suggestedAction: analysis.suggestedAction,
          missingInformation: analysis.missingInformation,
          aiConfidence: analysis.confidence,
          aiSource: analysis.analysisSource,
          address: location.address,
          city: location.city,
          locality: location.locality,
          landmark: location.landmark || null,
          latitude: location.latitude,
          longitude: location.longitude,
          linkedParentId,
        },
        files
      );
      setSubmittedComplaint(res.complaint);
      await queryClient.invalidateQueries({ queryKey: ['citizen-complaints'] });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit complaint'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedComplaint) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Submitted to AWAAZ Demo System
            </p>
            <h1 className="text-xl font-extrabold text-[#101B35]">
              Complaint Registered: {submittedComplaint.complaintCode}
            </h1>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
          Submitted to AWAAZ Demo System — Not an official government submission.
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Complaint ID</dt>
            <dd className="font-mono font-bold text-[#315EFB]">
              {submittedComplaint.complaintCode}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Submitted At</dt>
            <dd className="font-medium text-[#101B35]">
              {formatDateTime(submittedComplaint.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Category</dt>
            <dd className="font-semibold text-[#101B35]">
              {CATEGORY_LABELS[submittedComplaint.category]}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Priority</dt>
            <dd className="mt-0.5">
              <PriorityBadge priority={submittedComplaint.priority} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Current Status</dt>
            <dd className="font-semibold text-[#101B35]">{submittedComplaint.status}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Suggested Department</dt>
            <dd className="font-medium text-[#101B35]">
              {submittedComplaint.suggestedDepartment}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={`/complaints/${submittedComplaint.complaintCode}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#315EFB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#254EE0]"
          >
            Track Complaint Timeline
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmittedComplaint(null);
              setAnalysis(null);
              setTranscript('');
              setFiles([]);
              setLinkedParentId(null);
            }}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#101B35] hover:bg-slate-50"
          >
            Report Another Issue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#101B35]">
          Report a Civic Problem
        </h1>
        <p className="text-sm text-slate-600">
          Speak or type in your language. Review and edit the AI-drafted complaint before
          submitting to the AWAAZ demo system.
        </p>
      </div>

      {/* STEP 1: Select Language */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#101B35]">
            Step 1 · Select Reporting Language
          </h2>
          <span className="text-xs text-slate-500">
            Architecture prepared for additional Indian languages
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {SUPPORTED_SPEECH_LANGUAGES.map((lang) => {
            const selected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                  selected
                    ? 'border-[#315EFB] bg-blue-50/70 ring-2 ring-[#315EFB]/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="text-sm font-bold text-[#101B35]">{lang.nativeLabel}</div>
                  <div className="text-xs text-slate-500">{lang.label}</div>
                </div>
                <span
                  className={`h-3 w-3 rounded-full border ${
                    selected
                      ? 'border-[#315EFB] bg-[#315EFB]'
                      : 'border-slate-300 bg-white'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* STEP 2: Describe Problem */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="mb-4 text-base font-bold text-[#101B35]">
          Step 2 · Describe the Problem (Voice or Text)
        </h2>
        <VoiceRecorder
          language={language}
          transcript={transcript}
          onTranscriptChange={setTranscript}
        />
      </section>

      {/* STEP 3: Location */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="mb-4 text-base font-bold text-[#101B35]">
          Step 3 · Location Details
        </h2>
        <LocationPicker value={location} onChange={setLocation} />
      </section>

      {/* STEP 4: Evidence */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="mb-4 text-base font-bold text-[#101B35]">
          Step 4 · Add Photo Evidence (Optional)
        </h2>
        <EvidenceUploader files={files} onChange={setFiles} />
      </section>

      {/* STEP 5: Analyze */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#101B35]">
              Step 5 · Analyze & Structure Complaint
            </h2>
            <p className="text-xs text-slate-500">
              Turns your transcript into a formal draft without inventing missing details.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing}
            className="inline-flex items-center gap-2 rounded-xl bg-[#101B35] px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-[#1a294d] disabled:opacity-60"
          >
            {analyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {analyzing ? 'Analyzing...' : 'ANALYZE COMPLAINT'}
          </button>
        </div>

        {analyzeError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
          >
            {analyzeError}
          </div>
        )}
      </section>

      {/* STEP 6 & 7: Review, Edit, Duplicate Check, Submit */}
      {analysis && (
        <form
          onSubmit={handleSubmitComplaint}
          className="space-y-5 rounded-2xl border-2 border-[#315EFB]/30 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#315EFB]">
                DRAFTED BY AWAAZ ({analysis.analysisSource === 'LOCAL_DEMO_ENGINE' ? 'Demo Engine' : 'Configured LLM'})
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#101B35]">
                Step 6 · Review & Edit Before Submission
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              AI Confidence: {Math.round(analysis.confidence * 100)}%
            </span>
          </div>

          <p className="text-xs text-slate-600">{analysis.disclaimer}</p>

          {/* Smart Duplicate Detection Warning */}
          {duplicateWarning && duplicateMatches.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-amber-900">{duplicateWarning}</p>
                  <p className="mt-0.5 text-xs text-amber-800">
                    AWAAZ never silently merges complaints. You can optionally link your report to
                    an existing nearby issue below:
                  </p>
                  <div className="mt-3 space-y-2">
                    {duplicateMatches.map((m) => (
                      <div
                        key={m.complaintId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-[#315EFB]">
                            {m.complaintCode}
                          </span>{' '}
                          — <span className="font-semibold text-[#101B35]">{m.title}</span>
                          <div className="text-[11px] text-slate-500">{m.reason}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setLinkedParentId((prev) =>
                              prev === m.complaintId ? null : m.complaintId
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                            linkedParentId === m.complaintId
                              ? 'bg-[#315EFB] text-white'
                              : 'border border-slate-300 text-[#101B35] hover:bg-slate-50'
                          }`}
                        >
                          <Link2 className="h-3 w-3" />
                          {linkedParentId === m.complaintId ? 'Linked' : 'Link to This'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Missing Information Warning */}
          {analysis.missingInformation.length > 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-[#101B35]">
              <p className="font-bold">Optional Details That Could Speed Up Action:</p>
              <ul className="mt-1 list-disc pl-5 text-slate-700">
                {analysis.missingInformation.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Priority Intelligence Explanation */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#101B35]">
              <span>Priority Intelligence Assessment:</span>
              <PriorityBadge priority={draftPriority} />
            </div>
            <p className="mt-1 text-slate-600">{analysis.priorityReason}</p>
          </div>

          {/* Editable Draft Form */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="draft-title" className="mb-1 block text-xs font-semibold">
                Complaint Title
              </label>
              <input
                id="draft-title"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-medium focus:border-[#315EFB] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="draft-desc" className="mb-1 block text-xs font-semibold">
                Structured Formal Description (English / Editable)
              </label>
              <textarea
                id="draft-desc"
                required
                rows={4}
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#315EFB] focus:outline-none"
              />
              {language !== 'en' && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Original {language.toUpperCase()} transcript preserved verbatim alongside this
                  draft. Note: Automated translations/summaries are assistive and should be verified
                  above.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="draft-cat" className="mb-1 block text-xs font-semibold">
                Category
              </label>
              <select
                id="draft-cat"
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value as ComplaintCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#315EFB] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="draft-priority" className="mb-1 block text-xs font-semibold">
                Priority Level
              </label>
              <select
                id="draft-priority"
                value={draftPriority}
                onChange={(e) => setDraftPriority(e.target.value as ComplaintPriority)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#315EFB] focus:outline-none"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="draft-dept" className="mb-1 block text-xs font-semibold">
                Suggested Department
              </label>
              <input
                id="draft-dept"
                required
                value={draftDepartment}
                onChange={(e) => setDraftDepartment(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#315EFB] focus:outline-none"
              />
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
            >
              {submitError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">
              Submits to AWAAZ Demo System for tracking demonstration.
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#315EFB] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#254EE0] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {submitting ? 'Submitting...' : 'SUBMIT TO AWAAZ DEMO'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
