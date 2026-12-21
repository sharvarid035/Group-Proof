"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, Plus, Sparkles, X } from "lucide-react";
import { DEFAULT_DOMAINS, type Project } from "@/types/domain";

interface CreateProjectWizardProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateProjectWizard({
  open,
  onClose,
  onCreated,
}: CreateProjectWizardProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [teamSize, setTeamSize] = useState(4);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([
    "Coding",
    "Research",
    "Documentation",
    "Testing",
  ]);
  const [creatorDomains, setCreatorDomains] = useState<string[]>([
    "Coding",
    "Testing",
  ]);
  const [customDomain, setCustomDomain] = useState("");
  const [allDomains, setAllDomains] = useState<string[]>([...DEFAULT_DOMAINS]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdProject, setCreatedProject] = useState<Project | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleResetAndClose = () => {
    setCreatedProject(null);
    setName("");
    setDescription("");
    setError(null);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCreatedProject(null);
        setName("");
        setDescription("");
        setError(null);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toggleProjectDomain = (domain: string) => {
    setSelectedDomains((prev) => {
      const next = prev.includes(domain)
        ? prev.filter((d) => d !== domain)
        : [...prev, domain];
      setCreatorDomains((cd) => cd.filter((d) => next.includes(d)));
      return next;
    });
  };

  const toggleCreatorDomain = (domain: string) => {
    setCreatorDomains((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  };

  const handleAddCustomDomain = () => {
    const clean = customDomain.trim().slice(0, 40);
    if (!clean) return;
    if (!allDomains.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setAllDomains((prev) => [...prev, clean]);
    }
    if (!selectedDomains.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setSelectedDomains((prev) => [...prev, clean]);
    }
    setCustomDomain("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          teamSize,
          domains: selectedDomains,
          creatorDomains:
            creatorDomains.length > 0 ? creatorDomains : selectedDomains.slice(0, 2),
        }),
      });
      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        setError(data.error ?? "Unable to create project.");
        return;
      }
      setCreatedProject(data.project);
      onCreated();
    } catch {
      setError("Network error while creating project.");
    } finally {
      setLoading(false);
    }
  };

  const copyText = (value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedCode(value);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl my-8 overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 text-white flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-teal-100">
              {createdProject ? "Project Ready" : "Create New Project"}
            </p>
            <h2 id="create-project-title" className="text-base font-bold">
              {createdProject
                ? createdProject.name
                : "Configure Domains & Secure Invite Codes"}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close create project dialog"
            className="p-1.5 rounded-lg bg-white/15 border border-white/25 text-white hover:bg-white/25 active:scale-[0.98] transition-all duration-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdProject ? (
          <div className="p-6 space-y-5">
            <div className="p-3.5 rounded-md border border-[#0f766e]/40 bg-[#0f766e]/5 text-xs flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Role-separated invitation codes created (30-day default expiry).
                </p>
                <p className="text-[#4b5f5a] dark:text-[#98aca7] mt-0.5">
                  You are assigned as Team Leader and can rotate or revoke codes
                  anytime from Team & Settings.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f]">
                <p className="text-[11px] font-mono uppercase text-[#4b5f5a] dark:text-[#98aca7]">
                  Student Invite Code
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-base font-mono font-bold tracking-wider truncate">
                    {createdProject.studentInviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(createdProject.studentInviteCode)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] cursor-pointer shrink-0"
                  >
                    {copiedCode === createdProject.studentInviteCode ? (
                      <Check className="w-3.5 h-3.5 text-teal-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Copy</span>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-md border border-[#0f766e]/40 bg-[#0f766e]/5">
                <p className="text-[11px] font-mono uppercase text-[#0f766e] dark:text-teal-400">
                  Teacher Share Code
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-base font-mono font-bold tracking-wider truncate">
                    {createdProject.teacherShareCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(createdProject.teacherShareCode)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] cursor-pointer shrink-0"
                  >
                    {copiedCode === createdProject.teacherShareCode ? (
                      <Check className="w-3.5 h-3.5 text-teal-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2 text-xs font-medium rounded-md border border-[#d5dcd8] dark:border-[#253330] cursor-pointer"
              >
                Back to Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = createdProject.id;
                  handleResetAndClose();
                  router.push(`/projects/${id}`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#0f766e] text-white hover:bg-[#0b5d56] cursor-pointer"
              >
                <span>Open Project Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-3">
                <label htmlFor="wizard-name" className="block text-xs font-medium mb-1">
                  Project Name
                </label>
                <input
                  id="wizard-name"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Autonomous Attendance & Lab Queue System"
                  className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>
              <div>
                <label htmlFor="wizard-size" className="block text-xs font-medium mb-1">
                  Team Size
                </label>
                <input
                  id="wizard-size"
                  type="number"
                  min={1}
                  max={20}
                  value={teamSize}
                  onChange={(e) => setTeamSize(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="wizard-desc" className="block text-xs font-medium mb-1">
                Project Description
              </label>
              <textarea
                id="wizard-desc"
                required
                rows={2}
                minLength={10}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe the project goal, deliverables, and evaluation context..."
                className="w-full px-3 py-2 text-sm rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">
                  Active Work Domains ({selectedDomains.length} selected)
                </span>
                <span className="text-[11px] text-[#4b5f5a] dark:text-[#98aca7]">
                  Multiple domains per member allowed
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {allDomains.map((domain) => {
                  const checked = selectedDomains.includes(domain);
                  return (
                    <label
                      key={domain}
                      className={`flex items-center gap-2 px-2.5 py-2 text-xs rounded-md border cursor-pointer select-none transition-colors ${
                        checked
                          ? "border-[#0f766e] bg-[#0f766e]/10 text-[#0f766e] dark:text-teal-300 font-medium"
                          : "border-[#d5dcd8] dark:border-[#253330] hover:border-[#0f766e]/60"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProjectDomain(domain)}
                        className="accent-[#0f766e]"
                      />
                      <span className="truncate">{domain}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-1">
                <label className="sr-only" htmlFor="wizard-custom-domain">
                  Add custom domain
                </label>
                <input
                  id="wizard-custom-domain"
                  type="text"
                  maxLength={40}
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomDomain();
                    }
                  }}
                  placeholder="+ Add Custom Domain (e.g., PCB Design, UI/UX)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-[#f6f7f5] dark:bg-[#0b100f] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomDomain}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-[#d5dcd8] dark:border-[#253330] hover:bg-[#eff2f0] dark:hover:bg-[#192422] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {selectedDomains.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#d5dcd8] dark:border-[#253330]">
                <span className="block text-xs font-medium">
                  Your Initial Assigned Domains
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDomains.map((domain) => {
                    const active = creatorDomains.includes(domain);
                    return (
                      <button
                        key={domain}
                        type="button"
                        onClick={() => toggleCreatorDomain(domain)}
                        className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                          active
                            ? "bg-[#0f766e] text-white border-[#0f766e]"
                            : "border-[#d5dcd8] dark:border-[#253330] text-[#4b5f5a] dark:text-[#98aca7]"
                        }`}
                      >
                        {domain}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-2.5 text-xs rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2 text-xs font-medium rounded-md border border-[#d5dcd8] dark:border-[#253330] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 text-white hover:from-teal-600 hover:to-teal-500 shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
              >
                {loading ? "Creating..." : "Create Project & Codes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
