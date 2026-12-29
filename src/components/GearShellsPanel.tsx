import React, { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import {
  ACCESSORIES_AND_EQUIPMENT_DATA,
  COMPANIONS_DATA,
  FISCH_SYSTEMS_OVERVIEW,
  SHELLS_DATA,
  type AccessoryCategory,
} from "../data/accessoriesShellsData";
import { Tooltip } from "./Tooltip";

export function GearShellsPanel({ onAskAI }: { onAskAI: (prompt: string) => void }) {
  const [subTab, setSubTab] = useState<"accessories" | "shells" | "companions" | "systems">("accessories");
  const [accFilter, setAccFilter] = useState<"All" | AccessoryCategory>("All");
  const [search, setSearch] = useState("");

  const filteredAcc = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ACCESSORIES_AND_EQUIPMENT_DATA.filter((a) => {
      if (accFilter !== "All" && a.category !== accFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.effect.toLowerCase().includes(q) ||
        a.npcOrLocation.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [accFilter, search]);

  const filteredShells = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SHELLS_DATA.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.buffs.join(" ").toLowerCase().includes(q) ||
        s.obtainment.toLowerCase().includes(q)
    );
  }, [search]);

  const filteredCompanions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMPANIONS_DATA.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.passive.toLowerCase().includes(q) ||
        c.obtainment.toLowerCase().includes(q)
    );
  }, [search]);

  const filteredSystems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FISCH_SYSTEMS_OVERVIEW.filter(
      (sys) =>
        !q ||
        sys.name.toLowerCase().includes(q) ||
        sys.summary.toLowerCase().includes(q) ||
        sys.keyFacts.join(" ").toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className="space-y-6">
      {/* Sub-navigation & search */}
      <div className="surface-panel rounded-xl p-3 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0A0F1A] border border-[#4FD1C5]/12 rounded-lg">
          {(
            [
              ["accessories", `Gear & Gloves (${ACCESSORIES_AND_EQUIPMENT_DATA.length})`],
              ["shells", `Shells (${SHELLS_DATA.length})`],
              ["companions", `Companions (${COMPANIONS_DATA.length})`],
              ["systems", `Core Systems (${FISCH_SYSTEMS_OVERVIEW.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === id
                  ? "bg-[#4FD1C5] text-[#06121A]"
                  : "text-[#94A3B8] hover:text-[#F0F4F8]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-0 max-w-full lg:max-w-[340px]">
          <Search className="w-4 h-4 text-[#78889F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${subTab}...`}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#0A0F1A] border border-[#94A3B8]/20 rounded-lg text-[#F0F4F8] placeholder-[#64748B] focus:border-[#4FD1C5] focus:outline-none"
          />
        </div>
      </div>

      {/* Accessories, Gloves/Gauntlets, Diving, Oxygen, Utility */}
      {subTab === "accessories" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["All", "Gloves / Gauntlets", "Diving & Mobility", "Oxygen Tanks", "Navigation & Utility"] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAccFilter(cat)}
                  className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap border ${
                    accFilter === cat
                      ? "bg-[#121D2D] border-[#A78BFA]/45 text-[#F0F4F8]"
                      : "bg-[#0A0F1A]/70 border-[#94A3B8]/12 text-[#94A3B8] hover:text-[#F0F4F8]"
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAcc.map((item) => (
              <article
                key={item.id}
                className="p-5 rounded-xl surface-interactive flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                    <span className="truncate">
                      {item.category} · {item.rarity}
                    </span>
                    {item.disagreementNote && (
                      <Tooltip label={item.disagreementNote} align="right">
                        <span className="text-[#F6C177] underline decoration-dotted cursor-help whitespace-nowrap shrink-0">
                          Check live
                        </span>
                      </Tooltip>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F0F4F8]">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">{item.effect}</p>
                  <div className="text-xs text-[#94A3B8] space-y-1 pt-1">
                    <div>
                      <span className="text-[#A78BFA]">Source: </span>
                      {item.costOrSource}
                    </div>
                    <div>
                      <span className="text-[#4FD1C5]">Location: </span>
                      {item.npcOrLocation}
                    </div>
                    {item.restrictions && (
                      <div className="text-[#F6C177]">{item.restrictions}</div>
                    )}
                  </div>
                </div>
                <div className="pt-2.5 border-t border-[#94A3B8]/12 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAI(
                        `Tell me everything verified about ${item.name} in Roblox Fisch: exact effects, how to obtain it, and any restrictions.`
                      )
                    }
                    className="text-[#4FD1C5] hover:text-[#81E6D9] transition-colors font-medium"
                  >
                    Ask Guide →
                  </button>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#F0F4F8] transition-colors"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Shells & Calyra's Altar */}
      {subTab === "shells" && (
        <div className="space-y-4">
          <div className="surface-panel rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-[#A78BFA] font-medium">
                Calyra&apos;s Altar · Mermaid Cove (beneath Grand Reef)
              </div>
              <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-[70ch]">
                Collect regular Shells along sandy beaches or shoreline fishing, then bring them to
                Calyra (GPS <span className="font-mono tabular-nums text-[#F0F4F8]">-3822, -1280, 500</span>)
                and pay <span className="font-mono tabular-nums text-[#4FD1C5]">3,500 C$</span> per blessing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAskAI("How does Calyra's Shell blessing altar work in Mermaid Cove in Roblox Fisch, including all drop chances and buffs?")}
              className="btn-primary px-4 py-2 text-xs rounded-lg whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              Ask Shell Guide
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredShells.map((sh) => (
              <article
                key={sh.id}
                className="p-5 rounded-xl surface-interactive flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>{sh.category}</span>
                    <span className="font-mono tabular-nums text-[#A78BFA]">{sh.dropChance}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F0F4F8]">
                    {sh.name}
                  </h3>
                  <div className="font-mono tabular-nums text-xs text-[#4FD1C5]">
                    Duration: {sh.duration}
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#CBD5E1] marker:text-[#4FD1C5]">
                    {sh.buffs.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  <p className="text-[11.5px] text-[#94A3B8] leading-relaxed">{sh.obtainment}</p>
                </div>
                <div className="pt-2.5 border-t border-[#94A3B8]/12 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => onAskAI(`How do I get ${sh.name} and when is its buff best used in Roblox Fisch?`)}
                    className="text-[#4FD1C5] hover:text-[#81E6D9] font-medium"
                  >
                    Ask Guide →
                  </button>
                  <a
                    href={sh.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#F0F4F8]"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Companions */}
      {subTab === "companions" && (
        <div className="space-y-4">
          <div className="surface-panel rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-[#A78BFA] font-medium">
                Companion Satchel · Unlocks at Level 30 (press C)
              </div>
              <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-[70ch]">
                Level companions 1–10 via catching (+10 XP), interacting (+5 XP), walking 10s (+1 XP), or
                Companion Candy (+1,500 XP). All companions must be unequipped for the Terminus Challenge.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAskAI("How does the Companion system work in Roblox Fisch, which companions are best, and how do I level them fast?")}
              className="btn-primary px-4 py-2 text-xs rounded-lg whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              Ask Companion Guide
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCompanions.map((c) => (
              <article
                key={c.id}
                className="p-5 rounded-xl surface-interactive flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="text-[11px] text-[#94A3B8]">
                    {c.availability} · {c.location}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F0F4F8]">
                    {c.name}
                  </h3>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">{c.passive}</p>
                  <p className="text-[11.5px] text-[#94A3B8]">
                    <span className="text-[#A78BFA]">Obtainment: </span>
                    {c.obtainment}
                  </p>
                </div>
                <div className="pt-2.5 border-t border-[#94A3B8]/12 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAI(`How do I obtain the ${c.name} companion in Roblox Fisch and what does it do?`)
                    }
                    className="text-[#4FD1C5] hover:text-[#81E6D9] font-medium"
                  >
                    Ask Guide →
                  </button>
                  <a
                    href={c.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#F0F4F8]"
                  >
                    <span>Wiki</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Core Fisch Systems */}
      {subTab === "systems" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSystems.map((sys) => (
            <article
              key={sys.id}
              className="p-5 rounded-xl surface-interactive flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="text-xs text-[#A78BFA] font-medium">{sys.category}</div>
                <h3 className="font-display text-xl font-semibold text-[#F0F4F8]">
                  {sys.name}
                </h3>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">{sys.summary}</p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-[#94A3B8] marker:text-[#4FD1C5]">
                  {sys.keyFacts.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
                {sys.restrictions && (
                  <p className="text-xs text-[#F6C177]">{sys.restrictions.join(" ")}</p>
                )}
              </div>
              <div className="pt-2.5 border-t border-[#94A3B8]/12 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => onAskAI(`Explain the ${sys.name} in Roblox Fisch with practical tips.`)}
                  className="text-[#4FD1C5] hover:text-[#81E6D9] font-medium"
                >
                  Ask Guide →
                </button>
                <a
                  href={sys.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#F0F4F8]"
                >
                  <span>Wiki</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
