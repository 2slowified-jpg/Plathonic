import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  ExternalLink,
  History,
  MessageSquarePlus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import type { ChatMessage, ChatThread, PlayerContext, PlayerGoal } from "../types";
import { RODS_DATA } from "../data/fischData";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { Tooltip } from "./Tooltip";

interface ChatWorkspaceProps {
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (id: string) => void;
  onNewThread: () => void;
  onDeleteThread: (id: string) => void;
  onSendMessage: (content: string) => Promise<void>;
  onRetryLast: () => Promise<void>;
  isLoading: boolean;
  playerContext: PlayerContext;
  onChangePlayerContext: (ctx: PlayerContext) => void;
  onBackToOverview: () => void;
}

const FOLLOW_UP_PROMPTS = [
  "Explain using landmarks instead of coordinates",
  "What easily missed requirement could block me?",
  "Compare Primary + Secondary enchant options",
];

const EMPTY_STARTERS = [
  {
    topic: "Mastery & Trial",
    title: "Terminus Challenge guide",
    prompt:
      "How do I unlock and enter the Terminus Challenge for Halibut Harpoon mastery, and what are the exact restrictions?",
  },
  {
    topic: "Shells & Buffs",
    title: "Calyra's Shell blessings",
    prompt:
      "How does Calyra's Shell blessing altar work in Mermaid Cove, including all shell drop chances and exact buffs?",
  },
  {
    topic: "Progression",
    title: "Best rod for my level",
    prompt:
      "Based on my current level, currency, and rod profile, what is the smartest next rod upgrade to target?",
  },
  {
    topic: "Quick Help",
    title: "I'm stuck on a quest",
    prompt:
      "I'm stuck on a Roblox Fisch quest and need landmark-based directions and common blockers to check.",
  },
  {
    topic: "Equipment",
    title: "Gloves & Companions",
    prompt:
      "Compare the Mariana's Veil gauntlets (Abyssal, Veiled, Calm, Challenger's, Volcanic) and explain which companions help most.",
  },
  {
    topic: "Loadout",
    title: "Empyrean + Overclocked",
    prompt:
      "Explain how Primary, Secondary, and Sovereign enchantments coexist, including Empyrean + Overclocked.",
  },
];

const GOAL_OPTIONS: Array<PlayerGoal | ""> = [
  "",
  "Money",
  "Leveling",
  "Rare Hunting",
  "Boss Fights",
  "Bestiary",
  "All-Round",
];

