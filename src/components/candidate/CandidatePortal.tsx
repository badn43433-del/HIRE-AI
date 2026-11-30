/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  Calendar, Video, Award, User, ShieldCheck, 
  Clock, ArrowRight, Upload, FileText, CheckCircle2,
  Sparkles, ExternalLink, Download, AlertCircle, RefreshCw, Plus, X, Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import DeviceDiagnostics from "./DeviceDiagnostics";
import WaitingRoom from "./WaitingRoom";
import LiveInterviewSuite from "./LiveInterviewSuite";
import { ScheduledInterview, AIEvaluationReport } from "../../types";
import { MOCK_SCHEDULED_INTERVIEWS } from "../../mockData";

interface CandidatePortalProps {
  candidateName: string;
  candidateEmail: string;
  reports: AIEvaluationReport[];
  onRefreshReports?: () => void;
  searchQuery?: string;
}

export default function CandidatePortal({
  candidateName,
  candidateEmail,
  reports,
  onRefreshReports,
  searchQuery = ""
}: CandidatePortalProps) {
  // Navigation tabs: "interviews" | "diagnostics" | "waiting_room" | "live_room" | "profile" | "scorecards"
  const [currentTab, setCurrentTab] = useState<"interviews" | "diagnostics" | "waiting_room" | "live_room" | "profile" | "scorecards">("interviews");

  // Scheduled rounds (persisted in localStorage + mock defaults)
  const [scheduledInterviews, setScheduledInterviews] = useState<ScheduledInterview[]>(() => {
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

  // Create Technical Round modal state
  const todayStr = new Date().toISOString().split("T")[0];
  const [showCreateRoundModal, setShowCreateRoundModal] = useState(false);
  const [roundRoleTitle, setRoundRoleTitle] = useState("");
  const [roundDepartment, setRoundDepartment] = useState("Engineering");
  const [roundInterviewerName, setRoundInterviewerName] = useState("Marcus Vance");
  const [roundDate, setRoundDate] = useState(todayStr);
  const [roundTime, setRoundTime] = useState("15:00");
  const [roundDuration, setRoundDuration] = useState(45);
  const [roundSkills, setRoundSkills] = useState("React, TypeScript, System Design");
  const [roundError, setRoundError] = useState<string | null>(null);

  // Selected active interview
  const [activeInterview, setActiveInterview] = useState<ScheduledInterview>(scheduledInterviews[0] || MOCK_SCHEDULED_INTERVIEWS[0]);

  // Profile fields & resume upload state
  const [bio, setBio] = useState("Senior Frontend Engineer specializing in high-concurrency React architectures, WebRTC, and distributed system security.");
  const [skills, setSkills] = useState(["React 19", "TypeScript", "WebRTC", "FastAPI", "Vite", "Tailwind CSS", "Distributed Systems"]);
  const [newSkill, setNewSkill] = useState("");
  const [resumeFileName, setResumeFileName] = useState("sarah_jenkins_lead_fe.pdf");
  const [resumeUploaded, setResumeUploaded] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  // Completed session report
  const [recentEvaluation, setRecentEvaluation] = useState<any>(null);

  const handleCreateRound = (e: React.FormEvent) => {
    e.preventDefault();
    setRoundError(null);
    if (!roundRoleTitle.trim()) {
      setRoundError("Role / Technical Round title is required.");
      return;
    }
    if (roundDate < todayStr) {
      setRoundError("Please select today or a future date.");
      return;
    }
    const created: ScheduledInterview = {
      id: `round-${Date.now().toString(36)}`,
      candidateId: `cand-${Date.now().toString(36)}`,
      candidateName,
      candidateEmail,
      interviewerId: "int-custom",
      interviewerName: roundInterviewerName.trim() || "Technical Lead",
      interviewerEmail: "panel@hireshield.ai",
      positionId: "pos-custom",
      roleTitle: roundRoleTitle.trim(),
      department: roundDepartment.trim() || "Engineering",
      scheduledDate: roundDate,
      scheduledTime: roundTime,
      durationMinutes: Number(roundDuration) || 45,
      status: "scheduled",
      meetingLink: `https://hireshield.ai/room/${Date.now().toString(36)}`,
      skills: roundSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    setScheduledInterviews((prev) => {
      const updated = [created, ...prev];
      try {
        const customOnly = updated.filter((item) => !MOCK_SCHEDULED_INTERVIEWS.some((m) => m.id === item.id));
        localStorage.setItem("hireshield_scheduled_rounds", JSON.stringify(customOnly));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
    setRoundRoleTitle("");
    setShowCreateRoundModal(false);
  };

  const handleDeleteRound = (roundId: string) => {
    setScheduledInterviews((prev) => {
      const updated = prev.filter((item) => item.id !== roundId);
      try {
        const customOnly = updated.filter((item) => !MOCK_SCHEDULED_INTERVIEWS.some((m) => m.id === item.id));
        localStorage.setItem("hireshield_scheduled_rounds", JSON.stringify(customOnly));
        if (MOCK_SCHEDULED_INTERVIEWS.some((m) => m.id === roundId)) {
          const deletedIds: string[] = JSON.parse(localStorage.getItem("hireshield_deleted_rounds") || "[]");
          if (!deletedIds.includes(roundId)) {
            localStorage.setItem("hireshield_deleted_rounds", JSON.stringify([...deletedIds, roundId]));
          }
        }
      } catch {
        // ignore storage errors
      }
      if (activeInterview?.id === roundId && updated.length > 0) {
        setActiveInterview(updated[0]);
      }
      return updated;
    });
  };

  const handleStartInterviewFlow = (interview: ScheduledInterview) => {
    setActiveInterview(interview);
    setCurrentTab("diagnostics"); // Step 1: Pre-flight check
  };

  const handleDiagnosticsPassed = () => {
    setCurrentTab("waiting_room"); // Step 2: Waiting room
  };

  const handleEnterLiveRoom = () => {
    setCurrentTab("live_room"); // Step 3: Live Assessment Room
  };

  const handleEndLiveInterview = (summary: any) => {
    setRecentEvaluation(summary);
    setCurrentTab("scorecards"); // Step 4: Final scorecard review
    if (onRefreshReports) onRefreshReports();
  };

  const handleResumeDrop = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      setTimeout(() => {
        setResumeFileName(file.name);
        setResumeUploaded(true);
        setIsUploading(false);
      }, 800);
    }
  };

  const addSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills(prev => [...prev, newSkill.trim()]);
      setNewSkill("");
    }
  };

  const removeSkill = (s: string) => {
    setSkills(skills.filter(item => item !== s));
  };

  return (
    <div className="space-y-6">
      {/* Horizontal Category Chips */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-2 border-b border-[#303030] no-scrollbar">
        <button
          onClick={() => setCurrentTab("interviews")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            currentTab === "interviews"
              ? "bg-[#FFFFFF] text-[#0F0F0F]"
              : "bg-[#272727] text-[#FFFFFF] hover:bg-[#3F3F3F] border border-[#303030]"
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>Upcoming Interviews</span>
        </button>

        <button
          onClick={() => setCurrentTab("diagnostics")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            currentTab === "diagnostics"
              ? "bg-[#FFFFFF] text-[#0F0F0F]"
              : "bg-[#272727] text-[#FFFFFF] hover:bg-[#3F3F3F] border border-[#303030]"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Device &amp; Speed Test</span>
        </button>

        <button
          onClick={() => setCurrentTab("profile")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            currentTab === "profile"
              ? "bg-[#FFFFFF] text-[#0F0F0F]"
              : "bg-[#272727] text-[#FFFFFF] hover:bg-[#3F3F3F] border border-[#303030]"
          }`}
        >
          <User className="h-3.5 w-3.5" />
          <span>Resume &amp; Profile</span>
        </button>

        <button
          onClick={() => setCurrentTab("scorecards")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            currentTab === "scorecards"
              ? "bg-[#FFFFFF] text-[#0F0F0F]"
              : "bg-[#272727] text-[#FFFFFF] hover:bg-[#3F3F3F] border border-[#303030]"
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>My AI Scorecards</span>
        </button>
      </div>

      {/* Main Tab Screen Switcher */}
      <div>
        {currentTab === "interviews" && (() => {
          const q = searchQuery.trim().toLowerCase();
          const filteredInterviews = q
            ? scheduledInterviews.filter(
                (i) =>
                  i.roleTitle.toLowerCase().includes(q) ||
                  i.department.toLowerCase().includes(q) ||
                  i.interviewerName.toLowerCase().includes(q)
              )
            : scheduledInterviews;

          return (
          <div className="space-y-6">
            {/* Welcome Banner */}
            <div className="bg-[#272727] rounded-2xl p-6 sm:p-7 text-[#FFFFFF] relative overflow-hidden border border-[#303030]">
              <div className="space-y-2 relative z-10">
                <span className="px-3 py-1 rounded-full bg-[#0F0F0F] border border-[#303030] text-[10px] font-mono tracking-wider text-[#AAAAAA] uppercase">
                  Candidate Portal Active
                </span>
                <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-[#FFFFFF]">
                  Welcome, {candidateName}!
                </h2>
                <p className="text-xs text-[#AAAAAA] max-w-xl leading-relaxed">
                  You have scheduled rounds with technical evaluation leads. Review your upcoming interviews below, complete device pre-flight diagnostics, and join when ready.
                </p>
              </div>
            </div>

            {/* Upcoming Interviews Responsive YouTube-Style Grid */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[#FFFFFF] uppercase font-mono tracking-wider flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#AAAAAA]" /> Scheduled Live Technical Rounds
                </h3>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#AAAAAA] font-mono">
                    {filteredInterviews.length} Rounds Active
                  </span>
                  <button
                    id="create-technical-round-btn"
                    type="button"
                    onClick={() => setShowCreateRoundModal(true)}
                    className="px-4 py-1.5 rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#0F0F0F] font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create Technical Round</span>
                  </button>
                </div>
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
                        onClick={() => handleStartInterviewFlow(interview)}
                        className="relative aspect-video rounded-xl overflow-hidden bg-[#272727] border border-[#303030] p-4 flex flex-col justify-between cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#0F0F0F]/80 border border-[#303030] text-[#FFFFFF] text-[10px] font-mono font-semibold">
                            {interview.department}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold">
                            LIVE READY
                          </span>
                        </div>

                        <div className="flex items-center justify-center my-auto">
                          <div className="h-11 w-11 rounded-full bg-[#0F0F0F]/80 border border-[#303030] flex items-center justify-center text-[#FFFFFF] group-hover:scale-110 transition-transform">
                            <Video className="h-5 w-5" />
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex flex-wrap gap-1">
                            {interview.skills?.slice(0, 2).map((sk, idx) => (
                              <span key={idx} className="px-1.5 py-0.5 rounded bg-[#0F0F0F]/80 text-[#AAAAAA] text-[9px] font-mono">
                                {sk}
                              </span>
                            ))}
                          </div>
                          <span className="px-1.5 py-0.5 rounded bg-[#0F0F0F]/90 text-[#FFFFFF] text-[10px] font-mono font-bold">
                            {interview.durationMinutes}:00
                          </span>
                        </div>
                      </div>

                      {/* Flex Row Below: Circular Avatar Left + 2-Line Title & Muted Metadata Right */}
                      <div className="flex gap-3 pt-3 px-1">
                        <div className="h-9 w-9 rounded-full bg-indigo-600 text-[#FFFFFF] font-bold text-xs flex items-center justify-center shrink-0">
                          {interview.interviewerName.split(" ").map((w) => w[0]).join("")}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <h4 className="text-sm font-bold text-[#FFFFFF] line-clamp-2 leading-snug">
                            {interview.roleTitle}
                          </h4>
                          <p className="text-xs text-[#AAAAAA] truncate">
                            {interview.interviewerName}
                          </p>
                          <p className="text-[11px] text-[#AAAAAA] font-mono">
                            {interview.scheduledDate} • {interview.scheduledTime}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 px-1 flex items-center gap-2">
                      <button
                        onClick={() => handleStartInterviewFlow(interview)}
                        className="flex-1 py-2 bg-[#272727] group-hover:bg-[#FFFFFF] text-[#FFFFFF] group-hover:text-[#0F0F0F] font-semibold text-xs rounded-full border border-[#303030] transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>Pre-Flight &amp; Join</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRound(interview.id)}
                        className="p-2 rounded-full bg-[#272727] hover:bg-rose-950/70 border border-[#303030] hover:border-rose-600 text-[#AAAAAA] hover:text-rose-400 transition-all cursor-pointer shrink-0"
                        title="Delete Technical Round"
                        aria-label={`Delete ${interview.roleTitle}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {filteredInterviews.length === 0 && (
                <div className="bg-[#272727] border border-[#303030] rounded-2xl p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#FFFFFF]">No Scheduled Live Technical Rounds</p>
                  <p className="text-xs text-[#AAAAAA]">Create a new technical round to begin your pre-flight diagnostics and assessment.</p>
                  <button
                    type="button"
                    onClick={() => setShowCreateRoundModal(true)}
                    className="px-4 py-2 rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#0F0F0F] font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create Technical Round</span>
                  </button>
                </div>
              )}
            </div>
          </div>
          );
        })()}

        {currentTab === "diagnostics" && (
          <DeviceDiagnostics
            candidateName={candidateName}
            onAllPassed={handleDiagnosticsPassed}
          />
        )}

        {currentTab === "waiting_room" && (
          <WaitingRoom
            interview={activeInterview}
            candidateName={candidateName}
            onEnterLiveRoom={handleEnterLiveRoom}
          />
        )}

        {currentTab === "live_room" && (
          <LiveInterviewSuite
            interview={activeInterview}
            candidateName={candidateName}
            candidateEmail={candidateEmail}
            onEndInterview={handleEndLiveInterview}
          />
        )}

        {currentTab === "profile" && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center gap-3 pb-5 border-b border-slate-100 dark:border-slate-700">
                <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white font-extrabold text-lg flex items-center justify-center shadow-md">
                  {candidateName.split(" ").map(w => w[0]).join("")}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{candidateName}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{candidateEmail}</p>
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Executive Bio / Summary</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>

              {/* Resume Upload Box */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Resume & Credentials</label>
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center space-y-3 bg-slate-50 dark:bg-slate-900/50">
                  <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <FileText className="h-6 w-6" />
                  </div>
                  {resumeUploaded ? (
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                        <CheckCircle2 className="h-4 w-4" /> Active Resume: {resumeFileName}
                      </p>
                      <p className="text-[10px] text-slate-400">PDF Document • Parsed for AI Evaluation Lead</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Drag & drop or browse your resume (PDF, DOCX)
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Maximum size: 10MB</p>
                    </div>
                  )}

                  <label className="inline-block px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl cursor-pointer transition-all shadow-xs">
                    {isUploading ? <RefreshCw className="h-4 w-4 animate-spin inline" /> : "Upload New Resume"}
                    <input type="file" accept=".pdf,.docx" className="hidden" onChange={handleResumeDrop} />
                  </label>
                </div>
              </div>

              {/* Skills Tags Manager */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Technical Skills & Expertise</label>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span 
                      key={skill}
                      className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs font-mono font-medium flex items-center gap-1.5"
                    >
                      {skill}
                      <button
                        onClick={() => removeSkill(skill)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer ml-1 text-xs"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <form onSubmit={addSkill} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add skill (e.g. Docker, GraphQL)..."
                    className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {currentTab === "scorecards" && (() => {
          const matchingReport = reports.find(
            (r) =>
              r.candidateEmail?.toLowerCase() === candidateEmail?.toLowerCase() ||
              r.candidateName?.toLowerCase() === candidateName?.toLowerCase()
          ) || reports[0];
          const trustScoreVal = typeof recentEvaluation?.trustScore === "number"
            ? recentEvaluation.trustScore
            : matchingReport
              ? Math.max(0, 100 - matchingReport.suspicionScore)
              : 96;
          const codingVal = matchingReport?.technicalScore ?? 92;
          const systemDesignVal = matchingReport?.confidenceScore ?? 88;
          const commVal = matchingReport?.communicationScore ?? 94;
          const alertCount = Array.isArray(recentEvaluation?.malpracticeEvents)
            ? recentEvaluation.malpracticeEvents.length
            : (matchingReport?.suspiciousActivities?.length ?? 0);
          const roleLabel = recentEvaluation?.role || matchingReport?.jobTitle || activeInterview.roleTitle;
          const evalStatus = matchingReport?.shortlistStatus || (recentEvaluation ? "SESSION COMPLETED" : "EVALUATED");
          const summaryText = recentEvaluation
            ? `Completed ${roleLabel} assessment (${recentEvaluation.durationMinutes ?? 0} min). Final Proctor Trust Score: ${trustScoreVal}% with ${alertCount} integrity alert(s) logged.`
            : matchingReport?.qualitativeNotes?.overallRecommendation ||
              "The candidate exhibited exceptional mastery in asynchronous UI architecture, properly addressing telemetry queue buffering and memory eviction under strict real-time constraints. Communication remained articulate and transparent throughout. Integrity verification scores showed zero severe malpractice incidents.";

          return (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-700">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">AI Technical Assessment Scorecard</h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Candidate: {recentEvaluation?.candidateName || candidateName} • {roleLabel}
                  </p>
                </div>
                <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 text-xs font-bold font-mono rounded-xl border border-emerald-200 dark:border-emerald-800">
                  STATUS: {evalStatus}
                </span>
              </div>

              {/* Metric dials */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Coding &amp; Algo</span>
                  <span className="text-xl font-heading font-extrabold text-indigo-600 dark:text-indigo-400">{codingVal}/100</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">System Design</span>
                  <span className="text-xl font-heading font-extrabold text-sky-600 dark:text-sky-400">{systemDesignVal}/100</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Communication</span>
                  <span className="text-xl font-heading font-extrabold text-emerald-600 dark:text-emerald-400">{commVal}/100</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Proctor Trust Score</span>
                  <span className={`text-xl font-heading font-extrabold ${
                    trustScoreVal >= 80 ? "text-teal-600 dark:text-teal-400" : trustScoreVal >= 60 ? "text-amber-600 dark:text-amber-400" : "text-rose-600 dark:text-rose-400"
                  }`}>{trustScoreVal}%</span>
                </div>
              </div>

              {/* Qualitative AI Summary */}
              <div className="p-5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 space-y-2">
                <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-300 font-mono uppercase flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-indigo-500" /> AI Executive Synthesis &amp; Hiring Recommendation
                </h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans">
                  {summaryText}
                </p>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Verified PDF Report</span>
                </button>
              </div>
            </div>
          </div>
          );
        })()}
      </div>
      {/* Create Scheduled Live Technical Round Modal */}
      {showCreateRoundModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#272727] border border-[#303030] rounded-2xl p-6 shadow-2xl space-y-4 text-[#FFFFFF]">
            <div className="flex items-center justify-between pb-3 border-b border-[#303030]">
              <h3 className="text-base font-bold">Schedule Live Technical Round</h3>
              <button
                type="button"
                onClick={() => setShowCreateRoundModal(false)}
                className="p-1.5 rounded-full hover:bg-[#3F3F3F] text-[#AAAAAA] hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRound} className="space-y-3">
              {roundError && (
                <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-700 text-xs text-rose-300">
                  {roundError}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#AAAAAA]">Role / Round Title</label>
                <input
                  type="text"
                  value={roundRoleTitle}
                  onChange={(e) => setRoundRoleTitle(e.target.value)}
                  placeholder="e.g. Senior Full-Stack Architecture Round"
                  className="w-full px-3 py-2 bg-[#0F0F0F] border border-[#303030] rounded-xl text-xs text-[#FFFFFF] focus:outline-none focus:border-[#3EA6FF]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#AAAAAA]">Department</label>
                  <input
                    type="text"
                    value={roundDepartment}
                    onChange={(e) => setRoundDepartment(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0F0F0F] border border-[#303030] rounded-xl text-xs text-[#FFFFFF] focus:outline-none focus:border-[#3EA6FF]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#AAAAAA]">Evaluator Name</label>
                  <input
                    type="text"
                    value={roundInterviewerName}
                    onChange={(e) => setRoundInterviewerName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0F0F0F] border border-[#303030] rounded-xl text-xs text-[#FFFFFF] focus:outline-none focus:border-[#3EA6FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#AAAAAA]">Date</label>
                  <input
                    type="date"
                    min={todayStr}
                    value={roundDate}
                    onChange={(e) => setRoundDate(e.target.value)}
                    className="w-full px-2.5 py-2 bg-[#0F0F0F] border border-[#303030] rounded-xl text-xs text-[#FFFFFF] focus:outline-none focus:border-[#3EA6FF]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#AAAAAA]">Time</label>
                  <input
                    type="time"
                    value={roundTime}
                    onChange={(e) => setRoundTime(e.target.value)}
                    className="w-full px-2.5 py-2 bg-[#0F0F0F] border border-[#303030] rounded-xl text-xs text-[#FFFFFF] focus:outline-none focus:border-[#3EA6FF]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#AAAAAA]">Mins</label>
                  <input
                    type="number"
                    min={15}
                    max={120}
                    step={15}
                    value={roundDuration}
                    onChange={(e) => setRoundDuration(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-[#0F0F0F] border border-[#303030] rounded-xl text-xs text-[#FFFFFF] focus:outline-none focus:border-[#3EA6FF]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#AAAAAA]">Focus Skills (comma-separated)</label>
                <input
                  type="text"
                  value={roundSkills}
                  onChange={(e) => setRoundSkills(e.target.value)}
                  placeholder="React, TypeScript, System Design"
                  className="w-full px-3 py-2 bg-[#0F0F0F] border border-[#303030] rounded-xl text-xs text-[#FFFFFF] focus:outline-none focus:border-[#3EA6FF]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateRoundModal(false)}
                  className="px-4 py-2 rounded-full bg-[#0F0F0F] hover:bg-[#3F3F3F] border border-[#303030] text-xs font-semibold text-[#AAAAAA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#0F0F0F] text-xs font-bold cursor-pointer"
                >
                  Create Round
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
