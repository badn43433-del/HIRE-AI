/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  Calendar, Users, Video, Award, FileText, Plus,
  Send, Sparkles, CheckCircle2, XCircle, ArrowRight,
  Download, Eye, Star, Filter, Search, BarChart3,
  Layers, MessageSquare, ShieldCheck, Clock, Check, Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ScheduledInterview, InterviewRubricEvaluation, AIEvaluationReport } from "../../types";
import { MOCK_SCHEDULED_INTERVIEWS, MOCK_CODING_CHALLENGES } from "../../mockData";
import { isSupabaseConnected } from "../../supabaseClient";

type InterviewerTab = "pipeline" | "evaluator" | "comparison" | "reports";

interface InterviewerPortalProps {
  interviewerName: string;
  interviewerEmail: string;
  reports: AIEvaluationReport[];
  onStartLiveInterview: (interview: ScheduledInterview) => void;
  searchQuery?: string;
  activeTab?: InterviewerTab;
  onTabChange?: (tab: InterviewerTab) => void;
}

export default function InterviewerPortal({
  interviewerName,
  interviewerEmail,
  reports,
  onStartLiveInterview,
  searchQuery = "",
  activeTab: activeTabProp,
  onTabChange
}: InterviewerPortalProps) {
  // Tabs: "pipeline" | "evaluator" | "comparison" | "reports"
  const [internalTab, setInternalTab] = useState<InterviewerTab>("pipeline");
  const activeTab = activeTabProp ?? internalTab;
  const setActiveTab = (tab: InterviewerTab) => {
    setInternalTab(tab);
    if (onTabChange) onTabChange(tab);
  };

  // Schedule / Invite Candidate Modal
  const todayStr = new Date().toISOString().split("T")[0];
  const [interviews, setInterviews] = useState<ScheduledInterview[]>(() => {
    try {
      const deletedIds: string[] = JSON.parse(localStorage.getItem("hireshield_deleted_rounds") || "[]");
      const saved = localStorage.getItem("hireshield_scheduled_rounds");
      const customRounds: ScheduledInterview[] = saved ? JSON.parse(saved) : [];
      const baseMocks = MOCK_SCHEDULED_INTERVIEWS.filter(
        (m) => !deletedIds.includes(m.id) && !customRounds.some((p) => p.id === m.id)
      );
      return [...(Array.isArray(customRounds) ? customRounds : []), ...baseMocks];
    } catch {
      // ignore storage errors
    }
    return MOCK_SCHEDULED_INTERVIEWS;
  });
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newCandidateName, setNewCandidateName] = useState("");
  const [newCandidateEmail, setNewCandidateEmail] = useState("");
  const [availableRoles, setAvailableRoles] = useState<string[]>(() => {
    const defaults = [
      "Senior Frontend UI Architect",
      "Cybersecurity & Proctoring Architect",
      "AI & NLP Platform Alchemist",
    ];
    try {
      const saved = JSON.parse(localStorage.getItem("hireshield_custom_roles") || "[]");
      if (Array.isArray(saved)) {
        return [...defaults, ...saved.filter((r: string) => typeof r === "string" && !defaults.includes(r))];
      }
    } catch {
      // ignore storage errors
    }
    return defaults;
  });
  const [newRoleTitle, setNewRoleTitle] = useState("Senior Frontend UI Architect");
  const [isAddingCustomRole, setIsAddingCustomRole] = useState(false);
  const [customRoleInput, setCustomRoleInput] = useState("");
  const [newDate, setNewDate] = useState(todayStr);
  const [newTime, setNewTime] = useState("15:00");
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleSuccess, setScheduleSuccess] = useState(false);

  // Resume Preview Modal
  const [selectedResumeCandidate, setSelectedResumeCandidate] = useState<ScheduledInterview | null>(null);

  // Active Live Evaluation State
  const [activeInterview, setActiveInterview] = useState<ScheduledInterview>(MOCK_SCHEDULED_INTERVIEWS[0]);
  const [rubric, setRubric] = useState<InterviewRubricEvaluation>({
    technicalScore: 4,
    codingScore: 5,
    systemDesignScore: 4,
    communicationScore: 5,
    problemSolvingScore: 4,
    interviewerNotes: "Candidate Sarah demonstrated phenomenal command of concurrency primitives. Solved the WebSocket debounce problem with clean memory cleanup and zero memory leaks.",
    hiringVerdict: "STRONG_HIRE",
    candidateComparisonNotes: "Outperformed cohort on algorithmic edge-case handling and system design tradeoffs."
  });

  const [aiSuggestions, setAiSuggestions] = useState<string[]>([
    "Ask candidate how they would handle backpressure when 10,000 WebSocket events arrive per second.",
    "Probe on how their architecture prevents Cross-Site Scripting (XSS) inside the collaborative whiteboard canvas.",
    "Evaluate candidate's opinion on Web Workers for off-main-thread image processing."
  ]);

  const [evaluationSaved, setEvaluationSaved] = useState(false);
  const [copiedPromptIdx, setCopiedPromptIdx] = useState<number | null>(null);
  const [pushedChallenge, setPushedChallenge] = useState<string | null>(null);

  interface ComparisonCandidate {
    id: string;
    name: string;
    subtitle: string;
    overallScore: number;
    algorithmScore: number;
    systemDesignScore: number;
    communicationScore: number;
    proctorIntegrity: string;
    notes: string;
  }

  const [comparisonCandidates, setComparisonCandidates] = useState<ComparisonCandidate[]>(() => {
    const defaults: ComparisonCandidate[] = [
      {
        id: "cmp-sarah",
        name: "Sarah Jenkins",
        subtitle: "Completed Round 2 • Recommendation: STRONG HIRE",
        overallScore: 92,
        algorithmScore: 95,
        systemDesignScore: 90,
        communicationScore: 94,
        proctorIntegrity: "96% (Verified)",
        notes: "Exemplary async architecture skills. Designed clean queue flush mechanisms with optimal React render isolation.",
      },
      {
        id: "cmp-david",
        name: "David Chen",
        subtitle: "Completed Round 2 • Recommendation: HIRE",
        overallScore: 86,
        algorithmScore: 88,
        systemDesignScore: 86,
        communicationScore: 84,
        proctorIntegrity: "82% (1 Tab Switch)",
        notes: "Strong system design thinking. Slight hesitation in explaining React hook dependency arrays, but recovered well.",
      },
    ];
    try {
      const saved = JSON.parse(localStorage.getItem("hireshield_comparison_candidates") || "null");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      // ignore storage errors
    }
    return defaults;
  });
  const [showAddCompare, setShowAddCompare] = useState(false);
  const [cmpName, setCmpName] = useState("");
  const [cmpVerdict, setCmpVerdict] = useState("STRONG HIRE");
  const [cmpAlgo, setCmpAlgo] = useState(90);
  const [cmpSys, setCmpSys] = useState(88);
  const [cmpComm, setCmpComm] = useState(90);
  const [cmpTrust, setCmpTrust] = useState(95);
  const [cmpNotes, setCmpNotes] = useState("");

  const persistComparison = (next: ComparisonCandidate[]) => {
    setComparisonCandidates(next);
    try {
      localStorage.setItem("hireshield_comparison_candidates", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleCreateInterview = (e: React.FormEvent) => {
    e.preventDefault();
    setScheduleError(null);
    if (!newCandidateName.trim() || !newCandidateEmail.trim()) {
      setScheduleError("Candidate name and email are required.");
      return;
    }
    if (newDate < todayStr) {
      setScheduleError("Please select today or a future date.");
      return;
    }
    const created: ScheduledInterview = {
      id: `int-${Date.now().toString(36)}`,
      candidateId: `cand-${Date.now().toString(36)}`,
      candidateName: newCandidateName.trim(),
      candidateEmail: newCandidateEmail.trim().toLowerCase(),
      interviewerId: "int-1",
      interviewerName,
      interviewerEmail,
      positionId: "pos-1",
      roleTitle: newRoleTitle,
      department: "Engineering",
      scheduledDate: newDate,
      scheduledTime: newTime,
      durationMinutes: 45,
      status: "scheduled",
      meetingLink: `https://hireshield.ai/room/${Date.now().toString(36)}`,
      skills: ["React", "TypeScript", "System Design"],
    };
    setInterviews(prev => [created, ...prev]);
    try {
      const existing = JSON.parse(localStorage.getItem("hireshield_scheduled_rounds") || "[]");
      localStorage.setItem("hireshield_scheduled_rounds", JSON.stringify([created, ...(Array.isArray(existing) ? existing : [])]));
    } catch {
      // ignore storage errors
    }
    setScheduleSuccess(true);
    setTimeout(() => {
      setShowScheduleModal(false);
      setScheduleSuccess(false);
      setNewCandidateName("");
      setNewCandidateEmail("");
    }, 1000);
  };

  const handleDeleteInterview = (interviewId: string) => {
    setInterviews((prev) => prev.filter((item) => item.id !== interviewId));
    try {
      const saved = JSON.parse(localStorage.getItem("hireshield_scheduled_rounds") || "[]");
      if (Array.isArray(saved)) {
        localStorage.setItem(
          "hireshield_scheduled_rounds",
          JSON.stringify(saved.filter((item: ScheduledInterview) => item.id !== interviewId))
        );
      }
      if (MOCK_SCHEDULED_INTERVIEWS.some((m) => m.id === interviewId)) {
        const deletedIds: string[] = JSON.parse(localStorage.getItem("hireshield_deleted_rounds") || "[]");
        if (!deletedIds.includes(interviewId)) {
          localStorage.setItem("hireshield_deleted_rounds", JSON.stringify([...deletedIds, interviewId]));
        }
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveRubric = () => {
    setEvaluationSaved(true);
    setTimeout(() => setEvaluationSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Horizontal Category Chips (mobile) + Schedule CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pb-3 border-b border-[#303030]">
        <div className="flex sm:hidden items-center gap-2.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab("pipeline")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${activeTab === "pipeline"
              ? "bg-[#FFFFFF] text-[#0F0F0F]"
              : "bg-[#272727] text-[#FFFFFF] hover:bg-[#3F3F3F] border border-[#303030]"
              }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Interview Pipeline</span>
          </button>

          <button
            onClick={() => setActiveTab("evaluator")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${activeTab === "evaluator"
              ? "bg-[#FFFFFF] text-[#0F0F0F]"
              : "bg-[#272727] text-[#FFFFFF] hover:bg-[#3F3F3F] border border-[#303030]"
              }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span>Live Co-Pilot &amp; Rubric</span>
          </button>

          <button
            onClick={() => setActiveTab("comparison")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${activeTab === "comparison"
              ? "bg-[#FFFFFF] text-[#0F0F0F]"
              : "bg-[#272727] text-[#FFFFFF] hover:bg-[#3F3F3F] border border-[#303030]"
              }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Candidate Comparison</span>
          </button>

          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${activeTab === "reports"
              ? "bg-[#FFFFFF] text-[#0F0F0F]"
              : "bg-[#272727] text-[#FFFFFF] hover:bg-[#3F3F3F] border border-[#303030]"
              }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Hiring Verdicts</span>
          </button>
        </div>

        <button
          onClick={() => setShowScheduleModal(true)}
          className="px-4 py-1.5 bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#0F0F0F] font-bold text-xs rounded-full transition-all cursor-pointer flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Schedule &amp; Invite Candidate</span>
        </button>
      </div>

      {/* Tab: Pipeline */}
      {activeTab === "pipeline" && (() => {
        const q = searchQuery.trim().toLowerCase();
        const filteredInterviews = q
          ? interviews.filter(
              (i) =>
                i.candidateName.toLowerCase().includes(q) ||
                i.roleTitle.toLowerCase().includes(q) ||
                i.department.toLowerCase().includes(q) ||
                i.candidateEmail.toLowerCase().includes(q)
            )
          : interviews;

        const scheduledTodayCount = interviews.filter(
          (i) => i.scheduledDate === todayStr || i.scheduledDate.toLowerCase() === "today"
        ).length;
        const avgIntegrity = reports.length > 0
          ? (reports.reduce((sum, r) => sum + Math.max(0, 100 - r.suspicionScore), 0) / reports.length).toFixed(1)
          : "100.0";
        const uniqueRolesCount = new Set(interviews.map((i) => i.roleTitle.trim()).filter(Boolean)).size;
        const shortlistedCount = reports.filter((r) => r.shortlistStatus === "SHORTLISTED").length;

        return (
        <div className="space-y-6">
          {/* Header Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#272727] rounded-2xl p-4 border border-[#303030]">
              <span className="text-[10px] font-mono text-[#AAAAAA] uppercase font-bold block">Assigned Candidates</span>
              <span className="text-2xl font-heading font-extrabold text-[#FFFFFF] mt-1 block">{interviews.length}</span>
            </div>
            <div className="bg-[#272727] rounded-2xl p-4 border border-[#303030]">
              <span className="text-[10px] font-mono text-[#AAAAAA] uppercase font-bold block">Scheduled Today</span>
              <span className="text-2xl font-heading font-extrabold text-[#FFFFFF] mt-1 block">{scheduledTodayCount}</span>
            </div>
            <div className="bg-[#272727] rounded-2xl p-4 border border-[#303030]">
              <span className="text-[10px] font-mono text-[#AAAAAA] uppercase font-bold block">Average Integrity Index</span>
              <span className="text-2xl font-heading font-extrabold text-emerald-400 mt-1 block">{avgIntegrity}%</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className="bg-[#272727] hover:bg-[#303030] rounded-2xl p-4 border border-[#303030] text-left transition-colors cursor-pointer"
              title="View Hiring Verdicts & Shortlisted Candidates"
            >
              <span className="text-[10px] font-mono text-[#AAAAAA] uppercase font-bold block">Hiring Offer Target</span>
              <span className="text-2xl font-heading font-extrabold text-sky-400 mt-1 block">
                {uniqueRolesCount} {uniqueRolesCount === 1 ? "Role" : "Roles"}
              </span>
              <span className="text-[10px] font-mono text-[#AAAAAA] mt-0.5 block">
                {shortlistedCount} Shortlisted • View Verdicts →
              </span>
            </button>
          </div>

          {/* YouTube-Style Responsive Content Grid for Candidate Sessions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#FFFFFF] uppercase font-mono tracking-wider flex items-center gap-2">
                <Users className="h-4 w-4 text-[#AAAAAA]" /> Candidate Pipeline &amp; Interview Sessions
              </h3>
              <span className="text-xs text-[#AAAAAA] font-mono">Real-time DB Sync</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredInterviews.map((interview) => (
                <div
                  key={interview.id}
                  className="group bg-[#0F0F0F] hover:bg-[#272727] rounded-2xl p-2.5 border border-transparent hover:border-[#303030] transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* 16:9 Rounded Thumbnail */}
                    <div
                      onClick={() => {
                        setActiveInterview(interview);
                        setActiveTab("evaluator");
                      }}
                      className="relative aspect-video rounded-xl overflow-hidden bg-[#272727] border border-[#303030] p-4 flex flex-col justify-between cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#0F0F0F]/80 border border-[#303030] text-[#FFFFFF] text-[10px] font-mono font-semibold">
                          {interview.department}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold">
                          {interview.status.toUpperCase()}
                        </span>
                      </div>

                      <div className="flex items-center justify-center my-auto">
                        <div className="h-11 w-11 rounded-full bg-[#0F0F0F]/80 border border-[#303030] flex items-center justify-center text-[#FFFFFF] group-hover:scale-110 transition-transform">
                          <Video className="h-5 w-5" />
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-[#AAAAAA] truncate max-w-[140px]">
                          {interview.candidateEmail}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#0F0F0F]/90 text-[#FFFFFF] text-[10px] font-mono font-bold">
                          {interview.scheduledTime}
                        </span>
                      </div>
                    </div>

                    {/* Flex Row Below: Circular Avatar Left + 2-Line Title & Muted Metadata Right */}
                    <div className="flex gap-3 pt-3 px-1">
                      <div className="h-9 w-9 rounded-full bg-indigo-600 text-[#FFFFFF] font-bold text-xs flex items-center justify-center shrink-0">
                        {interview.candidateName.split(" ").map((w) => w[0]).join("")}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h4 className="text-sm font-bold text-[#FFFFFF] line-clamp-2 leading-snug">
                          {interview.roleTitle}
                        </h4>
                        <p className="text-xs text-[#AAAAAA] truncate">
                          {interview.candidateName}
                        </p>
                        <p className="text-[11px] text-[#AAAAAA] font-mono">
                          {interview.scheduledDate} • {interview.scheduledTime}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Existing Action Buttons Preserved */}
                  <div className="pt-3 px-1 flex items-center gap-2">
                    <button
                      onClick={() => setSelectedResumeCandidate(interview)}
                      className="flex-1 py-1.5 rounded-full bg-[#272727] hover:bg-[#3F3F3F] border border-[#303030] text-[#FFFFFF] font-semibold text-[11px] flex items-center justify-center gap-1 cursor-pointer transition-all"
                    >
                      <FileText className="h-3 w-3" />
                      <span>Resume</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveInterview(interview);
                        setActiveTab("evaluator");
                      }}
                      className="flex-1 py-1.5 rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#0F0F0F] font-bold text-[11px] transition-all cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Video className="h-3 w-3" />
                      <span>Start / Proctor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteInterview(interview.id)}
                      className="p-1.5 rounded-full bg-[#272727] hover:bg-rose-950/70 border border-[#303030] hover:border-rose-600 text-[#AAAAAA] hover:text-rose-400 transition-all cursor-pointer shrink-0"
                      title="Delete Interview Round"
                      aria-label={`Delete ${interview.roleTitle}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        );
      })()}

      {/* Tab: Live Co-Pilot & Rubric Evaluation */}
      {activeTab === "evaluator" && (
        <div className="space-y-6">
          {/* Active Candidate Session Banner */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-sky-500 text-white font-extrabold text-lg flex items-center justify-center">
                {activeInterview.candidateName.split(" ").map(w => w[0]).join("")}
              </div>
              <div>
                <span className="text-[10px] font-mono text-emerald-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> LIVE CO-PILOT SESSION
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {activeInterview.candidateName} — {activeInterview.roleTitle}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onStartLiveInterview(activeInterview)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Video className="h-4 w-4" />
                <span>Join Live Assessment Room</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: AI Question Recommendations & Probing Prompts (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white font-mono uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-indigo-500 animate-pulse" /> AI Co-Pilot Suggested Follow-Ups
                  </h4>
                  <span className="text-[10px] font-mono text-slate-400">Gemini 2.5 Flash</span>
                </div>

                <div className="space-y-2.5">
                  {aiSuggestions.map((prompt, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1.5 hover:border-indigo-300 transition-all cursor-pointer"
                      onClick={() => {
                        navigator.clipboard?.writeText(prompt).catch(() => { });
                        setCopiedPromptIdx(i);
                        setTimeout(() => setCopiedPromptIdx((prev) => (prev === i ? null : prev)), 2000);
                      }}
                    >
                      <div className="flex items-center justify-between text-[10px] text-indigo-600 dark:text-indigo-400 font-mono font-bold">
                        <span>SUGGESTED QUESTION #{i + 1}</span>
                        <span>{copiedPromptIdx === i ? "✓ Copied!" : "Click to Copy"}</span>
                      </div>
                      <p className="leading-relaxed font-sans">{prompt}</p>
                    </div>
                  ))}
                </div>

                {/* Dispatch Coding Challenge Quick Pill */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                      Push Algorithm to Candidate Editor:
                    </span>
                    {pushedChallenge && (
                      <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        ✓ Pushed "{pushedChallenge}"
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {MOCK_CODING_CHALLENGES.map((ch) => (
                      <button
                        key={ch.id}
                        onClick={() => {
                          setPushedChallenge(ch.title);
                          setTimeout(() => setPushedChallenge((prev) => (prev === ch.title ? null : prev)), 2500);
                        }}
                        className="p-2 bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 rounded-xl text-left text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-all cursor-pointer truncate"
                      >
                        {ch.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Rubric Scoring & Notes (7 cols) */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white font-mono uppercase tracking-wider">
                  Technical Rubric & Evaluator Notes
                </h4>
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  Scale: 1 (Poor) to 5 (Mastery)
                </span>
              </div>

              {/* Rubric Sliders Grid */}
              <div className="space-y-3.5">
                {[
                  { label: "Technical Competence & Architecture", key: "technicalScore" },
                  { label: "Algorithm & Coding Quality", key: "codingScore" },
                  { label: "System Design & Concurrency", key: "systemDesignScore" },
                  { label: "Communication & Technical Articulation", key: "communicationScore" },
                  { label: "Problem Solving & Reasoning Under Pressure", key: "problemSolvingScore" },
                ].map((item) => (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{item.label}</span>
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {(rubric as any)[item.key]} / 5
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="1"
                      value={(rubric as any)[item.key]}
                      onChange={(e) => setRubric({ ...rubric, [item.key]: Number(e.target.value) })}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                ))}
              </div>

              {/* Interviewer Private Notes */}
              <div className="space-y-1.5 pt-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Private Interviewer Observations & Qualitative Notes:
                </label>
                <textarea
                  value={rubric.interviewerNotes}
                  onChange={(e) => setRubric({ ...rubric, interviewerNotes: e.target.value })}
                  rows={3}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 leading-relaxed font-sans"
                  placeholder="Record strengths, edge cases addressed, and behavioral notes..."
                />
              </div>

              {/* Hiring Verdict Radio */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Final Hiring Recommendation Verdict:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { val: "STRONG_HIRE", label: "Strong Hire", color: "emerald" },
                    { val: "HIRE", label: "Hire", color: "teal" },
                    { val: "LEANING_HIRE", label: "Leaning Hire", color: "sky" },
                    { val: "REJECT", label: "Reject", color: "rose" },
                  ].map((verdict) => (
                    <button
                      key={verdict.val}
                      type="button"
                      onClick={() => setRubric({ ...rubric, hiringVerdict: verdict.val as any })}
                      className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-center border ${rubric.hiringVerdict === verdict.val
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300"
                        }`}
                    >
                      {verdict.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-mono">
                  {evaluationSaved ? (
                    <span className="text-emerald-500 font-bold flex items-center gap-1">
                      <Check className="h-4 w-4" /> Rubric Evaluation Saved & Signed
                    </span>
                  ) : isSupabaseConnected() ? "Draft auto-saving to PostgreSQL" : "Draft auto-saving locally"}
                </span>

                <button
                  onClick={handleSaveRubric}
                  className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-sky-500 hover:from-indigo-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Award className="h-4 w-4" />
                  <span>Submit Final Scorecard</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Candidate Comparison Matrix */}
      {activeTab === "comparison" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Cohort Candidate Benchmark Comparison</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Comparing finalists side-by-side across technical, design, and integrity metrics</p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-xs font-mono font-bold rounded-xl">
                  {comparisonCandidates.length} {comparisonCandidates.length === 1 ? "Finalist" : "Finalists"}
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddCompare((prev) => !prev)}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{showAddCompare ? "Close" : "Add Candidate"}</span>
                </button>
              </div>
            </div>

            {showAddCompare && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-indigo-500/40 space-y-4">
                {reports.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                      Quick Add from Evaluated Reports:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {reports.map((rep) => {
                        const alreadyAdded = comparisonCandidates.some(
                          (c) => c.name.toLowerCase() === rep.candidateName.toLowerCase()
                        );
                        return (
                          <button
                            key={rep.id}
                            type="button"
                            disabled={alreadyAdded}
                            onClick={() => {
                              const overall = Math.round(
                                (rep.technicalScore + rep.confidenceScore + rep.communicationScore) / 3
                              );
                              const trust = Math.max(0, 100 - rep.suspicionScore);
                              persistComparison([
                                ...comparisonCandidates,
                                {
                                  id: `cmp-${rep.id}`,
                                  name: rep.candidateName,
                                  subtitle: `${rep.jobTitle} • Verdict: ${rep.shortlistStatus}`,
                                  overallScore: overall,
                                  algorithmScore: rep.technicalScore,
                                  systemDesignScore: rep.confidenceScore,
                                  communicationScore: rep.communicationScore,
                                  proctorIntegrity: `${trust}% (${rep.suspiciousActivities.length} Alerts)`,
                                  notes: rep.qualitativeNotes.overallRecommendation,
                                },
                              ]);
                              setShowAddCompare(false);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                          >
                            <Plus className="h-3 w-3 text-indigo-500" />
                            <span>{rep.candidateName} ({rep.technicalScore}%)</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!cmpName.trim()) return;
                    const overall = Math.round((Number(cmpAlgo) + Number(cmpSys) + Number(cmpComm)) / 3);
                    persistComparison([
                      ...comparisonCandidates,
                      {
                        id: `cmp-${Date.now().toString(36)}`,
                        name: cmpName.trim(),
                        subtitle: `Evaluated • Recommendation: ${cmpVerdict}`,
                        overallScore: overall,
                        algorithmScore: Number(cmpAlgo),
                        systemDesignScore: Number(cmpSys),
                        communicationScore: Number(cmpComm),
                        proctorIntegrity: `${Number(cmpTrust)}% (Verified)`,
                        notes: cmpNotes.trim() || "Added to cohort benchmark comparison.",
                      },
                    ]);
                    setCmpName("");
                    setCmpNotes("");
                    setShowAddCompare(false);
                  }}
                  className="grid grid-cols-1 sm:grid-cols-6 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800"
                >
                  <input
                    type="text"
                    value={cmpName}
                    onChange={(e) => setCmpName(e.target.value)}
                    placeholder="Candidate Name"
                    required
                    className="sm:col-span-2 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <select
                    value={cmpVerdict}
                    onChange={(e) => setCmpVerdict(e.target.value)}
                    className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  >
                    <option value="STRONG HIRE">STRONG HIRE</option>
                    <option value="HIRE">HIRE</option>
                    <option value="LEANING HIRE">LEANING HIRE</option>
                    <option value="STANDBY">STANDBY</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={cmpAlgo}
                    onChange={(e) => setCmpAlgo(Number(e.target.value))}
                    placeholder="Algo %"
                    title="Algorithm Score %"
                    className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={cmpSys}
                    onChange={(e) => setCmpSys(Number(e.target.value))}
                    placeholder="Sys %"
                    title="System Design %"
                    className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={cmpComm}
                    onChange={(e) => setCmpComm(Number(e.target.value))}
                    placeholder="Comm %"
                    title="Communication %"
                    className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={cmpNotes}
                    onChange={(e) => setCmpNotes(e.target.value)}
                    placeholder="Evaluator comparison notes..."
                    className="sm:col-span-4 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={cmpTrust}
                    onChange={(e) => setCmpTrust(Number(e.target.value))}
                    placeholder="Trust %"
                    title="Proctor Integrity %"
                    className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Add to Compare
                  </button>
                </form>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {comparisonCandidates.map((cand) => (
                <div
                  key={cand.id}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{cand.name}</h4>
                        <p className="text-[10px] text-slate-400 font-mono">{cand.subtitle}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-base font-heading font-extrabold ${
                          cand.overallScore >= 90 ? "text-emerald-600 dark:text-emerald-400" : "text-indigo-600 dark:text-indigo-400"
                        }`}>
                          {cand.overallScore}/100
                        </span>
                        <button
                          type="button"
                          onClick={() => persistComparison(comparisonCandidates.filter((c) => c.id !== cand.id))}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                          title={`Remove ${cand.name} from comparison`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs font-mono">
                      <div className="flex justify-between">
                        <span>Algorithm Score:</span>
                        <strong className="text-indigo-600">{cand.algorithmScore}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>System Design:</span>
                        <strong className="text-sky-600">{cand.systemDesignScore}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Communication:</span>
                        <strong className="text-emerald-600">{cand.communicationScore}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Proctor Integrity:</span>
                        <strong className="text-teal-600">{cand.proctorIntegrity}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-white dark:bg-slate-800 rounded-xl text-[11px] text-slate-600 dark:text-slate-300 font-sans border border-slate-200 dark:border-slate-700">
                    "{cand.notes}"
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Reports */}
      {activeTab === "reports" && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase font-mono tracking-wider">
              Signed Evaluator Reports & Hiring Recommendations
            </h3>
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export PDF Batch</span>
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            All reports feature cryptographic integrity hashing, proctoring telemetry snapshots, and interviewer rubric signoffs.
          </p>

          <div className="space-y-3">
            {reports.slice(0, 4).map((rep) => (
              <div key={rep.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">{rep.candidateName} — {rep.jobTitle}</h4>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    Scores: Tech {rep.technicalScore} • Comm {rep.communicationScore} • Proctor Trust {100 - rep.suspicionScore}%
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold ${rep.shortlistStatus === "SHORTLISTED"
                    ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}>
                    {rep.shortlistStatus}
                  </span>
                  <button
                    onClick={() => window.print()}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                    title="Print report"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      <AnimatePresence>
        {showScheduleModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-indigo-600" />
                  <span>Schedule & Dispatch Candidate Invitation</span>
                </h3>
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-lg font-bold"
                >
                  ×
                </button>
              </div>

              {scheduleSuccess ? (
                <div className="py-8 text-center space-y-2">
                  <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto animate-bounce" />
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">Invitation Dispatched!</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Candidate has received secure login credentials, device checklist link, and calendar invite.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleCreateInterview} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Candidate Full Name</label>
                    <input
                      type="text"
                      value={newCandidateName}
                      onChange={(e) => setNewCandidateName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      required
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Candidate Email</label>
                    <input
                      type="email"
                      value={newCandidateEmail}
                      onChange={(e) => setNewCandidateEmail(e.target.value)}
                      placeholder="alex.morgan@domain.com"
                      required
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Target Role Title</label>
                    <select
                      value={isAddingCustomRole ? "__add_new__" : newRoleTitle}
                      onChange={(e) => {
                        if (e.target.value === "__add_new__") {
                          setIsAddingCustomRole(true);
                        } else {
                          setIsAddingCustomRole(false);
                          setNewRoleTitle(e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    >
                      {availableRoles.map((roleOpt) => (
                        <option key={roleOpt} value={roleOpt}>
                          {roleOpt}
                        </option>
                      ))}
                      <option value="__add_new__">+ Add New Role...</option>
                    </select>

                    {isAddingCustomRole && (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={customRoleInput}
                          onChange={(e) => setCustomRoleInput(e.target.value)}
                          placeholder="Enter new role title (e.g. Full-Stack Python Engineer)"
                          className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-indigo-500 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const trimmed = customRoleInput.trim();
                            if (!trimmed) return;
                            if (!availableRoles.includes(trimmed)) {
                              const nextRoles = [...availableRoles, trimmed];
                              setAvailableRoles(nextRoles);
                              try {
                                localStorage.setItem("hireshield_custom_roles", JSON.stringify(nextRoles));
                              } catch {
                                // ignore storage errors
                              }
                            }
                            setNewRoleTitle(trimmed);
                            setCustomRoleInput("");
                            setIsAddingCustomRole(false);
                          }}
                          className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl cursor-pointer shrink-0"
                        >
                          Add Role
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Date</label>
                      <input
                        type="date"
                        min={todayStr}
                        value={newDate}
                        onChange={(e) => setNewDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Time</label>
                      <input
                        type="time"
                        value={newTime}
                        onChange={(e) => setNewTime(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {scheduleError && (
                    <p className="text-xs text-rose-500 font-semibold">{scheduleError}</p>
                  )}

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowScheduleModal(false)}
                      className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5"
                    >
                      <Send className="h-4 w-4" />
                      <span>Dispatch Invitation</span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Resume Viewer Modal */}
      <AnimatePresence>
        {selectedResumeCandidate && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Parsed Resume Preview: {selectedResumeCandidate.candidateName}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">{selectedResumeCandidate.roleTitle}</p>
                </div>
                <button
                  onClick={() => setSelectedResumeCandidate(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-lg font-bold"
                >
                  ×
                </button>
              </div>

              {/* Parsed Resume Body */}
              <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 text-xs leading-relaxed max-h-96 overflow-y-auto">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span>Contact: {selectedResumeCandidate.candidateEmail}</span>
                  <span>Experience: 8+ Years</span>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-1">Executive Summary:</h4>
                  <p className="text-slate-600 dark:text-slate-400">
                    Senior UI Architect specializing in high-throughput enterprise SaaS applications, WebSockets, state machine design, WebRTC video streaming, and browser-based anti-tampering sandboxes.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-1">Key Verified Skills:</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedResumeCandidate.skills?.map((sk, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-mono text-[10px]">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setSelectedResumeCandidate(null)}
                  className="px-5 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl"
                >
                  Close Preview
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