function formatRelativeTime(timestamp: number): string {
  const diffMin = Math.floor((Date.now() - timestamp) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

function formatMs(ms?: number): string {
  if (!ms || ms <= 0) return "";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function getVerificationLabel(msg: ChatMessage): {
  label: string;
  tooltip: string;
  tone: "seafoam" | "pearl" | "amber" | "coral" | "muted";
} {
  if (msg.error) {
    return {
      label: "Request issue",
      tooltip: "The request could not be completed. Use Retry Question to try again.",
      tone: "coral",
    };
  }
  if (msg.streaming && !msg.content) {
    return {
      label: "Cross-checking Fisch records",
      tooltip: "Checking verified local data and live Fisch Wiki sources.",
      tone: "seafoam",
    };
  }
  if (msg.cacheHit) {
    return {
      label: "Instant verified cache",
      tooltip: "Served directly from a recently verified identical answer.",
      tone: "seafoam",
    };
  }
  if (msg.verificationClass === "disputed") {
    return {
      label: "Sources note a conflict",
      tooltip:
        "Multiple guides or a user correction differ slightly; details are flagged transparently below.",
      tone: "pearl",
    };
  }
  if (msg.verificationClass === "unverified") {
    return {
      label: "Unverified lookup",
      tooltip:
        "No matching record was verified in this pass. Missing data is not treated as proof of non-existence.",
      tone: "amber",
    };
  }
  if (msg.verificationClass === "non_existent_confirmed") {
    return {
      label: "Confirmed absent",
      tooltip: "Positive evidence confirms this specific named item does not exist in Fisch.",
      tone: "amber",
    };
  }
  if (msg.verificationClass === "temporary_error") {
    return {
      label: "Live check temporarily unavailable",
      tooltip: "External lookup timed out or failed; retry to re-verify.",
      tone: "amber",
    };
  }
  if (msg.verificationClass === "off_topic") {
    return {
      label: "Fisch-only guide",
      tooltip: "PLATHONIC specializes exclusively in Roblox Fisch.",
      tone: "pearl",
    };
  }
  if (msg.grounded) {
    const count = msg.sources?.length ?? 0;
    return {
      label: `Verified · ${count} source${count === 1 ? "" : "s"}`,
      tooltip: "Grounded in claim-relevant structured records and/or live Fisch Wiki sources.",
      tone: "seafoam",
    };
  }
  return {
    label: "Complete",
    tooltip: "Response finished.",
    tone: "muted",
  };
}

export function ChatWorkspace({
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onSendMessage,
  onRetryLast,
  isLoading,
  playerContext,
  onChangePlayerContext,
  onBackToOverview,
}: ChatWorkspaceProps) {
  const [input, setInput] = useState("");
  const [showSidebar, setShowSidebar] = useState(false);
  const [showContextBar, setShowContextBar] = useState(
    Boolean(playerContext.location || playerContext.rod || playerContext.level)
  );
  const [profileMode, setProfileMode] = useState<"quick" | "full">("quick");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [collapsedSources, setCollapsedSources] = useState<Record<string, boolean>>({});
  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ?? threads[0];
  const messages: ChatMessage[] = activeThread?.messages ?? [];
  const lastMsgContent = messages[messages.length - 1]?.content ?? "";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isLoading, lastMsgContent.length]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    await onSendMessage(trimmed);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const toggleOwnedRod = (rodName: string) => {
    const current = playerContext.ownedRods ?? [];
    const exists = current.includes(rodName);
    const next = exists
      ? current.filter((r) => r !== rodName)
      : [...current, rodName];
    onChangePlayerContext({ ...playerContext, ownedRods: next });
  };

  const hasContext = Boolean(
    playerContext.location?.trim() ||
      playerContext.rod?.trim() ||
      playerContext.level?.trim() ||
      playerContext.currency?.trim() ||
      playerContext.goal ||
      (playerContext.ownedRods?.length ?? 0) > 0
  );

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
      <div className="flex flex-col lg:flex-row gap-5 items-stretch min-h-[calc(100vh-140px)]">
        {/* Mobile Sidebar Toggle Row */}
        <div className="flex lg:hidden items-center justify-between gap-3 pb-3 border-b border-[#94A3B8]/12">
          <button
            type="button"
            onClick={() => setShowSidebar((v) => !v)}
            className="btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-sm rounded-lg whitespace-nowrap shrink-0"
          >
            <History className="w-4 h-4 text-[#4FD1C5]" />
            <span>History ({threads.length})</span>
          </button>
          <button
            type="button"
            onClick={onNewThread}
            className="btn-primary inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Thread History Sidebar */}
        <aside
          className={`${
            showSidebar ? "flex" : "hidden"
          } lg:flex flex-col w-full lg:w-[272px] shrink-0 surface-panel rounded-2xl p-4 lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-112px)]`}
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-sm font-semibold text-[#F0F4F8] tracking-tight">
              Conversations
            </h2>
            <button
              type="button"
              onClick={() => setShowSidebar(false)}
              className="lg:hidden p-1.5 text-[#78889F] hover:text-[#F0F4F8]"
              aria-label="Close history"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onNewThread();
              setShowSidebar(false);
            }}
            className="btn-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 mb-4 text-sm font-semibold rounded-xl whitespace-nowrap"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>New Question</span>
          </button>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {threads.length === 0 ? (
              <p className="text-xs text-[#78889F] py-6 text-center leading-relaxed">
                Questions save locally in your browser with no account required.
              </p>
            ) : (
              threads.map((thread) => {
                const isActive = thread.id === activeThread?.id;
                return (
                  <div
                    key={thread.id}
                    className={`group flex items-start justify-between gap-2 px-3 py-2.5 rounded-xl transition-all duration-150 ${
                      isActive
                        ? "bg-[#0F202D] text-[#F4F8FA] border border-[#4FD1C5]/25"
                        : "text-[#A7BDC7] hover:bg-[#0B1722] border border-transparent"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectThread(thread.id);
                        setShowSidebar(false);
                      }}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="text-[13.5px] font-medium truncate">
                        {thread.title}
                      </div>
                      <div className="text-[11.5px] text-[#738E9B] mt-0.5 tabular-nums">
                        {thread.messages.length} msgs ·{" "}
                        {formatRelativeTime(thread.updatedAt)}
                      </div>
                    </button>
                    {threads.length > 1 && (
                      <Tooltip label="Delete thread" side="top" align="right">
                        <button
                          type="button"
                          onClick={() => onDeleteThread(thread.id)}
                          className="p-1 text-[#6C8490] hover:text-[#F87171] opacity-60 group-hover:opacity-100 transition-all shrink-0"
                          aria-label={`Delete conversation ${thread.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </Tooltip>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#94A3B8]/10 text-[12px] text-[#78889F] space-y-2.5">
            <p className="leading-relaxed">
              Saved locally in this browser. No login or API key setup needed.
            </p>
            <button
              type="button"
              onClick={onBackToOverview}
              className="inline-flex items-center gap-1.5 text-[#A78BFA] hover:text-[#C4B5FD] transition-colors font-medium"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Return to Overview</span>
            </button>
          </div>
        </aside>

        {/* Main Chat Surface */}
        <section className="flex-1 flex flex-col min-w-0 surface-panel rounded-2xl overflow-hidden">
          {/* Chat Header Bar */}
          <div className="px-5 sm:px-6 py-4 border-b border-[#94A3B8]/10 flex flex-wrap items-center justify-between gap-3 bg-[#060E16]/90">
            <div className="min-w-0">
              <h1 className="font-display text-[17px] font-semibold text-[#F0F4F8] truncate">
                {activeThread?.title || "Fisch AI Guide"}
              </h1>
              <p className="text-xs text-[#78889F] mt-0.5">
                Adaptive retrieval · Verified rods, multi-system enchants, masteries &amp; live wiki checks
              </p>
            </div>
            <Tooltip
              label="Share your level, rod, currency, and goal for tailored recommendations"
              side="bottom"
              align="right"
            >
              <button
                type="button"
                onClick={() => setShowContextBar((v) => !v)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-all duration-150 whitespace-nowrap shrink-0 ${
                  showContextBar || hasContext
                    ? "bg-[#112430] border-[#A78BFA]/40 text-[#C4B5FD]"
                    : "bg-[#0B1722] border-[#94A3B8]/16 text-[#CBDCE3] hover:border-[#4FD1C5]/40 hover:text-[#F0F4F8]"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{hasContext ? "Profile Active" : "Progression Profile"}</span>
              </button>
            </Tooltip>
          </div>

          {/* Collapsible Progression Profile Panel */}
          {showContextBar && (
            <div className="px-5 sm:px-6 py-4 bg-[#081520]/96 border-b border-[#94A3B8]/12 space-y-4 animate-msg-enter">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-[#0B1220] rounded-lg border border-[#94A3B8]/12">
                  <button
                    type="button"
                    onClick={() => setProfileMode("quick")}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      profileMode === "quick"
                        ? "bg-[#122636] text-[#F0F4F8]"
                        : "text-[#86A0AC] hover:text-[#F0F4F8]"
                    }`}
                  >
                    Quick Setup
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileMode("full")}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      profileMode === "full"
                        ? "bg-[#122636] text-[#F0F4F8]"
                        : "text-[#86A0AC] hover:text-[#F0F4F8]"
                    }`}
                  >
                    Full Progression
                  </button>
                </div>

                {hasContext && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangePlayerContext({
                        location: "",
                        rod: "",
                        level: "",
                        currency: "",
                        ownedRods: [],
                        currentEnchant: "",
                        equipment: "",
                        bait: "",
                        unlockedLocations: "",
                        completedQuests: "",
                        importantItems: "",
                        goal: "",
                      })
                    }
                    className="text-xs text-[#86A0AC] hover:text-[#F87171] transition-colors"
                  >
                    Clear Profile
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                    Current Location / Landmark
                  </label>
                  <input
                    type="text"
                    value={playerContext.location}
                    onChange={(e) =>
                      onChangePlayerContext({ ...playerContext, location: e.target.value })
                    }
                    placeholder="e.g., Monty's Lab, Moosewood"
                    className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                    Equipped Rod
                  </label>
                  <input
                    type="text"
                    value={playerContext.rod}
                    onChange={(e) =>
                      onChangePlayerContext({ ...playerContext, rod: e.target.value })
                    }
                    placeholder="e.g., Halibut Harpoon"
                    className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                    Level
                  </label>
                  <input
                    type="text"
                    value={playerContext.level}
                    onChange={(e) =>
                      onChangePlayerContext({ ...playerContext, level: e.target.value })
                    }
                    placeholder="e.g., 1000"
                    className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none font-mono tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                    Currency (C$)
                  </label>
                  <input
                    type="text"
                    value={playerContext.currency ?? ""}
                    onChange={(e) =>
                      onChangePlayerContext({ ...playerContext, currency: e.target.value })
                    }
                    placeholder="e.g., 5000000"
                    className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none font-mono tabular-nums transition-colors"
                  />
                </div>
              </div>

              {profileMode === "full" && (
                <div className="space-y-3 pt-3 border-t border-[#94A3B8]/10">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                        Current Goal
                      </label>
                      <select
                        value={playerContext.goal ?? ""}
                        onChange={(e) =>
                          onChangePlayerContext({
                            ...playerContext,
                            goal: e.target.value as PlayerGoal | "",
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] focus:border-[#4FD1C5] focus:outline-none"
                      >
                        <option value="">Any / General</option>
                        {GOAL_OPTIONS.filter(Boolean).map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                        Current Enchantment
                      </label>
                      <input
                        type="text"
                        value={playerContext.currentEnchant ?? ""}
                        onChange={(e) =>
                          onChangePlayerContext({
                            ...playerContext,
                            currentEnchant: e.target.value,
                          })
                        }
                        placeholder="e.g., Empyrean + Overclocked"
                        className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                        Available Bait
                      </label>
                      <input
                        type="text"
                        value={playerContext.bait ?? ""}
                        onChange={(e) =>
                          onChangePlayerContext({ ...playerContext, bait: e.target.value })
                        }
                        placeholder="e.g., Truffle Worm, Obsidian Bone"
                        className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                        Equipment / Items
                      </label>
                      <input
                        type="text"
                        value={playerContext.equipment ?? ""}
                        onChange={(e) =>
                          onChangePlayerContext({
                            ...playerContext,
                            equipment: e.target.value,
                          })
                        }
                        placeholder="e.g., Terminus, Angler's Lantern"
                        className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                        Unlocked Locations
                      </label>
                      <input
                        type="text"
                        value={playerContext.unlockedLocations ?? ""}
                        onChange={(e) =>
                          onChangePlayerContext({
                            ...playerContext,
                            unlockedLocations: e.target.value,
                          })
                        }
                        placeholder="e.g., Ancient Archives, The Deep"
                        className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] text-[#94A3B8] mb-1">
                        Completed Quests / Key Items
                      </label>
                      <input
                        type="text"
                        value={playerContext.completedQuests ?? ""}
                        onChange={(e) =>
                          onChangePlayerContext({
                            ...playerContext,
                            completedQuests: e.target.value,
                          })
                        }
                        placeholder="e.g., 3 Terminus Fragments"
                        className="w-full px-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="text-[11.5px] text-[#94A3B8] mb-1.5">
                      Rods You Own (click to toggle)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {RODS_DATA.map((r) => {
                        const owned = (playerContext.ownedRods ?? []).includes(r.name);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => toggleOwnedRod(r.name)}
                            className={`px-2.5 py-1 text-[11.5px] rounded-md border transition-colors whitespace-nowrap ${
                              owned
                                ? "bg-[#112A36] border-[#4FD1C5]/50 text-[#92F2E5]"
                                : "bg-[#0B1220] border-[#94A3B8]/12 text-[#86A0AC] hover:text-[#F0F4F8]"
                            }`}
                          >
                            {owned ? `✓ ${r.name}` : r.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-7 space-y-8">
            {messages.length === 0 ? (
              <div className="max-w-2xl mx-auto py-10 text-center">
                <p className="text-xs text-[#A78BFA] mb-2 tracking-wide">
                  Live verified research
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F0F4F8] tracking-tight mb-3 text-balance">
                  Ask anything about Roblox Fisch
                </h2>
                <p className="text-sm text-[#94A3B8] leading-relaxed mb-8">
                  Check mastery restrictions, compare Primary + Secondary enchantments,
                  troubleshoot stuck quests, or verify rare items and skins with cited
                  evidence.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {EMPTY_STARTERS.map((q) => (
                    <button
                      key={q.title}
                      type="button"
                      onClick={() => onSendMessage(q.prompt)}
                      className="surface-interactive p-4 rounded-xl text-left group"
                    >
                      <div
                        className={`text-[11.5px] mb-1 ${
                          q.topic === "Mastery & Trial" ? "text-[#A78BFA]" : "text-[#78889F]"
                        }`}
                      >
                        {q.topic}
                      </div>
                      <div className="font-display text-[15px] font-semibold text-[#F0F4F8] mb-1">
                        {q.title}
                      </div>
                      <div className="text-xs text-[#94A3B8] line-clamp-2 leading-relaxed">
                        {q.prompt}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                const isLast = idx === messages.length - 1;
                const statusInfo = getVerificationLabel(msg);
                const sourcesCollapsed = Boolean(collapsedSources[msg.id]);

                const toneClass =
                  statusInfo.tone === "pearl"
                    ? "text-[#A78BFA]"
                    : statusInfo.tone === "amber"
                    ? "text-[#F6C177]"
                    : statusInfo.tone === "coral"
                    ? "text-[#F87171]"
                    : statusInfo.tone === "seafoam"
                    ? "text-[#4FD1C5]"
                    : "text-[#94A3B8]";

                return (
                  <div
                    key={msg.id}
                    className={`flex animate-msg-enter ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    {isUser ? (
                      <div className="max-w-[85%] sm:max-w-[70%] px-4.5 py-3 rounded-2xl rounded-tr-sm bg-[#102433] border border-[#4FD1C5]/25 text-[#F4F8FA] text-[15px] leading-relaxed whitespace-pre-wrap shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
                        {msg.content}
                      </div>
                    ) : (
                      <article className="w-full max-w-[860px] space-y-3.5">
                        {/* Clean unboxed verification & timing metadata bar */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#94A3B8]/10">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#78889F] tabular-nums">
                            <span className="font-display font-semibold text-[#F0F4F8] tracking-wide">
                              PLATHONIC
                            </span>
                            <span aria-hidden="true">·</span>
                            <Tooltip label={statusInfo.tooltip} side="top" align="left">
                              <span className={`font-medium cursor-help ${toneClass}`}>
                                {statusInfo.label}
                              </span>
                            </Tooltip>
                            {msg.totalMs ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{formatMs(msg.totalMs)}</span>
                              </>
                            ) : null}
                            {msg.queryMode && msg.queryMode !== "fast" ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="capitalize">{msg.queryMode} pass</span>
                              </>
                            ) : null}
                          </div>

                          {!msg.error && msg.content && (
                            <Tooltip label={copiedId === msg.id ? "Copied" : "Copy answer"} side="top" align="right">
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, msg.content)}
                                className="inline-flex items-center gap-1.5 text-xs text-[#86A0AC] hover:text-[#F0F4F8] transition-colors whitespace-nowrap"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-[#4FD1C5]" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </Tooltip>
                          )}
                        </div>

                        {msg.error ? (
                          <div className="p-4 rounded-xl bg-[#221216] border border-[#F87171]/30 text-[#F8B4B7] text-sm space-y-3">
                            <p className="leading-relaxed">{msg.content}</p>
                            {isLast && (
                              <button
                                type="button"
                                onClick={onRetryLast}
                                disabled={isLoading}
                                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#F0F4F8] bg-[#361C22] hover:bg-[#49252E] rounded-lg border border-[#F87171]/35 transition-colors"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Retry Question</span>
                              </button>
                            )}
                          </div>
                        ) : msg.content ? (
                          <div className="text-[#F0F4F8]">
                            <MarkdownRenderer content={msg.content} />
                            {msg.streaming && (
                              <span
                                className="inline-block w-1.5 h-4 ml-1 bg-[#4FD1C5] rounded-[1px] align-middle animate-caret"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2.5 py-2 max-w-[64ch]" aria-label="Loading answer">
                            <div className="skeleton-line h-3.5 w-3/4" />
                            <div className="skeleton-line h-3.5 w-full" />
                            <div className="skeleton-line h-3.5 w-5/6" />
                          </div>
                        )}

                        {/* Claim-Relevant Sources Drawer */}
                        {!msg.error && msg.sources && msg.sources.length > 0 && (
                          <div className="pt-3 border-t border-[#94A3B8]/10">
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedSources((prev) => ({
                                  ...prev,
                                  [msg.id]: !prev[msg.id],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A78BFA] transition-colors mb-2.5"
                            >
                              <span>
                                Sources &amp; References ({msg.sources.length})
                              </span>
                              {sourcesCollapsed ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronUp className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {!sourcesCollapsed && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {msg.sources.map((src) => (
                                  <a
                                    key={src.url}
                                    href={src.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-start justify-between gap-2.5 p-3 rounded-xl bg-[#060E16] border border-[#94A3B8]/10 hover:border-[#4FD1C5]/38 hover:bg-[#0C1A26] transition-all duration-150 group"
                                  >
                                    <div className="min-w-0">
                                      <div className="text-[13px] font-medium text-[#E4EFF3] group-hover:text-[#81E6D9] truncate transition-colors">
                                        {src.title}
                                      </div>
                                      <div className="text-[11.5px] text-[#738E9B] mt-0.5 truncate">
                                        {src.domain}
                                        <span aria-hidden="true"> · </span>
                                        <span>{src.authority}</span>
                                      </div>
                                    </div>
                                    <ExternalLink className="w-3.5 h-3.5 text-[#668290] group-hover:text-[#A78BFA] shrink-0 mt-0.5 transition-colors" />
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Follow-up suggestions */}
                        {!msg.error && !msg.streaming && isLast && !isLoading && (
                          <div className="flex flex-wrap gap-2 pt-2">
                            {FOLLOW_UP_PROMPTS.map((followUp) => (
                              <button
                                key={followUp}
                                type="button"
                                onClick={() => onSendMessage(followUp)}
                                className="btn-secondary px-3 py-1.5 text-xs rounded-lg whitespace-nowrap"
                              >
                                {followUp}
                              </button>
                            ))}
                          </div>
                        )}
                      </article>
                    )}
                  </div>
                );
              })
            )}

            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <div className="max-w-[64ch] space-y-2.5 py-2 animate-msg-enter">
                <div className="text-xs text-[#4FD1C5]">
                  Verifying Fisch records and wiki sources…
                </div>
                <div className="skeleton-line h-3.5 w-3/4" />
                <div className="skeleton-line h-3.5 w-11/12" />
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Elevated Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-4 sm:p-5 border-t border-[#94A3B8]/10 bg-[#0B1220]/92"
          >
            <div className="flex items-end gap-2.5 bg-[#0A1621] border border-[#94A3B8]/18 focus-within:border-[#4FD1C5]/65 focus-within:shadow-[0_0_0_3px_rgba(45,212,191,0.08)] rounded-xl p-2.5 transition-all duration-150">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                rows={1}
                placeholder="Ask anything about Roblox Fisch... (mastery trials, enchant pairings, rod builds, stuck quests)"
                className="flex-1 bg-transparent text-[15px] text-[#F0F4F8] placeholder-[#65808D] resize-none focus:outline-none px-2 py-1.5 max-h-[180px] leading-relaxed"
                aria-label="Ask anything about Roblox Fisch"
              />
              <Tooltip label="Send question (Enter)" side="top" align="right">
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="btn-primary inline-flex items-center justify-center w-10 h-10 rounded-lg disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                  aria-label="Send question"
                >
                  <ArrowUp className="w-5 h-5" />
                </button>
              </Tooltip>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#6E8894] px-1">
              <span>Enter to send · Shift+Enter for newline</span>
              <span>Saved locally · Claim-relevant sources</span>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
