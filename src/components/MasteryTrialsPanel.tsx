import React, { useEffect, useMemo, useState } from "react";
import { Check, ExternalLink, Search } from "lucide-react";
import {
  FRAGMENTS_AND_TRIALS_DATA,
  ROD_MASTERIES_DATA,
  TERMINUS_CHALLENGE_RECORD,
} from "../data/masteryData";
import { Tooltip } from "./Tooltip";

const CHECKLIST_KEY = "plathonic_terminus_checklist_v1";

const TERMINUS_CHECKLIST_ITEMS = [
  { id: "rod", label: "Equip the Halibut Harpoon" },
  { id: "no-comp", label: "Unequip all Companions (required)" },
  { id: "no-gloves", label: "Unequip all Gloves (required)" },
  { id: "merge", label: "Merge Terminus Fragments into Terminus" },
  { id: "enter", label: "Click Terminus, then click anywhere on screen to enter" },
  { id: "streak", label: "Beat 25 Hunt fishes in a row without any breaks" },
];

export function MasteryTrialsPanel({
  onAskAI,
}: {
  onAskAI: (prompt: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState<string>("All");
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checked));
    } catch {
      // Ignore storage restrictions
    }
  }, [checked]);

  const toggleItem = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = TERMINUS_CHECKLIST_ITEMS.filter((i) => checked[i.id]).length;
  const pct = Math.round((completedCount / TERMINUS_CHECKLIST_ITEMS.length) * 100);

  const filteredMasteries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ROD_MASTERIES_DATA.filter((m) => {
      if (difficulty !== "All" && m.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        m.rodName.toLowerCase().includes(q) ||
        m.tasks.join(" ").toLowerCase().includes(q) ||
        m.rewards.join(" ").toLowerCase().includes(q) ||
        (m.restrictions?.join(" ").toLowerCase().includes(q) ?? false) ||
        (m.fragmentOrKeyItem?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [search, difficulty]);

  return (
    <div className="space-y-10">
      {/* Featured Trial: Terminus Challenge */}
      <article className="surface-panel rounded-2xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-[#A78BFA]">
              Halibut Harpoon Mastery · {TERMINUS_CHALLENGE_RECORD.verification}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F0F4F8] tracking-tight">
              Terminus Challenge
            </h2>
            <p className="text-sm text-[#94A3B8] max-w-[66ch] leading-relaxed">
              Beat 25 Hunt fishes in a row without breaks, with no companions and no
              gloves equipped. Merge your Terminus Fragments into Terminus, then click
              Terminus and click anywhere on screen to enter.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onAskAI(
                "Give me the exact verified Terminus Challenge requirements, restrictions (no companions, no gloves), fragment merging entry steps, and recommended enchant/bait setup for Halibut Harpoon mastery."
              )
            }
            className="btn-primary px-4 py-2.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 self-start"
          >
            Ask Live Strategy Guide
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5 border-t border-[#94A3B8]/10">
          {/* Interactive Prep Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#A78BFA]">Entry Checklist</span>
              <span className="font-mono text-[#94A3B8] tabular-nums">
                {completedCount}/{TERMINUS_CHECKLIST_ITEMS.length} · {pct}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#0B1220] overflow-hidden border border-[#94A3B8]/10">
              <div
                className="h-full bg-gradient-to-r from-[#4FD1C5] to-[#A78BFA] transition-transform duration-300 ease-out origin-left"
                style={{ transform: `scaleX(${pct / 100})` }}
              />
            </div>
            <div className="space-y-1.5 pt-1">
              {TERMINUS_CHECKLIST_ITEMS.map((item) => {
                const done = Boolean(checked[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className={`w-full flex items-start gap-2.5 px-3 py-2 rounded-lg text-left text-xs transition-colors border ${
                      done
                        ? "bg-[#0D2129] border-[#4FD1C5]/35 text-[#98F6E8]"
                        : "bg-[#0B1220] border-[#94A3B8]/10 text-[#CBD5E1] hover:border-[#94A3B8]/25"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                        done
                          ? "bg-[#4FD1C5] border-[#4FD1C5] text-[#06121A]"
                          : "border-[#94A3B8]/28 bg-transparent"
                      }`}
                    >
                      {done && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span className={done ? "line-through opacity-85" : ""}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Restrictions & Exact Sequence */}
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-medium text-[#F6C177] mb-2">
                Strict Restrictions
              </h3>
              <ul className="space-y-1.5 text-[13.5px] text-[#D8E7EC] list-disc pl-5 marker:text-[#F6C177]">
                {TERMINUS_CHALLENGE_RECORD.restrictions.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-medium text-[#4FD1C5] mb-2">
                Exact Entry Sequence
              </h3>
              <ol className="space-y-1.5 text-[13.5px] text-[#D8E7EC] list-decimal pl-5 marker:text-[#A78BFA] marker:font-mono">
                {TERMINUS_CHALLENGE_RECORD.exactEntrySequence.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          </div>

          {/* Verification Transparency */}
          <div className="space-y-3 text-xs leading-relaxed">
            <div>
              <div className="font-medium text-[#A78BFA] mb-1">
                Sequence &amp; Source Transparency
              </div>
              <p className="text-[#94A3B8]">
                {TERMINUS_CHALLENGE_RECORD.discrepancyNote}
              </p>
            </div>
            {TERMINUS_CHALLENGE_RECORD.externalContext?.[0] && (
              <div>
                <div className="font-medium text-[#4FD1C5] mb-1">
                  External Guide Corroboration
                </div>
                <p className="text-[#94A3B8]">
                  {TERMINUS_CHALLENGE_RECORD.externalContext[0]}
                </p>
              </div>
            )}
            <a
              href={TERMINUS_CHALLENGE_RECORD.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-[#A78BFA] transition-colors pt-1"
            >
              <span>{TERMINUS_CHALLENGE_RECORD.sourceLabel}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </article>

      {/* Fragments, Rituals & Unlock Sequences */}
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F0F4F8] tracking-tight">
            Fragments, Rituals &amp; Unlock Sequences
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Multi-step progression chains involving fragment puzzles, crafting altars, and restricted unlocks.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {FRAGMENTS_AND_TRIALS_DATA.filter((f) => f.id !== "terminus-challenge").map((item) => (
            <article
              key={item.id}
              className="surface-panel rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="text-xs text-[#A78BFA]">
                  {item.type} · {item.verification}
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F0F4F8]">
                  {item.name}
                </h3>
                <p className="text-xs text-[#78889F]">{item.associatedRodOrArea}</p>
                <ol className="list-decimal pl-4 space-y-1 text-xs text-[#CBDCE3] marker:text-[#4FD1C5] marker:font-mono leading-relaxed">
                  {item.exactEntrySequence.slice(0, 4).map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              <div className="pt-3 border-t border-[#94A3B8]/10 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    onAskAI(`Walk me step-by-step through "${item.name}" in Roblox Fisch, including restrictions and prerequisites.`)
                  }
                  className="font-medium text-[#4FD1C5] hover:text-[#81E6D9] transition-colors"
                >
                  Full walkthrough →
                </button>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#78889F] hover:text-[#A78BFA] transition-colors"
                >
                  <span>Source</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* 32-Rod Mastery Directory */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F0F4F8] tracking-tight">
              Rod Mastery Directory ({ROD_MASTERIES_DATA.length} Rods)
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1">
              Includes all 31 Fisch Wiki mastery rods plus the Halibut Harpoon Mastery.
            </p>
          </div>
          <Tooltip label="Wiki's Mastery page is marked outdated; newer trials are cross-referenced separately." align="right">
            <span className="text-xs text-[#78889F] cursor-help whitespace-nowrap">
              {filteredMasteries.length} matching entries
            </span>
          </Tooltip>
        </div>

        <div className="surface-panel rounded-xl p-3 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#78889F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rod mastery, tasks, rewards, or restrictions..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/14 rounded-lg text-[#F0F4F8] placeholder-[#5B7480] focus:border-[#4FD1C5] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1220] rounded-lg border border-[#94A3B8]/12">
            {(["All", "Starter", "Mid-Game", "Late-Game", "Endgame", "Extreme Trial"] as const).map(
              (diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    difficulty === diff
                      ? "bg-[#122636] text-[#F0F4F8]"
                      : "text-[#86A0AC] hover:text-[#F0F4F8]"
                  }`}
                >
                  {diff}
                </button>
              )
            )}
          </div>
        </div>

        {filteredMasteries.length === 0 ? (
          <div className="surface-panel rounded-xl p-8 text-center text-sm text-[#94A3B8]">
            No masteries match &ldquo;{search}&rdquo;. Ask the live AI Guide to check newer updates.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMasteries.map((m) => (
              <article
                key={m.id}
                className="surface-interactive rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div>
                    <div
                      className={`text-xs mb-1 ${
                        m.difficulty === "Extreme Trial" ? "text-[#A78BFA]" : "text-[#78889F]"
                      }`}
                    >
                      {m.difficulty} · {m.verification}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#F0F4F8]">
                      {m.rodName}
                    </h3>
                  </div>

                  <ul className="space-y-1 text-xs text-[#CBDCE3] list-disc pl-4 marker:text-[#4FD1C5] leading-relaxed">
                    {m.tasks.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>

                  {m.restrictions && m.restrictions.length > 0 && (
                    <div className="text-xs text-[#F6C177]">
                      Restrictions: {m.restrictions.slice(0, 2).join(" · ")}
                    </div>
                  )}

                  <div className="text-xs text-[#94A3B8] pt-2 border-t border-[#94A3B8]/08">
                    <span className="text-[#A78BFA] font-medium">Rewards: </span>
                    {m.rewards.join(" · ")}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAI(
                        `Give me the complete guide for the ${m.rodName} Mastery in Roblox Fisch, including tasks, restrictions, rewards, and fastest way to finish it.`
                      )
                    }
                    className="font-medium text-[#4FD1C5] hover:text-[#81E6D9] transition-colors"
                  >
                    Ask mastery guide →
                  </button>
                  <a
                    href={m.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#78889F] hover:text-[#A78BFA] transition-colors"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
