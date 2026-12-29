import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Menu, X } from "lucide-react";
import type { AppView, ChatMessage, ChatThread, PlayerContext } from "./types";
import { SUGGESTED_QUESTIONS, VISUAL_ASSETS } from "./data/fischData";
import { ChatWorkspace } from "./components/ChatWorkspace";
import {
  BestiaryDatabaseView,
  LocationsAndQuestsView,
  RodsDatabaseView,
  ToolsView,
} from "./components/DatabaseViews";
import { Tooltip } from "./components/Tooltip";

const STORAGE_THREADS_KEY = "abyssal_atlas_threads_v1";
const STORAGE_CONTEXT_KEY = "abyssal_atlas_context_v1";

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeEmptyThread(): ChatThread {
  return {
    id: createId(),
    title: "New Fisch Question",
    messages: [],
    updatedAt: Date.now(),
  };
}

function loadInitialThreads(): ChatThread[] {
  try {
    const raw = localStorage.getItem(STORAGE_THREADS_KEY);
    if (!raw) return [makeEmptyThread()];
    const parsed = JSON.parse(raw) as ChatThread[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Ignore storage errors
  }
  return [makeEmptyThread()];
}

function loadInitialContext(): PlayerContext {
  try {
    const raw = localStorage.getItem(STORAGE_CONTEXT_KEY);
    if (!raw) return { location: "", rod: "", level: "" };
    const parsed = JSON.parse(raw) as Partial<PlayerContext>;
    return {
      location: typeof parsed.location === "string" ? parsed.location : "",
      rod: typeof parsed.rod === "string" ? parsed.rod : "",
      level: typeof parsed.level === "string" ? parsed.level : "",
      currency: typeof parsed.currency === "string" ? parsed.currency : "",
      ownedRods: Array.isArray(parsed.ownedRods) ? parsed.ownedRods : [],
      currentEnchant: typeof parsed.currentEnchant === "string" ? parsed.currentEnchant : "",
      equipment: typeof parsed.equipment === "string" ? parsed.equipment : "",
      bait: typeof parsed.bait === "string" ? parsed.bait : "",
      unlockedLocations:
        typeof parsed.unlockedLocations === "string" ? parsed.unlockedLocations : "",
      completedQuests:
        typeof parsed.completedQuests === "string" ? parsed.completedQuests : "",
      importantItems:
        typeof parsed.importantItems === "string" ? parsed.importantItems : "",
      goal: typeof parsed.goal === "string" ? parsed.goal : "",
    };
  } catch {
    return { location: "", rod: "", level: "" };
  }
}

export default function App() {
  const [view, setView] = useState<AppView>("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [threads, setThreads] = useState<ChatThread[]>(loadInitialThreads);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0].id);
  const threadsRef = useRef<ChatThread[]>(threads);
  const activeAbortRef = useRef<AbortController | null>(null);
  const [showChatInHome, setShowChatInHome] = useState<boolean>(false);
  const [heroInput, setHeroInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [playerContext, setPlayerContext] =
    useState<PlayerContext>(loadInitialContext);

  useEffect(() => {
    threadsRef.current = threads;
  }, [threads]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_THREADS_KEY, JSON.stringify(threads));
    } catch {
      // Storage full or disabled
    }
  }, [threads]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONTEXT_KEY, JSON.stringify(playerContext));
    } catch {
      // Storage full or disabled
    }
  }, [playerContext]);

  useEffect(() => {
    if (!threads.some((t) => t.id === activeThreadId) && threads.length > 0) {
      setActiveThreadId(threads[0].id);
    }
  }, [threads, activeThreadId]);

  const patchAssistantMessage = (
    threadId: string,
    assistantId: string,
    updater: (msg: ChatMessage) => ChatMessage
  ) => {
    setThreads((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          updatedAt: Date.now(),
          messages: t.messages.map((m) => (m.id === assistantId ? updater(m) : m)),
        };
      });
      threadsRef.current = updated;
      return updated;
    });
  };

  const sendMessage = async (
    rawContent: string,
    targetThreadId?: string,
    replaceLastError = false
  ) => {
    const content = rawContent.trim();
    if (!content) return;

    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;

    const threadId = targetThreadId ?? activeThreadId;
    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      content,
      timestamp: Date.now(),
    };
    const assistantId = createId();
    const placeholderAssistant: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      sources: [],
      grounded: false,
      streaming: true,
      timestamp: Date.now(),
    };

    const currentThreads = threadsRef.current;
    const targetThread = currentThreads.find((t) => t.id === threadId);
    const existingMessages = targetThread ? targetThread.messages : [];
    const baseMessages = replaceLastError
      ? existingMessages.filter(
          (m, i) => !(i === existingMessages.length - 1 && m.error)
        )
      : existingMessages;

    const nextMessagesWithoutAssistant = replaceLastError
      ? baseMessages
      : [...baseMessages, userMessage];

    const conversationForApi: Array<{
      role: "user" | "assistant";
      content: string;
    }> = nextMessagesWithoutAssistant
      .filter((m) => !m.error && !m.streaming && m.content.trim().length > 0)
      .map((m) => ({ role: m.role, content: m.content }));

    const nextMessages = [...nextMessagesWithoutAssistant, placeholderAssistant];

    const nextTitle =
      existingMessages.length === 0
        ? content.length > 48
          ? `${content.slice(0, 48)}…`
          : content
        : targetThread?.title ?? "New Fisch Question";

    const updatedThreads = targetThread
      ? currentThreads.map((thread) =>
          thread.id === threadId
            ? {
                ...thread,
                title: nextTitle,
                messages: nextMessages,
                updatedAt: Date.now(),
              }
            : thread
        )
      : [
          {
            id: threadId,
            title: nextTitle,
            messages: nextMessages,
            updatedAt: Date.now(),
          },
          ...currentThreads,
        ];

    threadsRef.current = updatedThreads;
    setThreads(updatedThreads);
    setActiveThreadId(threadId);
    setView("home");
    setShowChatInHome(true);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: conversationForApi,
          playerContext,
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || !response.body || !contentType.includes("text/event-stream")) {
        const fallbackRes = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: conversationForApi,
            playerContext,
          }),
          signal: controller.signal,
        });
        const data = (await fallbackRes.json()) as {
          answer?: string;
          sources?: ChatMessage["sources"];
          grounded?: boolean;
          totalMs?: number;
          retrievalMs?: number;
          cacheHit?: boolean;
          verificationClass?: string;
          queryMode?: string;
          error?: string;
        };
        if (!fallbackRes.ok || !data.answer) {
          throw new Error(
            data.error ||
              "Could not reach the Fisch research service right now. Please try again."
          );
        }
        patchAssistantMessage(threadId, assistantId, (m) => ({
          ...m,
          content: data.answer!,
          sources: Array.isArray(data.sources) ? data.sources : [],
          grounded: Boolean(data.grounded),
          totalMs: data.totalMs,
          retrievalMs: data.retrievalMs,
          cacheHit: Boolean(data.cacheHit),
          verificationClass: data.verificationClass,
          queryMode: data.queryMode,
          streaming: false,
        }));
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          let eventName = "message";
          let dataLine = "";
          for (const line of frame.split("\n")) {
            if (line.startsWith("event:")) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataLine += line.slice(5).trim();
            }
          }
          if (!dataLine) continue;

          try {
            const payload = JSON.parse(dataLine) as {
              text?: string;
              sources?: ChatMessage["sources"];
              grounded?: boolean;
              cacheHit?: boolean;
              retrievalMs?: number;
              totalMs?: number;
              verificationClass?: string;
              queryMode?: string;
              error?: string;
            };

            if (eventName === "meta") {
              patchAssistantMessage(threadId, assistantId, (m) => ({
                ...m,
                sources: Array.isArray(payload.sources) ? payload.sources : [],
                grounded: Boolean(payload.grounded),
                cacheHit: Boolean(payload.cacheHit),
                retrievalMs: payload.retrievalMs,
                verificationClass: payload.verificationClass,
                queryMode: payload.queryMode,
              }));
            } else if (eventName === "reset") {
              patchAssistantMessage(threadId, assistantId, (m) => ({
                ...m,
                content: "",
              }));
            } else if (eventName === "delta" && typeof payload.text === "string") {
              patchAssistantMessage(threadId, assistantId, (m) => ({
                ...m,
                content: `${m.content}${payload.text}`,
              }));
            } else if (eventName === "done") {
              patchAssistantMessage(threadId, assistantId, (m) => ({
                ...m,
                totalMs: payload.totalMs,
                grounded: payload.grounded ?? m.grounded,
                cacheHit: payload.cacheHit ?? m.cacheHit,
                streaming: false,
              }));
            } else if (eventName === "error") {
              throw new Error(
                payload.error ||
                  "Unable to complete the Fisch research request right now."
              );
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && parseErr.message && eventName === "error") {
              throw parseErr;
            }
          }
        }
      }

      patchAssistantMessage(threadId, assistantId, (m) =>
        m.streaming ? { ...m, streaming: false } : m
      );
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") {
        patchAssistantMessage(threadId, assistantId, (m) => ({
          ...m,
          streaming: false,
        }));
        return;
      }
      patchAssistantMessage(threadId, assistantId, (m) => ({
        ...m,
        content:
          err instanceof Error
            ? err.message
            : "Something went wrong while researching your question. Please retry.",
        error: true,
        streaming: false,
      }));
    } finally {
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
        setIsLoading(false);
      }
    }
  };

  const handleRetryLast = async () => {
    const active = threadsRef.current.find((t) => t.id === activeThreadId);
    if (!active) return;
    const lastUser = [...active.messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    await sendMessage(lastUser.content, active.id, true);
  };

  const handleNewThread = () => {
    const fresh = makeEmptyThread();
    const updated = [fresh, ...threadsRef.current];
    threadsRef.current = updated;
    setThreads(updated);
    setActiveThreadId(fresh.id);
    setView("home");
    setShowChatInHome(true);
  };

  const handleDeleteThread = (id: string) => {
    setThreads((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (next.length === 0) {
        const fresh = makeEmptyThread();
        threadsRef.current = [fresh];
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (id === activeThreadId) {
        setActiveThreadId(next[0].id);
      }
      threadsRef.current = next;
      return next;
    });
  };

  const launchFreshQuestion = (prompt: string) => {
    const current = threadsRef.current.find((t) => t.id === activeThreadId);
    if (current && current.messages.length === 0) {
      void sendMessage(prompt, current.id);
    } else {
      const fresh = makeEmptyThread();
      const nextThreads = [fresh, ...threadsRef.current];
      threadsRef.current = nextThreads;
      setThreads(nextThreads);
      setActiveThreadId(fresh.id);
      void sendMessage(prompt, fresh.id);
    }
  };

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroInput.trim();
    if (!trimmed) return;
    setHeroInput("");
    launchFreshQuestion(trimmed);
  };

  const navigateTo = (nextView: AppView, openChat = false) => {
    setView(nextView);
    if (nextView === "home") {
      setShowChatInHome(openChat);
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navItems: Array<{ label: string; view: AppView; openChat?: boolean }> = [
    { label: "Guide", view: "home", openChat: true },
    { label: "Rods", view: "rods" },
    { label: "Bestiary", view: "bestiary" },
    { label: "Explore", view: "locations" },
    { label: "Tools", view: "tools" },
  ];

  const activeKey = view === "home" && showChatInHome ? "chat" : view;

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-clip">
      {/* Subtle underwater light rays & floating luminous motes (compositor-only, respects reduced motion) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="light-ray absolute -top-24 left-[14%] w-[260px] h-[72vh] bg-gradient-to-b from-[#4FD1C5]/10 via-[#4FD1C5]/3 to-transparent blur-2xl" />
        <div
          className="light-ray absolute -top-20 right-[18%] w-[300px] h-[68vh] bg-gradient-to-b from-[#A78BFA]/9 via-[#38B2AC]/3 to-transparent blur-2xl"
          style={{ animationDelay: "-6s" }}
        />
        <span className="aquatic-mote absolute left-[12%] bottom-[22%] w-1 h-1 rounded-full bg-[#4FD1C5]/50" />
        <span
          className="aquatic-mote absolute left-[38%] bottom-[16%] w-1 h-1 rounded-full bg-[#A78BFA]/45"
          style={{ animationDelay: "-4s" }}
        />
        <span
          className="aquatic-mote absolute left-[64%] bottom-[28%] w-1.5 h-1.5 rounded-full bg-[#4FD1C5]/35"
          style={{ animationDelay: "-8s" }}
        />
        <span
          className="aquatic-mote absolute left-[84%] bottom-[18%] w-1 h-1 rounded-full bg-[#A78BFA]/40"
          style={{ animationDelay: "-2s" }}
        />
      </div>

      {/* Strict 3-zone sticky top bar */}
      <header className="sticky top-0 z-40 border-b border-[#4FD1C5]/12 bg-[#0A0F1A]/82 backdrop-blur-xl">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateTo("home", false)}
            className="inline-flex items-center gap-2.5 font-display text-[19px] font-bold tracking-[0.04em] text-[#F0F4F8] hover:text-[#4FD1C5] transition-colors whitespace-nowrap shrink-0"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <defs>
                <linearGradient id="plathonicMark" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#4FD1C5" />
                  <stop offset="1" stopColor="#A78BFA" />
                </linearGradient>
              </defs>
              <path
                d="M12 2.5C7.2 7.4 4.5 11.4 4.5 14.8C4.5 18.8 7.86 21.5 12 21.5C16.14 21.5 19.5 18.8 19.5 14.8C19.5 11.4 16.8 7.4 12 2.5Z"
                stroke="url(#plathonicMark)"
                strokeWidth="1.75"
              />
              <path
                d="M8.6 15.1C9.5 13.7 10.6 13.2 12 13.2C13.4 13.2 14.5 13.7 15.4 15.1"
                stroke="#4FD1C5"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span>PLATHONIC</span>
          </button>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-[13.5px] font-medium"
          >
            {navItems.map((item) => {
              const isActive =
                item.view === view &&
                (item.view !== "home" || Boolean(item.openChat) === showChatInHome);
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigateTo(item.view, item.openChat)}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? "text-[#F0F4F8]"
                      : "text-[#94A3B8] hover:text-[#F0F4F8]"
                  }`}
                >
                  {item.label}
                  <span
                    className={`pointer-events-none absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-r from-[#4FD1C5] to-[#A78BFA] opacity-100 scale-x-100"
                        : "bg-[#4FD1C5]/40 opacity-0 scale-x-50"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Tooltip label="Open live Fisch AI guide" side="bottom" align="right">
              <button
                type="button"
                onClick={() => navigateTo("home", true)}
                className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg btn-primary whitespace-nowrap shrink-0"
              >
                Ask Guide
              </button>
            </Tooltip>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2.5 text-[#CBD5E1] hover:text-[#F0F4F8] rounded-lg border border-[#94A3B8]/16 bg-[#0D1526] transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#94A3B8]/12 bg-[#0B1220]/98 px-4 py-3 space-y-1 animate-view-enter">
            {navItems.map((item) => {
              const isActive =
                item.view === view &&
                (item.view !== "home" || Boolean(item.openChat) === showChatInHome);
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigateTo(item.view, item.openChat)}
                  className={`block w-full text-left px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                    isActive
                      ? "bg-[#142235] text-[#4FD1C5]"
                      : "text-[#CBD5E1] hover:bg-[#121D2D] hover:text-[#F0F4F8]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <main className="flex-1 relative z-10">
        <div key={activeKey} className="animate-view-enter">
          {view === "home" && showChatInHome ? (
            <ChatWorkspace
              threads={threads}
              activeThreadId={activeThreadId}
              onSelectThread={(id) => setActiveThreadId(id)}
              onNewThread={handleNewThread}
              onDeleteThread={handleDeleteThread}
              onSendMessage={(content) => sendMessage(content)}
              onRetryLast={handleRetryLast}
              isLoading={isLoading}
              playerContext={playerContext}
              onChangePlayerContext={setPlayerContext}
              onBackToOverview={() => setShowChatInHome(false)}
            />
          ) : view === "home" ? (
            <LandingExperience
              heroInput={heroInput}
              onHeroInputChange={setHeroInput}
              onHeroSubmit={handleHeroSubmit}
              onAskSuggestion={launchFreshQuestion}
              onNavigate={navigateTo}
              savedCount={threads.filter((t) => t.messages.length > 0).length}
            />
          ) : view === "rods" ? (
            <RodsDatabaseView onAskAI={launchFreshQuestion} />
          ) : view === "bestiary" ? (
            <BestiaryDatabaseView onAskAI={launchFreshQuestion} />
          ) : view === "locations" ? (
            <LocationsAndQuestsView onAskAI={launchFreshQuestion} />
          ) : (
            <ToolsView
              onAskAI={launchFreshQuestion}
              playerContext={playerContext}
              onChangePlayerContext={setPlayerContext}
            />
          )}
        </div>
      </main>

      <footer className="border-t border-[#94A3B8]/10 bg-[#0A0F1A]/92 mt-14">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#78889F]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-semibold text-[#DCE8ED] tracking-[0.03em]">
              PLATHONIC
            </span>
            <span aria-hidden="true">·</span>
            <span>Free community guide for Roblox Fisch</span>
            <span aria-hidden="true">·</span>
            <span>No account required</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="https://fischipedia.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#A78BFA] transition-colors"
            >
              Fischipedia
            </a>
            <a
              href="https://fisch.fandom.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#A78BFA] transition-colors"
            >
              Fisch Wiki
            </a>
            <button
              type="button"
              onClick={() => navigateTo("home", true)}
              className="text-[#4FD1C5] hover:text-[#81E6D9] transition-colors"
            >
              Open AI Guide
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ---------------- Landing Experience ---------------- */
const FEATURED_PROMPTS = [
  {
    topic: "Mastery & Trial",
    title: "Terminus Challenge requirements",
    prompt:
      "How do I unlock and enter the Terminus Challenge for the Halibut Harpoon mastery, and what restrictions apply?",
    accent: "pearl" as const,
  },
  {
    topic: "Shells & Buffs",
    title: "Calyra's Shell blessings",
    prompt:
      "How does Calyra's Shell blessing altar work in Mermaid Cove, including all shell drop chances and exact buffs?",
    accent: "pearl" as const,
  },
  {
    topic: "Equipment",
    title: "Gloves & Companions",
    prompt:
      "Compare the Mariana's Veil gauntlets (Abyssal, Veiled, Calm, Challenger's, Volcanic) and explain how Companions work.",
    accent: "seafoam" as const,
  },
  ...SUGGESTED_QUESTIONS.slice(0, 3).map((q) => ({
    ...q,
    accent: "seafoam" as const,
  })),
];

function LandingExperience({
  heroInput,
  onHeroInputChange,
  onHeroSubmit,
  onAskSuggestion,
  onNavigate,
  savedCount,
}: {
  heroInput: string;
  onHeroInputChange: (val: string) => void;
  onHeroSubmit: (e: React.FormEvent) => void;
  onAskSuggestion: (prompt: string) => void;
  onNavigate: (view: AppView, openChat?: boolean) => void;
  savedCount: number;
}) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div>
      {/* Atmospheric Pelagic Hero */}
      <section className="relative overflow-hidden border-b border-[#94A3B8]/10">
        <div className="absolute inset-0">
          {!heroImgFailed && (
            <img
              src={VISUAL_ASSETS.heroOcean}
              alt="Deep underwater ocean trench with sunlit aquamarine caustic rays and wooden fishing pier silhouette"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover object-center opacity-42 scale-[1.02]"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0A0F1A]/80 via-[#0A0F1A]/72 to-[#0A0F1A]" />
          <div
            className="caustic-layer absolute -top-28 left-[16%] w-[640px] h-[360px] rounded-full bg-[#4FD1C5]/12 blur-3xl pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="pearl-layer absolute -bottom-24 right-[14%] w-[460px] h-[280px] rounded-full bg-[#A78BFA]/10 blur-3xl pointer-events-none"
            aria-hidden="true"
          />
        </div>

        <div className="relative max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28 pb-16 sm:pb-24 text-center">
          <p className="text-xs sm:text-[13px] text-[#A78BFA] mb-5 tracking-wide">
            Source-verified Roblox Fisch intelligence · 83 enchantments · 32 rod masteries · 343 skins
          </p>

          <h1 className="font-display text-[clamp(2.4rem,5.4vw,4.25rem)] font-bold leading-[1.04] tracking-tight text-[#F6FAFB] max-w-3xl mx-auto text-balance">
            Master every rod, relic, and hidden trial in Fisch
          </h1>

          <p className="mt-6 text-base sm:text-[17.5px] text-[#B8CCD4] leading-relaxed max-w-2xl mx-auto">
            Instant verified answers for builds, enchantment pairings, mastery challenges,
            quests, bestiary conditions, and landmark routes — zero filler, zero guesswork.
          </p>

          <form
            onSubmit={onHeroSubmit}
            className="mt-10 max-w-2xl mx-auto flex items-center gap-2 p-2 rounded-2xl bg-[#07111A]/94 border border-[#94A3B8]/20 focus-within:border-[#4FD1C5]/70 focus-within:shadow-[0_0_0_4px_rgba(45,212,191,0.09),0_24px_64px_rgba(0,0,0,0.55)] shadow-[0_24px_64px_rgba(0,0,0,0.48)] transition-all duration-200"
          >
            <input
              type="text"
              value={heroInput}
              onChange={(e) => onHeroInputChange(e.target.value)}
              placeholder="Ask about Terminus Challenge, Empyrean + Overclocked, rods, or quests..."
              aria-label="Ask anything about Roblox Fisch"
              className="flex-1 bg-transparent px-4 py-3 text-[15px] sm:text-base text-[#F4F8FA] placeholder-[#6E8894] focus:outline-none min-w-0"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl btn-primary font-semibold text-sm whitespace-nowrap shrink-0"
            >
              <span>Ask</span>
              <ArrowUp className="w-4 h-4" />
            </button>
          </form>

          {savedCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("home", true)}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#A78BFA] hover:text-[#C4B5FD] transition-colors"
            >
              <span>
                Resume your {savedCount} saved conversation{savedCount === 1 ? "" : "s"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Quiet Quantitative Strip */}
      <section className="border-b border-[#94A3B8]/10 bg-[#0D1526]/72 backdrop-blur-md">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-left">
          <div>
            <div className="font-mono text-2xl font-medium text-[#F0F4F8] tabular-nums">
              3,042
            </div>
            <div className="text-xs text-[#94A3B8] mt-0.5">Indexed wiki articles</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-medium text-[#4FD1C5] tabular-nums">
              294
            </div>
            <div className="text-xs text-[#94A3B8] mt-0.5">Verified gear, rod &amp; shell records</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-medium text-[#A78BFA] tabular-nums">
              83 · 32
            </div>
            <div className="text-xs text-[#94A3B8] mt-0.5">Enchantments &amp; rod masteries</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-medium text-[#F0F4F8] tabular-nums">
              343
            </div>
            <div className="text-xs text-[#94A3B8] mt-0.5">Documented skins &amp; cosmetics</div>
          </div>
        </div>
      </section>

      {/* Quick Starters */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <p className="text-xs text-[#A78BFA] mb-1.5 tracking-wide">
              Quick research prompts
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F0F4F8] tracking-tight text-balance">
              Start with a question players actually get stuck on
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("home", true)}
            className="text-sm font-medium text-[#4FD1C5] hover:text-[#81E6D9] transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            Open chat workspace →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURED_PROMPTS.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onAskSuggestion(item.prompt)}
              className="surface-interactive p-5 rounded-xl text-left flex flex-col justify-between gap-4 group"
            >
              <div>
                <div
                  className={`text-xs mb-2 ${
                    item.accent === "pearl" ? "text-[#A78BFA]" : "text-[#78889F]"
                  }`}
                >
                  {item.topic}
                </div>
                <h3 className="font-display text-[17px] font-semibold text-[#F0F4F8] group-hover:text-[#FFFFFF] mb-1.5 transition-colors">
                  {item.title}
                </h3>
                <p className="text-[13.5px] text-[#94A3B8] leading-relaxed">
                  {item.prompt}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium transition-transform duration-150 group-hover:translate-x-0.5 ${
                  item.accent === "pearl" ? "text-[#A78BFA]" : "text-[#4FD1C5]"
                }`}
              >
                <span>Run lookup</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Core Atlas Modules */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-7">
        <div className="max-w-2xl">
          <p className="text-xs text-[#A78BFA] mb-1.5 tracking-wide">
            Complete platform
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F0F4F8] tracking-tight text-balance">
            Every verified reference in one cohesive workspace
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          <button
            type="button"
            onClick={() => onNavigate("rods")}
            className="surface-interactive group rounded-xl overflow-hidden text-left flex flex-col"
          >
            <div className="relative h-48 overflow-hidden bg-[#060F17]">
              <img
                src={VISUAL_ASSETS.abyssalRods}
                alt="Ornate deep-sea fishing rod beside brass lantern and glowing relic"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1526] via-[#0D1526]/30 to-transparent" />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-[#A78BFA] mb-1.5">
                  01. Gear &amp; Loadouts
                </div>
                <h3 className="font-display text-xl font-semibold text-[#F0F4F8]">
                  Rod Database &amp; Planner
                </h3>
                <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
                  Verified stats, passives, multi-system enchant pairings, and realistic
                  upgrade paths from starter rods through Endgame.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4FD1C5]">
                <span>Browse rods</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("locations")}
            className="surface-interactive group rounded-xl overflow-hidden text-left flex flex-col"
          >
            <div className="relative h-48 overflow-hidden bg-[#060F17]">
              <img
                src={VISUAL_ASSETS.marianasVeil}
                alt="Volcanic deep-sea trench arch representing Mariana's Veil"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1526] via-[#0D1526]/30 to-transparent" />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-[#A78BFA] mb-1.5">
                  02. Quests &amp; Mastery
                </div>
                <h3 className="font-display text-xl font-semibold text-[#F0F4F8]">
                  Locations, Masteries &amp; Trials
                </h3>
                <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
                  Landmark routes, 32 rod masteries, Terminus Challenge restrictions,
                  fragment puzzles, and money/XP farming spots.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4FD1C5]">
                <span>Explore guides</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("bestiary")}
            className="surface-interactive group rounded-xl overflow-hidden text-left flex flex-col"
          >
            <div className="relative h-48 overflow-hidden bg-[#060F17]">
              <img
                src={VISUAL_ASSETS.aboveClouds}
                alt="Floating stone sanctuary above twilight clouds overlooking a glowing lagoon"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1526] via-[#0D1526]/30 to-transparent" />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-[#A78BFA] mb-1.5">
                  03. Bestiary &amp; Archive
                </div>
                <h3 className="font-display text-xl font-semibold text-[#F0F4F8]">
                  Fish, Mutations, Totems &amp; Skins
                </h3>
                <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
                  Spawn triggers, baits, value multipliers, weather totems, and the
                  searchable 343-item skins &amp; crates archive.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4FD1C5]">
                <span>Open bestiary</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Quiet Editorial Commitments */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10 border-t border-[#94A3B8]/10">
          <div>
            <h3 className="font-display text-base font-semibold text-[#F0F4F8] mb-2">
              Fast verified retrieval
            </h3>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Known rods, enchants, and masteries answer immediately from indexed records,
              while unfamiliar or disputed questions trigger targeted live cross-checks.
            </p>
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-[#A78BFA] mb-2">
              Honest about conflicts
            </h3>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              User-provided corrections, wiki discrepancies, and unverified lookups are
              distinguished clearly — never disguised as invented mechanics or false denials.
            </p>
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-[#F0F4F8] mb-2">
              Claim-relevant citations
            </h3>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Every reference link accompanies the exact claim it supports, with zero
              sign-in walls and local conversation saving in your browser.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
