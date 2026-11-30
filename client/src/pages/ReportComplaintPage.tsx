import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Link2,
  Loader2,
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

const CATEGORY_TO_DEPARTMENT: Record<ComplaintCategory, string> = {
  SANITATION: 'Municipal Sanitation Department',
  WATER: 'Water Supply & Pipeline Board',
  ROADS: 'Roads & Public Works Department',
  ELECTRICITY: 'Urban Electricity Distribution',
  DRAINAGE: 'Stormwater & Drainage Engineering',
  STREET_LIGHTING: 'Street Lighting Cell',
  TRAFFIC: 'Traffic & Public Safety Coordination',
  PUBLIC_SAFETY: 'Traffic & Public Safety Coordination',
  ENVIRONMENT: 'Environment & Parks Authority',
  OTHER: 'Municipal Citizen Facilitation Cell',
};

export function ReportComplaintPage() {
  const queryClient = useQueryClient();
  const confirmSectionRef = useRef<HTMLFormElement | null>(null);

  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [transcript, setTranscript] = useState('');
  const [isMicRecording, setIsMicRecording] = useState(false);
  const [location, setLocation] = useState<LocationValue>({
    city: 'Pune',
    locality: '',
    address: '',
    landmark: '',
    latitude: null,
    longitude: null,
    confirmed: false,
  });
  const [files, setFiles] = useState<File[]>([]);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<StructuredComplaintAnalysis | null>(null);
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatch[]>([]);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [linkedParentId, setLinkedParentId] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftCategory, setDraftCategory] = useState<ComplaintCategory>('SANITATION');
  const [draftDepartment, setDraftDepartment] = useState('');
  const [draftPriority, setDraftPriority] = useState<ComplaintPriority>('MEDIUM');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);

  const handleReviewComplaint = async () => {
    setAnalyzeError(null);
    if (isMicRecording) {
      setAnalyzeError('Please tap the red stop button to finish recording first.');
      return;
    }
    const cleanTranscript = transcript.trim();
    if (cleanTranscript.length < 8) {
      setAnalyzeError(
        'Please speak or type a brief description of the problem (at least a few words) before continuing.'
      );
      return;
    }
    if (
      location.city.trim().length < 2 ||
      location.locality.trim().length < 2 ||
      location.address.trim().length < 3
    ) {
      setAnalyzeError(
        'Please enter the city, neighbourhood/locality, and street or society name so teams know where to look.'
      );
      return;
    }

    setAnalyzing(true);
    try {
      const res = await complaintsApi.analyze({
        transcript: cleanTranscript,
        language,
        city: location.city.trim(),
        locality: location.locality.trim(),
        landmark: location.landmark.trim() || undefined,
      });

      const a = res.analysis;
      setAnalysis(a);
      setDraftTitle(a.title);
      setDraftDescription(a.description);
      setDraftCategory(a.category);
      setDraftDepartment(a.department);
      setDraftPriority(a.priority);

      try {
        const dupRes = await complaintsApi.checkDuplicates({
          category: a.category,
          city: location.city.trim(),
          locality: location.locality.trim(),
          description: `${a.title} ${a.description}`,
          latitude: location.latitude,
          longitude: location.longitude,
        });
        setDuplicateWarning(dupRes.warning);
        setDuplicateMatches(dupRes.matches);
      } catch {
        setDuplicateWarning(null);
        setDuplicateMatches([]);
      }

      window.setTimeout(() => {
        confirmSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : 'We could not prepare your complaint summary right now. Please try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCategoryChange = (nextCategory: ComplaintCategory) => {
    setDraftCategory(nextCategory);
    setDraftDepartment(CATEGORY_TO_DEPARTMENT[nextCategory]);
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    if (!analysis) {
      setSubmitError('Please review your complaint summary first.');
      return;
    }
    if (draftTitle.trim().length < 5 || draftDescription.trim().length < 10) {
      setSubmitError('Please make sure the title and problem description are filled in.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await complaintsApi.create(
        {
          title: draftTitle.trim(),
          description: draftDescription.trim(),
          originalTranscript: transcript.trim(),
          language,
          category: draftCategory,
          subcategory: analysis.subcategory,
          suggestedDepartment: draftDepartment.trim() || CATEGORY_TO_DEPARTMENT[draftCategory],
          priority: draftPriority,
          priorityReason: analysis.priorityReason,
          severity: analysis.severity,
          sentiment: analysis.sentiment,
          issueDuration: analysis.issueDuration,
          suggestedAction: analysis.suggestedAction,
          missingInformation: analysis.missingInformation,
          aiConfidence: analysis.confidence,
          aiSource: analysis.analysisSource,
          address: location.address.trim(),
          city: location.city.trim(),
          locality: location.locality.trim(),
          landmark: location.landmark.trim() || null,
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
        err instanceof Error ? err.message : 'Unable to save your complaint. Please try again.'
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
              Your report has been saved.
            </p>
            <h1 className="text-xl font-extrabold text-[#101B35]">
              Reference ID: {submittedComplaint.complaintCode}
            </h1>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950">
          Saved to the <strong>AWAAZ Prototype Demo System</strong>. This is not an official
          government submission.
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Reference ID</dt>
            <dd className="font-mono text-base font-bold text-[#315EFB]">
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
            <dt className="text-xs text-slate-500">Urgency</dt>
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
            className="inline-flex items-center gap-2 rounded-xl bg-[#315EFB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#254EE0]"
          >
            Track This Complaint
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
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-[#101B35] hover:bg-slate-50"
          >
            Report Another Problem
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#101B35] sm:text-3xl">
          Tell us what’s happening
        </h1>
        <p className="mt-1.5 text-base text-slate-600">
          Speak or type in English, Hindi, or Marathi. Everything stays on this page so you can
          review and send smoothly.
        </p>
      </div>

      {/* Single Conversational Reporting Flow */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#101B35]">
            1. Language & Problem Description
          </h2>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {SUPPORTED_SPEECH_LANGUAGES.map((lang) => {
              const selected = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? 'bg-[#315EFB] text-white shadow-xs'
                      : 'text-slate-700 hover:text-[#101B35]'
                  }`}
                >
                  {lang.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>

        <VoiceRecorder
          language={language}
          transcript={transcript}
          onTranscriptChange={setTranscript}
          onRecordingChange={setIsMicRecording}
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="mb-3 text-base font-bold text-[#101B35]">
          2. Where is this happening?
        </h2>
        <LocationPicker value={location} onChange={setLocation} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="mb-3 text-base font-bold text-[#101B35]">
          3. Add a photo (optional)
        </h2>
        <EvidenceUploader files={files} onChange={setFiles} />
      </section>

      {analyzeError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {analyzeError}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleReviewComplaint}
          disabled={analyzing || isMicRecording}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#315EFB] px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-[#254EE0] disabled:opacity-60 sm:w-auto"
        >
          {analyzing && <Loader2 className="h-5 w-5 animate-spin" />}
          {analyzing
            ? 'Understanding your complaint...'
            : analysis
              ? 'Refresh Summary'
              : 'Prepare Summary'}
        </button>
      </div>

      {/* Inline Confirmation Card (no extra screen switch) */}
      {analysis && (
        <form
          ref={confirmSectionRef}
          onSubmit={handleSubmitComplaint}
          className="space-y-5 rounded-2xl border-2 border-[#315EFB]/30 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="border-b border-slate-100 pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#315EFB]">
              Summary Ready
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-[#101B35]">
              Please check the details.
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Edit anything below if needed, then tap Send Complaint.
            </p>
          </div>

          {duplicateWarning && duplicateMatches.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-amber-900">{duplicateWarning}</p>
                  <p className="mt-0.5 text-xs text-amber-800">
                    If this is the same issue reported nearby, you can optionally link yours to it:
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

          {analysis.missingInformation.length > 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-sm text-[#101B35]">
              <p className="font-bold">Helpful detail missing:</p>
              <ul className="mt-1 list-disc pl-5 text-xs text-slate-700">
                {analysis.missingInformation.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="draft-title" className="mb-1.5 block text-sm font-semibold">
                Problem Summary
              </label>
              <input
                id="draft-title"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-medium focus:border-[#315EFB] focus:outline-none focus:ring-2 focus:ring-[#315EFB]/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="draft-desc" className="mb-1.5 block text-sm font-semibold">
                Description
              </label>
              <textarea
                id="draft-desc"
                required
                rows={4}
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-[#315EFB] focus:outline-none focus:ring-2 focus:ring-[#315EFB]/20"
              />
            </div>

            <div>
              <label htmlFor="draft-cat" className="mb-1.5 block text-sm font-semibold">
                Category
              </label>
              <select
                id="draft-cat"
                value={draftCategory}
                onChange={(e) => handleCategoryChange(e.target.value as ComplaintCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#315EFB] focus:outline-none focus:ring-2 focus:ring-[#315EFB]/20"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="draft-priority" className="mb-1.5 block text-sm font-semibold">
                Urgency
              </label>
              <select
                id="draft-priority"
                value={draftPriority}
                onChange={(e) => setDraftPriority(e.target.value as ComplaintPriority)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#315EFB] focus:outline-none focus:ring-2 focus:ring-[#315EFB]/20"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-600">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>Location:</strong> {location.address}, {location.locality}, {location.city}
                  {location.landmark ? ` (near ${location.landmark})` : ''}
                </span>
                <PriorityBadge priority={draftPriority} />
              </div>
              <p className="mt-1.5">
                <strong>Department:</strong> {draftDepartment}
              </p>
              <p className="mt-1">
                <strong>Why this urgency:</strong> {analysis.priorityReason}
              </p>
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {submitError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">
              Prototype system — not an official government portal.
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#315EFB] px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-[#254EE0] disabled:opacity-60 sm:w-auto"
            >
              {submitting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
              {submitting ? 'Saving your report...' : 'Send Complaint'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
