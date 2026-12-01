/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { ShieldCheck, FileText, LogOut, ShieldAlert, RefreshCw, Menu, Search, Bell, LayoutDashboard, Lock, Calendar, User, Award, Video, BarChart3 } from "lucide-react";

import AuthPortal from "./components/auth/AuthPortal";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import CandidatePortal from "./components/candidate/CandidatePortal";
import InterviewerPortal from "./components/interviewer/InterviewerPortal";
import ReportsHub from "./components/reports/ReportsHub";
import ThemeToggle from "./components/common/ThemeToggle";
import AIChatAssistant from "./components/common/AIChatAssistant";

import { useAuth } from "./context/AuthContext";
import { UserRole, AIEvaluationReport } from "./types";
import { fetchReports } from "./supabaseClient";
import { detectBrowserExtensions, ExtensionDetectionResult } from "./utils/extensionDetector";
import { exitFullscreenSafe } from "./utils/fullscreen";

export default function App() {
  const {
    isAuthenticated,
    isLoading,
    userRole,
    userName,
    userEmail,
    loginSession,
    logout,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [reports, setReports] = useState<AIEvaluationReport[]>([]);
  const [extensionLock, setExtensionLock] = useState<ExtensionDetectionResult>(() => detectBrowserExtensions());
  const [sidebarExpanded, setSidebarExpanded] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [candidateTab, setCandidateTab] = useState<"interviews" | "diagnostics" | "waiting_room" | "live_room" | "profile" | "scorecards">("interviews");
  const [interviewerTab, setInterviewerTab] = useState<"pipeline" | "evaluator" | "comparison" | "reports">("pipeline");

  useEffect(() => {
    const check = () => setExtensionLock(detectBrowserExtensions());
    check();
    const timer = setInterval(check, 3000);
    return () => clearInterval(timer);
  }, []);

  const loadReports = () => {
    fetchReports()
      .then((data) => {
        setReports(data.sort((a: any, b: any) => a.finalRank - b.finalRank));
      })
      .catch((err) => {
        console.error("Error loading reports", err);
      });
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleLoginSuccess = (name: string, email: string, role: UserRole, userId?: string) => {
    loginSession(name, email, role, userId);
    const fromPath = (location.state as any)?.from?.pathname;
    navigate(fromPath && fromPath !== "/login" ? fromPath : `/${role}`, { replace: true });
  };

  const handleLogout = async () => {
    sessionStorage.removeItem("hireshield_active_session_id");
    await exitFullscreenSafe();
    await logout();
    navigate("/login", { replace: true });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center">
          <ShieldCheck className="h-5 w-5 text-indigo-400 animate-pulse" />
        </div>
        <span className="text-xs font-mono uppercase tracking-widest">Initializing HireShield AI...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPortal onLoginSuccess={handleLoginSuccess} />} />
        <Route path="*" element={<Navigate to="/login" state={{ from: location }} replace />} />
      </Routes>
    );
  }

  if (extensionLock.detected) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-rose-500/60 rounded-3xl p-7 shadow-2xl space-y-5 text-center">
          <div className="h-14 w-14 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center mx-auto">
            <ShieldAlert className="h-7 w-7 text-rose-400" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-heading font-extrabold text-rose-300">
              Browser Extension Detected
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              HireShield AI requires a clean browser environment. Disable all browser extensions (or use Incognito with extensions disabled) to continue.
            </p>
          </div>
          <ul className="text-left bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-[11px] font-mono text-rose-300 space-y-1">
            {extensionLock.findings.map((f, idx) => (
              <li key={idx}>• {f.name}: {f.reason}</li>
            ))}
          </ul>
          <div className="flex gap-2.5">
            <button
              onClick={() => setExtensionLock(detectBrowserExtensions())}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Re-scan Browser</span>
            </button>
            <button
              onClick={handleLogout}
              className="py-2.5 px-4 rounded-xl border border-rose-700 hover:bg-rose-950 text-rose-300 font-bold text-xs cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isReportsPage = location.pathname === "/reports";

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-[#FFFFFF] flex flex-col font-sans transition-colors duration-200">
      {/* Sticky YouTube-Style Top Navbar */}
      <header className="sticky top-0 z-40 h-14 bg-[#0F0F0F]/95 backdrop-blur-md border-b border-[#303030] px-3 sm:px-4 flex items-center justify-between gap-3">
        {/* Left: Hamburger Menu Toggle + Existing App Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarExpanded((prev) => !prev)}
            className="p-2 rounded-full hover:bg-[#272727] text-[#FFFFFF] transition-colors cursor-pointer"
            title={sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-label="Toggle navigation sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div
            onClick={() => navigate(`/${userRole}`)}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm sm:text-base font-heading font-extrabold tracking-tight text-[#FFFFFF]">
                  HireShield AI
                </h1>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-[#272727] text-[#AAAAAA] border border-[#303030]">
                  LIVE
                </span>
              </div>
              <p className="hidden sm:block text-[9px] text-[#AAAAAA] font-mono tracking-widest uppercase">
                Enterprise Technical Interview Suite
              </p>
            </div>
          </div>
        </div>

        {/* Center: Pill-Shaped Search Bar */}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="hidden md:flex flex-1 max-w-xl mx-4 items-center"
        >
          <div className="flex w-full items-center bg-[#121212] border border-[#303030] rounded-full overflow-hidden focus-within:border-[#3EA6FF]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search interviews, candidates, roles, or reports..."
              className="w-full bg-transparent px-4 py-1.5 text-xs text-[#FFFFFF] placeholder-[#AAAAAA] focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#272727] hover:bg-[#3F3F3F] border-l border-[#303030] text-[#FFFFFF] transition-colors cursor-pointer"
              title="Search"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </form>

        {/* Right: Notifications, Theme, Profile Avatar, Sign Out */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <span
            className="hidden lg:inline-flex items-center px-2.5 py-1 rounded-full bg-[#272727] border border-[#303030] text-[10px] font-bold uppercase tracking-wider text-[#FFFFFF]"
            title="Role is locked for this authenticated session"
          >
            {userRole}
          </span>

          {/* Notifications / Reports Hub Icon (Interviewer only) */}
          {userRole === "interviewer" && (
            <button
              onClick={() => navigate(isReportsPage ? `/${userRole}` : "/reports")}
              className={`p-2 rounded-full transition-colors cursor-pointer relative ${
                isReportsPage
                  ? "bg-[#FFFFFF] text-[#0F0F0F]"
                  : "hover:bg-[#272727] text-[#FFFFFF]"
              }`}
              title={isReportsPage ? "Back to Dashboard" : "Reports & Alerts"}
            >
              <Bell className="h-4 w-4" />
              {reports.length > 0 && !isReportsPage && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
              )}
            </button>
          )}

          <ThemeToggle />

          {/* User Profile Avatar */}
          <div className="flex items-center gap-2 bg-[#272727] hover:bg-[#303030] px-2.5 py-1 rounded-full border border-[#303030] transition-colors">
            <div className="h-6 w-6 rounded-full bg-indigo-600 text-white font-extrabold text-[10px] flex items-center justify-center shrink-0">
              {userName.split(" ").filter(Boolean).map((w) => w[0]).join("") || "U"}
            </div>
            <div className="hidden sm:block text-left">
              <span className="block font-sans text-xs text-[#FFFFFF] font-semibold max-w-[100px] truncate leading-tight">
                {userName}
              </span>
              <span className="block text-[9px] font-mono text-[#AAAAAA] uppercase leading-none">
                {userRole}
              </span>
            </div>
          </div>

          {/* Logout Button */}
          <button
            id="header-logout-btn"
            onClick={handleLogout}
            className="p-2 sm:px-3 sm:py-1.5 rounded-full bg-[#272727] hover:bg-rose-950/60 border border-[#303030] hover:border-rose-700 text-[#FFFFFF] hover:text-rose-300 font-semibold text-xs cursor-pointer transition-all flex items-center gap-1.5"
            title="Sign Out"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Shell: Collapsible Left Sidebar + Main Content */}
      <div className="flex flex-1 min-h-0">
        {/* YouTube-style Collapsible Left Sidebar */}
        <aside
          className={`hidden sm:flex flex-col shrink-0 bg-[#0F0F0F] border-r border-[#303030] py-3 transition-all duration-200 ${
            sidebarExpanded ? "w-56 px-3" : "w-20 px-2"
          }`}
        >
          <nav className="space-y-1 flex-1">
            <button
              type="button"
              onClick={() => navigate(`/${userRole}`)}
              className={`w-full flex ${
                sidebarExpanded
                  ? "flex-row items-center gap-4 px-3 py-2.5"
                  : "flex-col items-center justify-center gap-1 py-3 px-1"
              } rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                !isReportsPage
                  ? "bg-[#272727] text-[#FFFFFF] font-semibold"
                  : "text-[#AAAAAA] hover:bg-[#272727] hover:text-[#FFFFFF]"
              }`}
            >
              <LayoutDashboard className="h-5 w-5 shrink-0" />
              <span className={sidebarExpanded ? "text-xs truncate" : "text-[10px] truncate"}>
                Dashboard
              </span>
            </button>

            {/* Sub-options directly under Dashboard */}
            <div className={sidebarExpanded ? "pl-3 space-y-0.5 border-l border-[#303030] ml-4" : "space-y-0.5"}>
              {userRole === "candidate" ? (
                [
                  { id: "interviews" as const, label: "Upcoming Interviews", short: "Interviews", icon: Calendar },
                  { id: "diagnostics" as const, label: "Device & Speed Test", short: "Device Test", icon: ShieldCheck },
                  { id: "profile" as const, label: "Resume & Profile", short: "Profile", icon: User },
                  { id: "scorecards" as const, label: "My AI Scorecards", short: "Scorecards", icon: Award },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = !isReportsPage && candidateTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setCandidateTab(item.id);
                        navigate("/candidate");
                      }}
                      className={`w-full flex ${
                        sidebarExpanded
                          ? "flex-row items-center gap-3 px-3 py-2"
                          : "flex-col items-center justify-center gap-1 py-2 px-1"
                      } rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[#FFFFFF] text-[#0F0F0F] font-semibold"
                          : "text-[#AAAAAA] hover:bg-[#272727] hover:text-[#FFFFFF]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className={sidebarExpanded ? "text-xs truncate" : "text-[9px] truncate"}>
                        {sidebarExpanded ? item.label : item.short}
                      </span>
                    </button>
                  );
                })
              ) : (
                [
                  { id: "pipeline" as const, label: "Interview Pipeline", short: "Pipeline", icon: Calendar },
                  { id: "evaluator" as const, label: "Live Co-Pilot & Rubric", short: "Co-Pilot", icon: Video },
                  { id: "comparison" as const, label: "Candidate Comparison", short: "Compare", icon: BarChart3 },
                  { id: "reports" as const, label: "Hiring Verdicts", short: "Verdicts", icon: Award },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = !isReportsPage && interviewerTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setInterviewerTab(item.id);
                        navigate("/interviewer");
                      }}
                      className={`w-full flex ${
                        sidebarExpanded
                          ? "flex-row items-center gap-3 px-3 py-2"
                          : "flex-col items-center justify-center gap-1 py-2 px-1"
                      } rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[#FFFFFF] text-[#0F0F0F] font-semibold"
                          : "text-[#AAAAAA] hover:bg-[#272727] hover:text-[#FFFFFF]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className={sidebarExpanded ? "text-xs truncate" : "text-[9px] truncate"}>
                        {sidebarExpanded ? item.label : item.short}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {userRole === "interviewer" && (
              <button
                type="button"
                onClick={() => navigate("/reports")}
                className={`w-full flex ${
                  sidebarExpanded
                    ? "flex-row items-center gap-4 px-3 py-2.5"
                    : "flex-col items-center justify-center gap-1 py-3 px-1"
                } rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isReportsPage
                    ? "bg-[#272727] text-[#FFFFFF] font-semibold"
                    : "text-[#AAAAAA] hover:bg-[#272727] hover:text-[#FFFFFF]"
                }`}
              >
                <FileText className="h-5 w-5 shrink-0" />
                <span className={sidebarExpanded ? "text-xs truncate" : "text-[10px] truncate"}>
                  Reports Hub
                </span>
              </button>
            )}
          </nav>

          <div className="pt-3 border-t border-[#303030] space-y-1">
            <div
              className={`flex ${
                sidebarExpanded
                  ? "flex-row items-center gap-3 px-3 py-2"
                  : "flex-col items-center justify-center gap-1 py-2 px-1"
              } rounded-xl text-[#AAAAAA]`}
              title="Authenticated session role lock"
            >
              <Lock className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className={sidebarExpanded ? "text-[11px] font-mono uppercase truncate" : "text-[9px] font-mono uppercase truncate"}>
                {userRole}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className={`w-full flex ${
                sidebarExpanded
                  ? "flex-row items-center gap-4 px-3 py-2.5"
                  : "flex-col items-center justify-center gap-1 py-3 px-1"
              } rounded-xl text-xs font-medium text-[#AAAAAA] hover:bg-[#272727] hover:text-rose-400 transition-colors cursor-pointer`}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <span className={sidebarExpanded ? "text-xs truncate" : "text-[10px] truncate"}>
                Sign Out
              </span>
            </button>
          </div>
        </aside>

        {/* Protected Routes */}
        <main className="flex-1 min-w-0 bg-[#0F0F0F] px-4 sm:px-6 py-5 relative z-10">
          <div className="max-w-7xl mx-auto">
            <Routes>
              <Route
                path="/login"
                element={<Navigate to={`/${userRole}`} replace />}
              />
              <Route
                path="/candidate"
                element={
                  <ProtectedRoute allowedRoles={["candidate"]}>
                    <CandidatePortal
                      candidateName={userName}
                      candidateEmail={userEmail}
                      reports={reports}
                      onRefreshReports={loadReports}
                      searchQuery={searchQuery}
                      activeTab={candidateTab}
                      onTabChange={setCandidateTab}
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/interviewer"
                element={
                  <ProtectedRoute allowedRoles={["interviewer"]}>
                    <InterviewerPortal
                      interviewerName={userName}
                      interviewerEmail={userEmail}
                      reports={reports}
                      onStartLiveInterview={() => navigate("/reports")}
                      searchQuery={searchQuery}
                      activeTab={interviewerTab}
                      onTabChange={setInterviewerTab}
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute allowedRoles={["interviewer"]}>
                    <ReportsHub reports={reports} onRefreshReports={loadReports} />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to={`/${userRole}`} replace />} />
            </Routes>
          </div>
        </main>
      </div>

      {/* Floating Groq-Powered AI Chat Assistant */}
      <AIChatAssistant userRole={userRole} userName={userName} />
    </div>
  );
}
