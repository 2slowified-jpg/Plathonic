import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Search,
} from "lucide-react";
import {
  BAITS_DATA,
  ENCHANTMENTS_DATA,
  FARMING_SPOTS_DATA,
  FISH_DATA,
  LAST_VERIFIED_DATE,
  LOCATIONS_DATA,
  MUTATIONS_DATA,
  QUESTS_DATA,
  RODS_DATA,
  TOTEMS_DATA,
} from "../data/fischData";
import {
  SKINS_ARCHIVE_DATA,
  SKINS_ARCHIVE_META,
  SKIN_CRATES_DATA,
} from "../data/skinsData";
import {
  ENCHANTMENT_SYSTEM_RULES,
  FULL_ENCHANTMENTS_DATA,
  RELICS_ECOSYSTEM_DATA,
  type EnchantSystemCategory,
} from "../data/enchantmentsData";
import { MasteryTrialsPanel } from "./MasteryTrialsPanel";
import { GearShellsPanel } from "./GearShellsPanel";
import { Tooltip } from "./Tooltip";
import type { PlayerContext, PlayerGoal, ProgressionStage, RodEntry } from "../types";

interface AskProps {
  onAskAI: (prompt: string) => void;
}

interface ToolsProps extends AskProps {
  playerContext: PlayerContext;
  onChangePlayerContext: (ctx: PlayerContext) => void;
}

function SafeMedia({
  src,
  alt,
  className,
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#121D2D] via-[#0D1526] to-[#0B1220] text-[#78889F] text-xs px-4 text-center ${className}`}
      >
        <span>{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/* ---------------- 1. Rod Database View ---------------- */
export function RodsDatabaseView({ onAskAI }: AskProps) {
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<"All" | ProgressionStage>("All");
  const [sortBy, setSortBy] = useState<"luck" | "lureSpeed" | "resilience" | "priceNumeric">("luck");
  const [expandedId, setExpandedId] = useState<string | null>("black-fairy");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return RODS_DATA.filter((rod) => {
      if (stageFilter !== "All" && rod.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        rod.name.toLowerCase().includes(q) ||
        rod.location.toLowerCase().includes(q) ||
        rod.passive.toLowerCase().includes(q) ||
        rod.bestFor.join(" ").toLowerCase().includes(q) ||
        rod.recommendedEnchants.join(" ").toLowerCase().includes(q)
      );
    }).sort((a, b) =>
      sortBy === "priceNumeric"
        ? a.priceNumeric - b.priceNumeric
        : b[sortBy] - a[sortBy]
    );
  }, [search, stageFilter, sortBy]);

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#94A3B8] mb-1.5">
            {RODS_DATA.length} Verified Rods · Last checked {LAST_VERIFIED_DATE}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F0F4F8] tracking-tight">
            Rod Database
          </h1>
          <p className="text-sm text-[#94A3B8] mt-2 max-w-[62ch] leading-relaxed">
            Compare verified statistics, passives, pros/cons, requirements, and upgrade
            paths from Beginner starter rods through Endgame.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onAskAI("Which fishing rod should I target next based on my current progression profile?")
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium btn-primary rounded-lg whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <span>Ask Progression Advice</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </header>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between bg-[#0D1526]/85 border border-[#94A3B8]/14 rounded-xl p-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rods, locations, passives, or enchants..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/18 rounded-lg text-[#F0F4F8] placeholder-[#64748B] focus:border-[#4FD1C5] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1220] rounded-lg border border-[#94A3B8]/14">
            {(["All", "Beginner", "Early-Game", "Mid-Game", "Late-Game", "Endgame"] as const).map((stage) => (
              <button
                key={stage}
                type="button"
                onClick={() => setStageFilter(stage)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  stageFilter === stage
                    ? "bg-[#17273E] text-[#F0F4F8]"
                    : "text-[#94A3B8] hover:text-[#F0F4F8]"
                }`}
              >
                {stage}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as "luck" | "lureSpeed" | "resilience" | "priceNumeric"
              )
            }
            aria-label="Sort rods by stat"
            className="px-3 py-2 text-xs font-medium bg-[#0B1220] border border-[#94A3B8]/18 rounded-lg text-[#CBD5E1] focus:border-[#4FD1C5] focus:outline-none"
          >
            <option value="luck">Sort: Highest Luck</option>
            <option value="lureSpeed">Sort: Lure Speed</option>
            <option value="resilience">Sort: Resilience</option>
            <option value="priceNumeric">Sort: Lowest Cost</option>
          </select>
        </div>
      </div>

      {/* Rod List */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center rounded-xl bg-[#0D1526]/70 border border-[#94A3B8]/14">
          <p className="text-sm text-[#94A3B8] mb-4">
            No rods in the local table match "{search}". Ask the live AI guide to look up
            any rod across Fisch Wiki &amp; Fischipedia.
          </p>
          <button
            type="button"
            onClick={() =>
              onAskAI(
                `What are the current stats, passive abilities, and obtaining method for the ${search} in Roblox Fisch?`
              )
            }
            className="px-4 py-2 text-sm font-medium btn-primary rounded-lg"
          >
            Look Up "{search}" with AI Guide
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rod) => {
            const isOpen = expandedId === rod.id;
            const nextUpgrade = rod.nextUpgradeId
              ? RODS_DATA.find((r) => r.id === rod.nextUpgradeId)
              : undefined;
            return (
              <div
                key={rod.id}
                className="surface-panel rounded-xl overflow-hidden transition-colors hover:border-[#4FD1C5]/32"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : rod.id)}
                  className="w-full px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-left"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-[#78889F] mb-1">
                      {rod.stage}
                      <span aria-hidden="true"> · </span>
                      <span>{rod.location}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">{rod.priceLabel}</span>
                    </div>
                    <h2 className="font-display text-xl font-semibold text-[#F0F4F8]">
                      {rod.name}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 shrink-0">
                    <StatReadout label="Lure" value={rod.lureSpeedLabel} />
                    <StatReadout label="Luck" value={rod.luckLabel} />
                    <StatReadout
                      label="Control"
                      value={rod.control > 0 ? `+${rod.control}` : `${rod.control}`}
                    />
                    <StatReadout
                      label="Resil."
                      value={rod.resilience === -Infinity ? "-inf" : `${rod.resilience}%`}
                    />
                    <StatReadout label="Max Kg" value={rod.maxWeight} />
                    <span className="text-[#78889F] ml-1">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-4 border-t border-[#94A3B8]/12 grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-4">
                      <div>
                        <h3 className="text-xs font-medium text-[#A78BFA] mb-1.5">
                          Passive &amp; Special Abilities
                        </h3>
                        <p className="text-sm text-[#CBD5E1] leading-relaxed">
                          {rod.passive}
                        </p>
                      </div>

                      {rod.pools && (
                        <div className="text-sm text-[#94A3B8]">
                          <span className="font-medium text-[#F0F4F8]">Pool Access: </span>
                          {rod.pools}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-xs font-medium text-[#4FD1C5] mb-1">
                            Strengths
                          </div>
                          <ul className="list-disc pl-4 space-y-1 text-[#CBD5E1] marker:text-[#4FD1C5]">
                            {rod.pros.map((p, i) => (
                              <li key={i}>{p}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="text-xs font-medium text-[#F6C177] mb-1">
                            Trade-offs
                          </div>
                          <ul className="list-disc pl-4 space-y-1 text-[#94A3B8] marker:text-[#F6C177]">
                            {rod.cons.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-xs font-medium text-[#A78BFA] mb-1.5">
                          How to Obtain
                        </h3>
                        <ol className="list-decimal pl-5 space-y-1 text-sm text-[#CBD5E1] marker:text-[#4FD1C5] marker:font-mono">
                          {rod.obtaining.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>

                      {rod.note && (
                        <p className="text-xs text-[#94A3B8] italic">{rod.note}</p>
                      )}
                    </div>

                    <div className="space-y-4 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div>
                          <div className="text-xs text-[#78889F] mb-1">Requirement</div>
                          <div className="text-sm text-[#F0F4F8]">{rod.requirement}</div>
                        </div>
                        <div>
                          <div className="text-xs text-[#78889F] mb-1">
                            Best For
                          </div>
                          <div className="text-sm text-[#CBD5E1]">
                            {rod.bestFor.join(" · ")}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-[#78889F] mb-1">
                            Recommended Enchants
                          </div>
                          <div className="text-sm font-medium text-[#A78BFA]">
                            {rod.recommendedEnchants.join(" · ")}
                          </div>
                        </div>
                        {nextUpgrade && (
                          <div>
                            <div className="text-xs text-[#78889F] mb-1">
                              Typical Next Upgrade
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedId(nextUpgrade.id)}
                              className="text-sm text-[#4FD1C5] hover:text-[#81E6D9] transition-colors"
                            >
                              {nextUpgrade.name} ({nextUpgrade.priceLabel}) →
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            onAskAI(
                              `Give me a detailed current guide for the ${rod.name} in Roblox Fisch, including latest stats, exact obtaining steps, best bait, and best enchantments.`
                            )
                          }
                          className="px-3.5 py-2 text-xs font-medium btn-primary rounded-lg whitespace-nowrap"
                        >
                          Verify Live with AI Guide
                        </button>
                        <a
                          href={rod.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#A78BFA] transition-colors whitespace-nowrap"
                        >
                          <span>{rod.sourceLabel}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function StatReadout({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-left lg:text-right min-w-[58px]">
      <div className="text-[11px] text-[#78889F]">{label}</div>
      <div className="font-mono text-sm font-medium text-[#F0F4F8] tabular-nums">
        {value}
      </div>
    </div>
  );
}

/* ---------------- 2. Bestiary (Fish, Bait, Mutations, Totems, Gear & Shells, Skins) View ---------------- */
export function BestiaryDatabaseView({ onAskAI }: AskProps) {
  const [tab, setTab] = useState<"fish" | "bait" | "mutations" | "totems" | "gear" | "skins">("fish");
  const [search, setSearch] = useState("");
  const [rarity, setRarity] = useState<string>("All");
  const [skinCategory, setSkinCategory] = useState<string>("All");
  const [skinAvailability, setSkinAvailability] = useState<string>("All");
  const [showCrates, setShowCrates] = useState<boolean>(false);
  const [skinsLimit, setSkinsLimit] = useState<number>(48);

  const filteredFish = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FISH_DATA.filter((f) => {
      if (rarity !== "All" && f.rarity !== rarity) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.location.toLowerCase().includes(q) ||
        f.preferredBait.toLowerCase().includes(q) ||
        f.eventCondition.toLowerCase().includes(q)
      );
    });
  }, [search, rarity]);

  const filteredBait = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BAITS_DATA.filter((b) => {
      if (rarity !== "All" && b.rarity !== rarity) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.obtaining.toLowerCase().includes(q) ||
        b.bestFor.toLowerCase().includes(q)
      );
    });
  }, [search, rarity]);

  const filteredMutations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MUTATIONS_DATA.filter((m) => {
      if (rarity !== "All" && m.category !== rarity) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.source.toLowerCase().includes(q) ||
        m.note.toLowerCase().includes(q)
      );
    });
  }, [search, rarity]);

  const filteredTotems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TOTEMS_DATA.filter((t) => {
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.effect.toLowerCase().includes(q) ||
        t.bestUse.toLowerCase().includes(q)
      );
    });
  }, [search]);

  const filteredSkins = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SKINS_ARCHIVE_DATA.filter((s) => {
      if (skinCategory !== "All" && s.category !== skinCategory) return false;
      if (
        skinAvailability !== "All" &&
        !s.availability.toLowerCase().includes(skinAvailability.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.associatedItem.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.rarity.toLowerCase().includes(q) ||
        s.releaseOrEvent.toLowerCase().includes(q) ||
        s.obtainment.toLowerCase().includes(q)
      );
    });
  }, [search, skinCategory, skinAvailability]);

  const filteredCrates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SKIN_CRATES_DATA;
    return SKIN_CRATES_DATA.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.source.toLowerCase().includes(q) ||
        c.contents.some((item) => item.toLowerCase().includes(q))
    );
  }, [search]);

  const rarityOptions =
    tab === "fish"
      ? ["All", "Mythical", "Exotic", "Secret"]
      : tab === "bait"
      ? ["All", "Unusual", "Legendary", "Mythical", "Exotic"]
      : tab === "mutations"
      ? ["All", "Mutation", "Permanent Attribute"]
      : [];

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#94A3B8] mb-1.5">
            {tab === "skins"
              ? `${SKINS_ARCHIVE_META.totalCount} Skins & Cosmetics · ${SKIN_CRATES_DATA.length} Crates · Last checked ${SKINS_ARCHIVE_META.lastVerified}`
              : `Bestiary & Supplies · Last checked ${LAST_VERIFIED_DATE}`}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F0F4F8] tracking-tight">
            {tab === "fish"
              ? "Fish Database"
              : tab === "bait"
              ? "Bait Database"
              : tab === "mutations"
              ? "Mutations & Attributes"
              : tab === "totems"
              ? "Weather & Event Totems"
              : tab === "gear"
              ? "Gear, Shells & Companions"
              : "Skins & Cosmetics Archive"}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-2 max-w-[64ch] leading-relaxed">
            {tab === "skins"
              ? "Documented Rod Skins, Harpoon Gun Skins, Companion Skins, Bobbers, Boats, and Skin Crates. Rod Skins are purely cosmetic and never change base stats."
              : tab === "gear"
              ? "Gloves/gauntlets, diving & oxygen gear, utility tools, Calyra's blessed Shells, Companions, and core catching/economy systems."
              : "Spawn conditions, baits, multipliers, and weather triggers verified from Fischipedia."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 surface-panel rounded-lg self-start md:self-auto">
          {(
            [
              ["fish", "Fish"],
              ["bait", "Baits"],
              ["mutations", "Mutations"],
              ["totems", "Totems"],
              ["gear", "Gear & Shells"],
              ["skins", "Skins"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setRarity("All");
              }}
              className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === id
                  ? "bg-[#4FD1C5] text-[#06121A]"
                  : "text-[#94A3B8] hover:text-[#F0F4F8]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Search & Filter Bar (hidden on Gear tab which manages its own sub-filters) */}
      {tab !== "gear" && (
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[#0D1526]/85 border border-[#94A3B8]/14 rounded-xl p-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${tab}...`}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/18 rounded-lg text-[#F0F4F8] placeholder-[#64748B] focus:border-[#4FD1C5] focus:outline-none"
          />
        </div>
        {rarityOptions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1220] rounded-lg border border-[#94A3B8]/14">
            {rarityOptions.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRarity(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  rarity === r
                    ? "bg-[#17273E] text-[#F0F4F8]"
                    : "text-[#94A3B8] hover:text-[#F0F4F8]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>
      )}

      {tab === "gear" && <GearShellsPanel onAskAI={onAskAI} />}

      {tab === "fish" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFish.map((fish) => (
            <article
              key={fish.id}
              className="p-5 rounded-xl surface-interactive flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div>
                  <div className="text-xs text-[#78889F] mb-1">
                    {fish.rarity}
                    <span aria-hidden="true"> · </span>
                    <span>{fish.location}</span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#F0F4F8]">
                    {fish.name}
                  </h2>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pt-2 border-t border-[#94A3B8]/10">
                  <div>
                    <dt className="text-[#78889F]">Preferred Bait</dt>
                    <dd className="text-[#E2E8F0] font-medium mt-0.5">
                      {fish.preferredBait}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#78889F]">Trigger / Event</dt>
                    <dd className="text-[#E2E8F0] mt-0.5">{fish.eventCondition}</dd>
                  </div>
                  <div>
                    <dt className="text-[#78889F]">Weather</dt>
                    <dd className="text-[#E2E8F0] mt-0.5">{fish.weather}</dd>
                  </div>
                  <div>
                    <dt className="text-[#78889F]">Time / Season</dt>
                    <dd className="text-[#E2E8F0] mt-0.5">
                      {fish.time} · {fish.season}
                    </dd>
                  </div>
                </dl>

                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  {fish.mechanicNote}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#94A3B8]/10">
                <button
                  type="button"
                  onClick={() =>
                    onAskAI(
                      `How do I catch ${fish.name} in Roblox Fisch? Give me the best rod, bait, weather setup, and step-by-step landmarks.`
                    )
                  }
                  className="text-xs font-medium text-[#4FD1C5] hover:text-[#81E6D9] transition-colors whitespace-nowrap"
                >
                  Ask catching guide →
                </button>
                <a
                  href={fish.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#F0F4F8] transition-colors whitespace-nowrap"
                >
                  <span>{fish.sourceLabel}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === "bait" && (
        <div className="overflow-x-auto rounded-xl border border-[#94A3B8]/14 bg-[#0D1526]/90">
          <table className="w-full text-left border-collapse text-sm min-w-[780px]">
            <thead>
              <tr className="border-b border-[#94A3B8]/14 bg-[#121D2D]">
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Bait</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Pref. Luck</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Univ. Luck</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Resil.</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Lure</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">How to Obtain</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1] text-right">Guide</th>
              </tr>
            </thead>
            <tbody>
              {filteredBait.map((b) => (
                <tr
                  key={b.id}
                  className="border-b border-[#94A3B8]/10 last:border-0 hover:bg-[#152338]/50 transition-colors"
                >
                  <td className="px-4 py-3.5 align-top">
                    <div className="font-display font-semibold text-[#F0F4F8]">
                      {b.name}
                    </div>
                    <div className="text-xs text-[#78889F] mt-0.5">{b.rarity}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-[#A78BFA] align-top">
                    {b.preferredLuck}
                  </td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-[#CBD5E1] align-top">
                    {b.universalLuck}
                  </td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-[#CBD5E1] align-top">
                    {b.resilience}
                  </td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-[#CBD5E1] align-top">
                    {b.lureSpeed}
                  </td>
                  <td className="px-4 py-3.5 text-[#94A3B8] max-w-[280px] align-top">
                    <div>{b.obtaining}</div>
                    <div className="text-xs text-[#78889F] mt-1">{b.bestFor}</div>
                  </td>
                  <td className="px-4 py-3.5 text-right align-top whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        onAskAI(`How do I farm ${b.name} bait fast in Roblox Fisch?`)
                      }
                      className="text-xs font-medium text-[#4FD1C5] hover:text-[#81E6D9] transition-colors"
                    >
                      Ask →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "mutations" && (
        <div className="overflow-x-auto rounded-xl border border-[#94A3B8]/14 bg-[#0D1526]/90">
          <table className="w-full text-left border-collapse text-sm min-w-[720px]">
            <thead>
              <tr className="border-b border-[#94A3B8]/14 bg-[#121D2D]">
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Name</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Type</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Multiplier</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Source</th>
                <th className="px-4 py-3 font-medium text-[#CBD5E1]">Notes</th>
              </tr>
            </thead>
            <tbody>
              {filteredMutations.map((m) => (
                <tr
                  key={m.id}
                  className="border-b border-[#94A3B8]/10 last:border-0 hover:bg-[#152338]/50 transition-colors"
                >
                  <td className="px-4 py-3.5 font-display font-semibold text-[#F0F4F8]">
                    {m.name}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#94A3B8]">{m.category}</td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-[#A78BFA]">
                    {m.multiplier}
                  </td>
                  <td className="px-4 py-3.5 text-[#CBD5E1]">{m.source}</td>
                  <td className="px-4 py-3.5 text-[#94A3B8] text-xs">{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "totems" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTotems.map((t) => (
            <article
              key={t.id}
              className="p-5 rounded-xl surface-interactive flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-[#F0F4F8]">
                  {t.name}
                </h2>
                <p className="text-sm text-[#CBD5E1]">{t.effect}</p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  <span className="text-[#A78BFA] font-medium">Best use: </span>
                  {t.bestUse}
                </p>
              </div>
              <div className="pt-2 border-t border-[#94A3B8]/10 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() =>
                    onAskAI(`Where do I buy the ${t.name} in Roblox Fisch and when should I use it?`)
                  }
                  className="text-[#4FD1C5] hover:text-[#81E6D9]"
                >
                  Where to buy →
                </button>
                <a
                  href={t.sourceUrl}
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

      {tab === "skins" && (
        <div className="space-y-5">
          {/* Category & Availability Filters */}
          <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1220] rounded-lg border border-[#94A3B8]/14">
              {(
                [
                  "All",
                  "Rod Skin",
                  "Harpoon Gun Skin",
                  "Companion Skin",
                  "Bobber",
                  "Boat",
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSkinCategory(cat);
                    setSkinsLimit(48);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    skinCategory === cat
                      ? "bg-[#17273E] text-[#F0F4F8]"
                      : "text-[#94A3B8] hover:text-[#F0F4F8]"
                  }`}
                >
                  {cat === "All"
                    ? `All (${SKINS_ARCHIVE_META.totalCount})`
                    : `${cat} (${SKINS_ARCHIVE_META.countsByCategory[cat as keyof typeof SKINS_ARCHIVE_META.countsByCategory] ?? 0})`}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={skinAvailability}
                onChange={(e) => {
                  setSkinAvailability(e.target.value);
                  setSkinsLimit(48);
                }}
                aria-label="Filter skins by availability"
                className="px-3 py-2 text-xs font-medium bg-[#0B1220] border border-[#94A3B8]/18 rounded-lg text-[#CBD5E1] focus:border-[#4FD1C5] focus:outline-none"
              >
                <option value="All">All Availability</option>
                <option value="Crate / Shop">Crate / Shop</option>
                <option value="Limited / Event">Limited / Event</option>
                <option value="Code / Promo">Code / Promo</option>
                <option value="Unobtainable / Retired">Unobtainable / Retired</option>
                <option value="Verify Live">Verify Live</option>
              </select>

              <button
                type="button"
                onClick={() => setShowCrates((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#121D2D] border border-[#94A3B8]/22 rounded-lg text-[#A78BFA] hover:bg-[#17273E] transition-colors whitespace-nowrap"
              >
                <span>{showCrates ? "Hide" : "Show"} {SKIN_CRATES_DATA.length} Skin Crates</span>
                {showCrates ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Expandable Skin Crates Grid */}
          {showCrates && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 rounded-xl bg-[#0B1220]/80 border border-[#94A3B8]/16">
              {filteredCrates.map((crate) => (
                <article
                  key={crate.id}
                  className="p-4 rounded-lg bg-[#0D1526]/95 border border-[#94A3B8]/14 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="text-[11px] text-[#78889F]">
                      {crate.availability} · {crate.source}
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#F0F4F8]">
                      {crate.name}
                    </h3>
                    <div className="font-mono text-xs text-[#A78BFA]">{crate.cost}</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-xs text-[#94A3B8] marker:text-[#4FD1C5]">
                      {crate.contents.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-2 border-t border-[#94A3B8]/10 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        onAskAI(
                          `Tell me everything verified about the ${crate.name} in Roblox Fisch, including cost, drop pool, and duplicate refunds.`
                        )
                      }
                      className="text-[#4FD1C5] hover:text-[#81E6D9]"
                    >
                      Ask Crate Guide →
                    </button>
                    <a
                      href={crate.url}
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

          {/* Skins Count & Honesty Note */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#94A3B8]">
            <span>
              Showing {Math.min(skinsLimit, filteredSkins.length)} of {filteredSkins.length} matching entries ({SKINS_ARCHIVE_META.countsByVerification.Verified} Verified · {SKINS_ARCHIVE_META.countsByVerification.Partial} Partial)
            </span>
            <span>
              Image previews are not stored locally — check your in-game Equipment Bag or linked wiki page.
            </span>
          </div>

          {filteredSkins.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-[#0D1526]/70 border border-[#94A3B8]/14 text-sm text-[#94A3B8]">
              No skins match "{search}". Use "Search Full Bestiary with AI" below to check live Fisch Wiki.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#94A3B8]/14 bg-[#0D1526]/90">
              <table className="w-full text-left border-collapse text-sm min-w-[820px]">
                <thead>
                  <tr className="border-b border-[#94A3B8]/14 bg-[#121D2D]">
                    <th className="px-4 py-3 font-medium text-[#CBD5E1]">Skin / Cosmetic</th>
                    <th className="px-4 py-3 font-medium text-[#CBD5E1]">Category</th>
                    <th className="px-4 py-3 font-medium text-[#CBD5E1]">For Item / Rod</th>
                    <th className="px-4 py-3 font-medium text-[#CBD5E1]">Availability &amp; Event</th>
                    <th className="px-4 py-3 font-medium text-[#CBD5E1]">Obtainment</th>
                    <th className="px-4 py-3 font-medium text-[#CBD5E1] text-right">Status &amp; Guide</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSkins.slice(0, skinsLimit).map((skin) => (
                    <tr
                      key={skin.id}
                      className="border-b border-[#94A3B8]/10 last:border-0 hover:bg-[#152338]/50 transition-colors"
                    >
                      <td className="px-4 py-3 align-top">
                        <div className="font-display font-semibold text-[#F0F4F8]">
                          {skin.name}
                        </div>
                        <div className="text-[11px] text-[#78889F] mt-0.5">{skin.rarity}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#94A3B8] align-top whitespace-nowrap">
                        {skin.category}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#CBD5E1] align-top">
                        {skin.associatedItem}
                      </td>
                      <td className="px-4 py-3 text-xs align-top">
                        <div
                          className={
                            skin.availability === "Unobtainable / Retired"
                              ? "text-[#F87171] font-medium"
                              : skin.availability === "Limited / Event"
                              ? "text-[#F6C177] font-medium"
                              : skin.availability === "Code / Promo"
                              ? "text-[#A78BFA] font-medium"
                              : "text-[#CBD5E1]"
                          }
                        >
                          {skin.availability}
                        </div>
                        <div className="text-[11px] text-[#78889F] mt-0.5">
                          {skin.releaseOrEvent}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#94A3B8] max-w-[260px] align-top">
                        {skin.obtainment}
                      </td>
                      <td className="px-4 py-3 text-right align-top whitespace-nowrap space-y-1">
                        <div
                          className={`text-[11px] font-medium ${
                            skin.verification === "Verified"
                              ? "text-[#4FD1C5]"
                              : "text-[#F6C177]"
                          }`}
                        >
                          {skin.verification}
                        </div>
                        <div className="flex items-center justify-end gap-2.5 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              onAskAI(
                                `Tell me what is verified about the "${skin.name}" (${skin.category}) in Roblox Fisch: associated item, availability, obtainment, and whether it changes any stats.`
                              )
                            }
                            className="text-[#4FD1C5] hover:text-[#81E6D9]"
                          >
                            Ask →
                          </button>
                          <a
                            href={skin.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[#94A3B8] hover:text-[#F0F4F8]"
                          >
                            <span>Wiki</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filteredSkins.length > skinsLimit && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setSkinsLimit((prev) => prev + 60)}
                className="px-5 py-2 text-xs font-medium text-[#F0F4F8] bg-[#121D2D] border border-[#94A3B8]/22 rounded-lg hover:bg-[#17273E] transition-colors"
              >
                Show {Math.min(60, filteredSkins.length - skinsLimit)} More Skins ({filteredSkins.length - skinsLimit} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      <div className="p-5 rounded-xl bg-[#0D1526]/70 border border-[#94A3B8]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-sm text-[#94A3B8]">
          Need a catch, mutation, material, or event not listed in this quick table?
        </div>
        <button
          type="button"
          onClick={() =>
            onAskAI(
              search.trim()
                ? `Tell me everything verified about ${search.trim()} in Roblox Fisch.`
                : "What are the rarest Exotic or Secret fish and their preferred baits in Roblox Fisch right now?"
            )
          }
          className="px-4 py-2 text-xs font-medium btn-primary rounded-lg whitespace-nowrap shrink-0"
        >
          Search Full Bestiary with AI
        </button>
      </div>
    </section>
  );
}

/* ---------------- 3. Locations, Quests, Mastery & Money/XP View ---------------- */
export function LocationsAndQuestsView({ onAskAI }: AskProps) {
  const [section, setSection] = useState<"locations" | "quests" | "mastery" | "farming">("locations");
  const [farmFocus, setFarmFocus] = useState<"All" | "Money" | "XP">("All");

  const spots = useMemo(
    () =>
      FARMING_SPOTS_DATA.filter(
        (s) => farmFocus === "All" || s.focus === farmFocus
      ),
    [farmFocus]
  );

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#94A3B8] mb-1.5">
            {section === "mastery"
              ? "Mastery Quests, Special Trials & Fragments · Verified " + LAST_VERIFIED_DATE
              : "Exploration & Progression · Last checked " + LAST_VERIFIED_DATE}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F0F4F8] tracking-tight">
            {section === "locations"
              ? "Location Explorer"
              : section === "quests"
              ? "Quest Assistant"
              : section === "mastery"
              ? "Mastery & Trials"
              : "Money & XP Spots"}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-2 max-w-[64ch] leading-relaxed">
            {section === "mastery"
              ? "Complete walkthroughs for the Terminus Challenge, Halibut Harpoon mastery, fragment merging sequences, and all 32 tracked rod masteries with transparent source notes."
              : "Landmark-based directions, NPC guides, boss preparation, and verified money/XP progression routes without invented hourly numbers."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 surface-panel rounded-lg self-start md:self-auto">
          {(
            [
              ["locations", "Locations"],
              ["quests", "Quests & Bosses"],
              ["mastery", "Mastery & Trials"],
              ["farming", "Money & XP"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                section === id
                  ? "bg-[#4FD1C5] text-[#06121A]"
                  : "text-[#94A3B8] hover:text-[#F0F4F8]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {section === "locations" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {LOCATIONS_DATA.map((loc) => (
            <article
              key={loc.id}
              className="rounded-xl surface-interactive overflow-hidden flex flex-col"
            >
              {loc.image && (
                <div className="relative h-48 overflow-hidden">
                  <SafeMedia
                    src={loc.image}
                    alt={loc.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1526] via-[#0D1526]/35 to-transparent" />
                </div>
              )}

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-[#78889F] mb-1">{loc.region}</div>
                    <h2 className="font-display text-2xl font-semibold text-[#F0F4F8]">
                      {loc.name}
                    </h2>
                  </div>

                  <p className="text-sm text-[#CBD5E1] leading-relaxed">
                    <span className="font-medium text-[#A78BFA]">How to reach: </span>
                    {loc.access}
                  </p>

                  <div>
                    <div className="text-xs text-[#78889F] mb-1">Key Landmarks</div>
                    <ul className="space-y-1 text-sm text-[#94A3B8] list-disc pl-5 marker:text-[#4FD1C5]">
                      {loc.landmarks.map((lm, i) => (
                        <li key={i}>{lm}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="text-xs text-[#94A3B8] pt-2 border-t border-[#94A3B8]/10">
                    <span className="text-[#78889F]">NPCs: </span>
                    {loc.npcs.join(", ")}
                    <span aria-hidden="true"> · </span>
                    <span className="text-[#78889F]">Notable: </span>
                    {loc.notableItems.join(" · ")}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAI(
                        `Give me landmark-based step-by-step directions to explore ${loc.name} in Roblox Fisch, including key NPCs, secrets, and what to bring.`
                      )
                    }
                    className="px-3.5 py-2 text-xs font-medium btn-primary rounded-lg whitespace-nowrap"
                  >
                    Ask Directions Inside
                  </button>
                  <a
                    href={loc.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#A78BFA] transition-colors whitespace-nowrap"
                  >
                    <span>{loc.sourceLabel}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {section === "quests" && (
        <div className="space-y-4">
          {QUESTS_DATA.map((q) => (
            <article
              key={q.id}
              className="p-6 rounded-xl bg-[#0D1526]/90 border border-[#94A3B8]/14 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#78889F] mb-1">
                    {q.category}
                    <span aria-hidden="true"> · </span>
                    <span>{q.location}</span>
                    <span aria-hidden="true"> · </span>
                    <span>NPC: {q.npc}</span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#F0F4F8]">
                    {q.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAskAI(
                      `I need help with "${q.title}" in Roblox Fisch. Verify the latest steps, exact requirements, landmarks, and troubleshoot any stuck prompts.`
                    )
                  }
                  className="px-3.5 py-2 text-xs font-medium btn-primary rounded-lg whitespace-nowrap shrink-0 self-start"
                >
                  Get Stuck Help
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-3 border-t border-[#94A3B8]/12">
                <div>
                  <h3 className="text-xs font-medium text-[#A78BFA] mb-2">
                    Step-by-Step Walkthrough
                  </h3>
                  <ol className="list-decimal pl-5 space-y-1.5 text-sm text-[#CBD5E1] marker:text-[#4FD1C5] marker:font-mono">
                    {q.steps.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ol>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-medium text-[#A78BFA] mb-1.5">
                      Prerequisites
                    </h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-[#CBD5E1] marker:text-[#94A3B8]">
                      {q.prerequisites.map((p, idx) => (
                        <li key={idx}>{p}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-medium text-[#78889F] mb-1">Reward</h3>
                    <p className="text-sm text-[#F0F4F8]">{q.rewards}</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#121D2D] border border-[#94A3B8]/14">
                    <div className="text-xs font-medium text-[#F6C177] mb-1">
                      If it isn't working
                    </div>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">
                      {q.troubleshooting}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {section === "mastery" && <MasteryTrialsPanel onAskAI={onAskAI} />}

      {section === "farming" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0D1526] border border-[#94A3B8]/16 rounded-lg">
              {(["All", "Money", "XP"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFarmFocus(f)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    farmFocus === f
                      ? "bg-[#17273E] text-[#F0F4F8]"
                      : "text-[#94A3B8] hover:text-[#F0F4F8]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAI(
                  "Based on my current progression profile (level, rod, currency, and unlocks), what is the smartest money and XP farming spot for me right now?"
                )
              }
              className="px-4 py-2 text-xs font-medium btn-primary rounded-lg whitespace-nowrap"
            >
              Personalize Farming Plan
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {spots.map((spot) => (
              <article
                key={spot.id}
                className="p-5 rounded-xl surface-interactive flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="text-xs text-[#78889F]">
                    {spot.stage}
                    <span aria-hidden="true"> · </span>
                    <span className="text-[#A78BFA] font-medium">{spot.focus}</span>
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#F0F4F8]">
                    {spot.location}
                  </h2>
                  <p className="text-xs text-[#CBD5E1]">
                    <span className="text-[#78889F]">Target: </span>
                    {spot.target}
                  </p>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    <span className="text-[#78889F]">Requirements: </span>
                    {spot.requirements}
                  </p>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    <span className="text-[#F6C177]">Limitations: </span>
                    {spot.limitations}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#94A3B8]/10 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#94A3B8] truncate">
                    Setup: {spot.recommendedSetup}
                  </span>
                  <a
                    href={spot.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#A78BFA] shrink-0"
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
    </section>
  );
}

/* ---------------- 4. Tools (Progression Planner + Rod Comparison + Enchant Advisor) ---------------- */
export function ToolsView({
  onAskAI,
  playerContext,
  onChangePlayerContext,
}: ToolsProps) {
  const [rodAId, setRodAId] = useState<string>("black-fairy");
  const [rodBId, setRodBId] = useState<string>("ethereal-prism");

  const [enchantRodId, setEnchantRodId] = useState<string>("black-fairy");
  const [currentEnchant, setCurrentEnchant] = useState<string>(
    playerContext.currentEnchant ?? ""
  );
  const [goal, setGoal] = useState<PlayerGoal>("Boss Fights");
  const [ecoView, setEcoView] = useState<"enchants" | "relics">("enchants");
  const [ecoCategory, setEcoCategory] = useState<"All" | EnchantSystemCategory>("All");
  const [ecoSearch, setEcoSearch] = useState<string>("");
  const [showEcosystem, setShowEcosystem] = useState<boolean>(false);
  const [ecoLimit, setEcoLimit] = useState<number>(24);

  // Smart Rod Progression Planner calculation
  const parsedLevel = Math.max(1, Number((playerContext.level || "1").replace(/[^0-9]/g, "")) || 1);
  const parsedCash = Math.max(0, Number((playerContext.currency || "0").replace(/[^0-9]/g, "")) || 0);
  const plannerGoal = (playerContext.goal || "All-Round") as PlayerGoal;
  const ownedSet = useMemo(() => {
    const set = new Set((playerContext.ownedRods ?? []).map((r) => r.toLowerCase()));
    if (playerContext.rod.trim()) set.add(playerContext.rod.trim().toLowerCase());
    return set;
  }, [playerContext.ownedRods, playerContext.rod]);

  const planner = useMemo(() => {
    const unowned = RODS_DATA.filter(
      (r) =>
        !ownedSet.has(r.name.toLowerCase()) &&
        r.id !== "flimsy-rod" &&
        !/unobtainable/i.test(r.requirement) &&
        !/unobtainable/i.test(r.priceLabel)
    );

    const scoreRod = (r: RodEntry) => {
      const lureBonus = Math.min(r.lureSpeed, 100) * 0.8 + Math.max(r.lureSpeed - 100, 0) * 0.1;
      const weightScore =
        r.maxWeightNumeric === Infinity
          ? 120
          : Math.min(Math.log10(r.maxWeightNumeric + 1) * 18, 95);
      const goalBonus = r.bestFor.includes(plannerGoal) ? 45 : 0;
      const clampedRes = r.resilience === -Infinity ? -120 : Math.max(r.resilience, -120);
      return lureBonus + r.luck * 0.65 + r.control * 140 + clampedRes * 0.9 + weightScore + goalBonus;
    };

    const allowedStages = new Set<string>(["Beginner", "Early-Game"]);
    if (parsedCash >= 25000 || parsedLevel >= 20) allowedStages.add("Mid-Game");
    if (parsedCash >= 250000 || parsedLevel >= 120) allowedStages.add("Late-Game");
    if (parsedCash >= 2000000 || parsedLevel >= 400) allowedStages.add("Endgame");

    const isReadyNow = (r: RodEntry) => {
      if (!allowedStages.has(r.stage)) return false;
      if (parsedLevel < r.levelReq) return false;
      if (r.priceNumeric > 0 && parsedCash < r.priceNumeric) return false;
      if (r.stage === "Endgame" && r.priceNumeric === 0 && parsedLevel < 500) return false;
      return true;
    };

    const achievable = unowned.filter(isReadyNow).sort((a, b) => scoreRod(b) - scoreRod(a));

    const stretch = unowned
      .filter((r) => !isReadyNow(r))
      .sort((a, b) => {
        const aGap = Math.max(0, a.priceNumeric - parsedCash) / 50000 + Math.max(0, a.levelReq - parsedLevel) / 10;
        const bGap = Math.max(0, b.priceNumeric - parsedCash) / 50000 + Math.max(0, b.levelReq - parsedLevel) / 10;
        return aGap - bGap;
      });

    const primary = achievable[0] ?? stretch[0] ?? RODS_DATA[1];
    const alternatives = (achievable.length > 1 ? achievable.slice(1, 3) : stretch.slice(1, 3)).filter(
      (r) => r.id !== primary.id
    );
    const nextAfter = primary.nextUpgradeId
      ? RODS_DATA.find((r) => r.id === primary.nextUpgradeId)
      : stretch.find((r) => r.id !== primary.id);

    const cashGap = Math.max(0, primary.priceNumeric - parsedCash);
    const lvlGap = Math.max(0, primary.levelReq - parsedLevel);

    return { primary, alternatives, nextAfter, cashGap, lvlGap, isReadyNow: cashGap === 0 && lvlGap === 0 };
  }, [ownedSet, parsedCash, parsedLevel, plannerGoal]);

  const rodA = RODS_DATA.find((r) => r.id === rodAId) ?? RODS_DATA[0];
  const rodB = RODS_DATA.find((r) => r.id === rodBId) ?? RODS_DATA[1];
  const targetRod = RODS_DATA.find((r) => r.id === enchantRodId) ?? RODS_DATA[0];

  const matchingEnchants = useMemo(() => {
    const goalKey = goal === "Bestiary" ? "Rare Hunting" : goal;
    return [...ENCHANTMENTS_DATA].sort((a, b) => {
      const aMatch =
        (a.bestGoals.includes(goalKey) ? 2 : 0) +
        (a.idealRods.includes(targetRod.name) ? 2 : 0);
      const bMatch =
        (b.bestGoals.includes(goalKey) ? 2 : 0) +
        (b.idealRods.includes(targetRod.name) ? 2 : 0);
      return bMatch - aMatch;
    });
  }, [goal, targetRod.name]);

  const currentEnchantObj = ENCHANTMENTS_DATA.find(
    (e) => e.name.toLowerCase() === currentEnchant.trim().toLowerCase()
  );
  const topEnchant = matchingEnchants[0];
  const alreadyOptimal =
    currentEnchantObj &&
    (currentEnchantObj.id === topEnchant?.id ||
      (currentEnchantObj.bestGoals.includes(goal === "Bestiary" ? "Rare Hunting" : goal) &&
        currentEnchantObj.idealRods.includes(targetRod.name)));

  const filteredFullEnchants = useMemo(() => {
    const q = ecoSearch.trim().toLowerCase();
    return FULL_ENCHANTMENTS_DATA.filter((e) => {
      if (ecoCategory !== "All" && e.category !== ecoCategory) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.relicName.toLowerCase().includes(q) ||
        e.effect.toLowerCase().includes(q) ||
        e.slot.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    });
  }, [ecoCategory, ecoSearch]);

  const filteredRelics = useMemo(() => {
    const q = ecoSearch.trim().toLowerCase();
    if (!q) return RELICS_ECOSYSTEM_DATA;
    return RELICS_ECOSYSTEM_DATA.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.relicType.toLowerCase().includes(q) ||
        r.slotApplied.toLowerCase().includes(q) ||
        r.obtainment.toLowerCase().includes(q) ||
        r.possibleEnchants.some((p) => p.toLowerCase().includes(q))
    );
  }, [ecoSearch]);

  const rows: Array<{
    label: string;
    aVal: string;
    bVal: string;
    aPct: number;
    bPct: number;
    winner: "A" | "B" | "tie";
  }> = [
    {
      label: "Lure Speed",
      aVal: rodA.lureSpeedLabel,
      bVal: rodB.lureSpeedLabel,
      aPct: Math.max(4, Math.min(100, Math.round((Math.max(rodA.lureSpeed, 0) / Math.max(rodA.lureSpeed, rodB.lureSpeed, 1)) * 100))),
      bPct: Math.max(4, Math.min(100, Math.round((Math.max(rodB.lureSpeed, 0) / Math.max(rodA.lureSpeed, rodB.lureSpeed, 1)) * 100))),
      winner: rodA.lureSpeed > rodB.lureSpeed ? "A" : rodB.lureSpeed > rodA.lureSpeed ? "B" : "tie",
    },
    {
      label: "Luck",
      aVal: rodA.luckLabel,
      bVal: rodB.luckLabel,
      aPct: Math.max(4, Math.min(100, Math.round((Math.max(rodA.luck, 0) / Math.max(rodA.luck, rodB.luck, 1)) * 100))),
      bPct: Math.max(4, Math.min(100, Math.round((Math.max(rodB.luck, 0) / Math.max(rodA.luck, rodB.luck, 1)) * 100))),
      winner: rodA.luck > rodB.luck ? "A" : rodB.luck > rodA.luck ? "B" : "tie",
    },
    {
      label: "Control",
      aVal: rodA.control > 0 ? `+${rodA.control}` : `${rodA.control}`,
      bVal: rodB.control > 0 ? `+${rodB.control}` : `${rodB.control}`,
      aPct: Math.max(4, Math.min(100, Math.round(((rodA.control + 0.5) / Math.max(rodA.control + 0.5, rodB.control + 0.5, 0.5)) * 100))),
      bPct: Math.max(4, Math.min(100, Math.round(((rodB.control + 0.5) / Math.max(rodA.control + 0.5, rodB.control + 0.5, 0.5)) * 100))),
      winner: rodA.control > rodB.control ? "A" : rodB.control > rodA.control ? "B" : "tie",
    },
    {
      label: "Resilience",
      aVal: rodA.resilience === -Infinity ? "-inf" : `${rodA.resilience}%`,
      bVal: rodB.resilience === -Infinity ? "-inf" : `${rodB.resilience}%`,
      aPct: rodA.resilience === -Infinity ? 4 : Math.max(4, Math.min(100, Math.round(((rodA.resilience + 100) / Math.max((rodA.resilience === -Infinity ? -100 : rodA.resilience) + 100, (rodB.resilience === -Infinity ? -100 : rodB.resilience) + 100, 1)) * 100))),
      bPct: rodB.resilience === -Infinity ? 4 : Math.max(4, Math.min(100, Math.round(((rodB.resilience + 100) / Math.max((rodA.resilience === -Infinity ? -100 : rodA.resilience) + 100, (rodB.resilience === -Infinity ? -100 : rodB.resilience) + 100, 1)) * 100))),
      winner: rodA.resilience > rodB.resilience ? "A" : rodB.resilience > rodA.resilience ? "B" : "tie",
    },
    {
      label: "Max Weight",
      aVal: rodA.maxWeight,
      bVal: rodB.maxWeight,
      aPct: rodA.maxWeightNumeric === Infinity ? 100 : rodB.maxWeightNumeric === Infinity ? 28 : Math.max(6, Math.min(100, Math.round((rodA.maxWeightNumeric / Math.max(rodA.maxWeightNumeric, rodB.maxWeightNumeric, 1)) * 100))),
      bPct: rodB.maxWeightNumeric === Infinity ? 100 : rodA.maxWeightNumeric === Infinity ? 28 : Math.max(6, Math.min(100, Math.round((rodB.maxWeightNumeric / Math.max(rodA.maxWeightNumeric, rodB.maxWeightNumeric, 1)) * 100))),
      winner:
        rodA.maxWeightNumeric > rodB.maxWeightNumeric
          ? "A"
          : rodB.maxWeightNumeric > rodA.maxWeightNumeric
          ? "B"
          : "tie",
    },
  ];

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* 1. Smart Rod Progression Planner */}
      <div className="space-y-6">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#94A3B8] mb-1.5">
              Personalized Planner · Last checked {LAST_VERIFIED_DATE}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F0F4F8] tracking-tight">
              Smart Rod Progression Planner
            </h1>
            <p className="text-sm text-[#94A3B8] mt-2 max-w-[62ch]">
              Enter your level, currency, and goal to see the smartest realistically
              achievable upgrade—not just the most expensive endgame rod.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAI(
                `I am Level ${parsedLevel} with ${parsedCash.toLocaleString()} C$, equipped with ${
                  playerContext.rod || "starter gear"
                }, and my goal is ${plannerGoal}. Confirm my best next rod upgrade (starting with ${
                  planner.primary.name
                }), prerequisites, pros/cons, alternatives, and what to farm next.`
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium btn-primary rounded-lg whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Verify Custom Plan with AI</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </header>

        <div className="bg-[#0D1526]/90 border border-[#94A3B8]/14 rounded-xl p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Your Level</label>
              <input
                type="number"
                min={1}
                value={playerContext.level}
                onChange={(e) =>
                  onChangePlayerContext({ ...playerContext, level: e.target.value })
                }
                placeholder="e.g., 85"
                className="w-full px-3.5 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/20 rounded-lg text-[#F0F4F8] font-mono tabular-nums focus:border-[#4FD1C5] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Currency (C$)</label>
              <input
                type="number"
                min={0}
                value={playerContext.currency ?? ""}
                onChange={(e) =>
                  onChangePlayerContext({ ...playerContext, currency: e.target.value })
                }
                placeholder="e.g., 160000"
                className="w-full px-3.5 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/20 rounded-lg text-[#F0F4F8] font-mono tabular-nums focus:border-[#4FD1C5] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Equipped Rod</label>
              <select
                value={playerContext.rod}
                onChange={(e) =>
                  onChangePlayerContext({ ...playerContext, rod: e.target.value })
                }
                className="w-full px-3.5 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/20 rounded-lg text-[#F0F4F8] focus:border-[#4FD1C5] focus:outline-none"
              >
                <option value="">Select current rod...</option>
                {RODS_DATA.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Primary Goal</label>
              <select
                value={playerContext.goal || "All-Round"}
                onChange={(e) =>
                  onChangePlayerContext({
                    ...playerContext,
                    goal: e.target.value as PlayerGoal,
                  })
                }
                className="w-full px-3.5 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/20 rounded-lg text-[#F0F4F8] focus:border-[#4FD1C5] focus:outline-none"
              >
                {(
                  ["All-Round", "Money", "Leveling", "Rare Hunting", "Boss Fights", "Bestiary"] as const
                ).map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-[#94A3B8]/12 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <div className="text-xs text-[#78889F]">
                {planner.isReadyNow ? "Recommended Next Upgrade (Achievable Now)" : "Closest Realistic Target"}
                <span aria-hidden="true"> · </span>
                <span>{planner.primary.stage}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">{planner.primary.priceLabel}</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#F0F4F8]">
                {planner.primary.name}
              </h2>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                {planner.primary.passive}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-sm">
                <div>
                  <div className="text-xs text-[#4FD1C5] font-medium mb-1">
                    Why it's recommended
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[#CBD5E1] marker:text-[#4FD1C5]">
                    {planner.primary.pros.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-xs text-[#F6C177] font-medium mb-1">
                    Keep in mind
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[#94A3B8] marker:text-[#F6C177]">
                    {planner.primary.cons.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="space-y-3 text-sm bg-[#121D2D]/80 border border-[#94A3B8]/12 rounded-xl p-4">
              <div>
                <div className="text-xs text-[#78889F]">Prerequisites</div>
                <div className="text-[#F0F4F8] mt-0.5">{planner.primary.requirement}</div>
                {(planner.cashGap > 0 || planner.lvlGap > 0) && (
                  <div className="text-xs text-[#F6C177] mt-1 font-mono tabular-nums">
                    Gap:{" "}
                    {planner.cashGap > 0 ? `+${planner.cashGap.toLocaleString()} C$` : ""}
                    {planner.cashGap > 0 && planner.lvlGap > 0 ? " · " : ""}
                    {planner.lvlGap > 0 ? `+${planner.lvlGap} levels` : ""}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs text-[#78889F]">Location</div>
                <div className="text-[#CBD5E1] mt-0.5">{planner.primary.location}</div>
              </div>

              {planner.alternatives.length > 0 && (
                <div>
                  <div className="text-xs text-[#78889F]">Alternatives</div>
                  <div className="text-[#CBD5E1] mt-0.5">
                    {planner.alternatives.map((a) => a.name).join(" · ")}
                  </div>
                </div>
              )}

              {planner.nextAfter && (
                <div>
                  <div className="text-xs text-[#78889F]">Upgrade After This</div>
                  <div className="text-[#A78BFA] font-medium mt-0.5">
                    {planner.nextAfter.name} ({planner.nextAfter.priceLabel})
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Side-by-Side Rod Comparison */}
      <div className="space-y-6 pt-4 border-t border-[#94A3B8]/12">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F0F4F8] tracking-tight">
              Rod Comparison
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1.5 max-w-[60ch]">
              Place two Fisch rods side by side to compare exact stats, passives,
              strengths, trade-offs, and unlock requirements.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAI(
                `Compare the ${rodA.name} and the ${rodB.name} in Roblox Fisch using the latest Fischipedia stats. Which one is better for money, boss fights, mutations, and progression?`
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium btn-primary rounded-lg whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Deep-Compare with AI Guide</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </header>

        <div className="bg-[#0D1526]/90 border border-[#94A3B8]/14 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">First Rod</label>
              <select
                value={rodAId}
                onChange={(e) => setRodAId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0B1220] border border-[#94A3B8]/22 rounded-lg text-[#F0F4F8] focus:border-[#4FD1C5] focus:outline-none"
              >
                {RODS_DATA.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.stage})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Second Rod</label>
              <select
                value={rodBId}
                onChange={(e) => setRodBId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0B1220] border border-[#94A3B8]/22 rounded-lg text-[#F0F4F8] focus:border-[#4FD1C5] focus:outline-none"
              >
                {RODS_DATA.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.stage})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#94A3B8]/16">
                  <th className="py-2.5 pr-4 font-medium text-[#94A3B8]">Stat</th>
                  <th className="py-2.5 px-4 font-display font-semibold text-[#F0F4F8]">
                    {rodA.name}
                  </th>
                  <th className="py-2.5 pl-4 font-display font-semibold text-[#F0F4F8]">
                    {rodB.name}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-b border-[#94A3B8]/10">
                    <td className="py-3 pr-4 text-[#94A3B8] align-middle">{row.label}</td>
                    <td className="py-3 px-4 font-mono tabular-nums align-middle">
                      <div
                        className={
                          row.winner === "A" ? "text-[#A78BFA] font-medium" : "text-[#CBD5E1]"
                        }
                      >
                        {row.aVal}
                        {row.winner === "A" ? " · Higher" : ""}
                      </div>
                      <div className="mt-1.5 h-1 w-full max-w-[180px] rounded-full bg-[#94A3B8]/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full animate-bar-grow ${
                            row.winner === "A" ? "bg-[#A78BFA]" : "bg-[#4FD1C5]/55"
                          }`}
                          style={{ width: `${row.aPct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3 pl-4 font-mono tabular-nums align-middle">
                      <div
                        className={
                          row.winner === "B" ? "text-[#A78BFA] font-medium" : "text-[#CBD5E1]"
                        }
                      >
                        {row.bVal}
                        {row.winner === "B" ? " · Higher" : ""}
                      </div>
                      <div className="mt-1.5 h-1 w-full max-w-[180px] rounded-full bg-[#94A3B8]/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full animate-bar-grow ${
                            row.winner === "B" ? "bg-[#A78BFA]" : "bg-[#4FD1C5]/55"
                          }`}
                          style={{ width: `${row.bPct}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="border-b border-[#94A3B8]/10">
                  <td className="py-3 pr-4 text-[#94A3B8] align-top">Passive</td>
                  <td className="py-3 px-4 text-xs leading-relaxed text-[#CBD5E1] align-top max-w-[340px]">
                    {rodA.passive}
                  </td>
                  <td className="py-3 pl-4 text-xs leading-relaxed text-[#CBD5E1] align-top max-w-[340px]">
                    {rodB.passive}
                  </td>
                </tr>
                <tr className="border-b border-[#94A3B8]/10">
                  <td className="py-3 pr-4 text-[#94A3B8] align-top">Best Enchants</td>
                  <td className="py-3 px-4 text-xs text-[#A78BFA]">
                    {rodA.recommendedEnchants.join(" · ")}
                  </td>
                  <td className="py-3 pl-4 text-xs text-[#A78BFA]">
                    {rodB.recommendedEnchants.join(" · ")}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#94A3B8]">Unlock / Cost</td>
                  <td className="py-3 px-4 text-xs text-[#CBD5E1]">
                    {rodA.priceLabel} · {rodA.requirement}
                  </td>
                  <td className="py-3 pl-4 text-xs text-[#CBD5E1]">
                    {rodB.priceLabel} · {rodB.requirement}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 3. Enchantment Advisor */}
      <div className="space-y-6 pt-4 border-t border-[#94A3B8]/12">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F0F4F8] tracking-tight">
              Enchantment Advisor
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1.5 max-w-[60ch]">
              Checks rod compatibility, your current enchantment (so you don't waste
              relics), advantages, and trade-offs.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAI(
                `What is the best enchantment (including regular, Exalted, or dual enchants if applicable) for my ${targetRod.name}${
                  currentEnchant ? ` which currently has ${currentEnchant}` : ""
                } when my goal is ${goal} in Roblox Fisch? Should I re-roll or keep it?`
              )
            }
            className="px-4 py-2 text-xs font-medium btn-primary rounded-lg whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            Check Exalted &amp; Latest Enchants
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end bg-[#0D1526]/85 border border-[#94A3B8]/14 rounded-xl p-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">Your Rod</label>
            <select
              value={enchantRodId}
              onChange={(e) => setEnchantRodId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/20 rounded-lg text-[#F0F4F8] focus:border-[#4FD1C5] focus:outline-none"
            >
              {RODS_DATA.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">
              Current Enchantment (optional)
            </label>
            <select
              value={currentEnchant}
              onChange={(e) => setCurrentEnchant(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/20 rounded-lg text-[#F0F4F8] focus:border-[#4FD1C5] focus:outline-none"
            >
              <option value="">None / Unenchanted</option>
              {ENCHANTMENTS_DATA.map((e) => (
                <option key={e.id} value={e.name}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">Main Activity</label>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as PlayerGoal)}
              className="w-full px-3.5 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/20 rounded-lg text-[#F0F4F8] focus:border-[#4FD1C5] focus:outline-none"
            >
              {(["Money", "Leveling", "Rare Hunting", "Boss Fights", "All-Round"] as const).map(
                (g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        {currentEnchantObj && (
          <div className="p-4 rounded-xl bg-[#121D2D] border border-[#94A3B8]/18 text-sm text-[#CBD5E1]">
            {alreadyOptimal ? (
              <span>
                <strong className="text-[#4FD1C5]">Keep {currentEnchantObj.name}:</strong>{" "}
                It already pairs very strongly with {targetRod.name} for {goal}. Save your
                relics unless hunting a specialized Exalted enchant.
              </span>
            ) : (
              <span>
                <strong className="text-[#F6C177]">Consider rolling:</strong>{" "}
                {currentEnchantObj.name} ({currentEnchantObj.effect}) is decent, but{" "}
                <strong className="text-[#F0F4F8]">{topEnchant.name}</strong> aligns better
                with {targetRod.name} for {goal}.
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {matchingEnchants.map((ench, idx) => {
            const goalKey = goal === "Bestiary" ? "Rare Hunting" : goal;
            const isTop =
              idx === 0 ||
              (ench.bestGoals.includes(goalKey) &&
                ench.idealRods.includes(targetRod.name));
            return (
              <article
                key={ench.id}
                className={`p-5 rounded-xl border flex flex-col justify-between gap-3 ${
                  isTop
                    ? "bg-[#121D2D] border-[#4FD1C5]/40"
                    : "bg-[#0D1526]/85 border-[#94A3B8]/14"
                }`}
              >
                <div className="space-y-2">
                  <div className="text-xs text-[#78889F]">
                    {isTop ? "Strong Match" : "Alternative"}
                    <span aria-hidden="true"> · </span>
                    <span>{ench.bestGoals.slice(0, 2).join(", ")}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F0F4F8]">
                    {ench.name}
                  </h3>
                  <div className="font-mono text-xs text-[#A78BFA] tabular-nums">
                    {ench.effect}
                  </div>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    {ench.reasoning}
                  </p>
                  <div className="text-xs text-[#CBD5E1] space-y-1 pt-1">
                    <div>
                      <span className="text-[#4FD1C5]">+ </span>
                      {ench.pros}
                    </div>
                    <div className="text-[#94A3B8]">
                      <span className="text-[#F6C177]">− </span>
                      {ench.cons}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#94A3B8]/10 flex items-center justify-between text-xs">
                  <span className="text-[#78889F]">
                    Ideal: {ench.idealRods.slice(0, 2).join(", ")}
                  </span>
                  <a
                    href={ench.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#A78BFA]"
                  >
                    <span>Wiki</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
        {/* Expandable Complete 83-Enchantment & 11-Relic Ecosystem */}
        <div className="surface-panel rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowEcosystem((prev) => !prev)}
            className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-[#121D2D]/70 transition-colors"
          >
            <div>
              <div className="text-xs text-[#A78BFA] font-medium">
                Full Multi-System Catalog · {FULL_ENCHANTMENTS_DATA.length} Enchantments · {RELICS_ECOSYSTEM_DATA.length} Relics
              </div>
              <div className="font-display text-lg font-semibold text-[#F0F4F8] mt-0.5">
                Browse Primary, Secondary &amp; Sovereign Enchantment Ecosystem
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4FD1C5] whitespace-nowrap shrink-0">
              <span>{showEcosystem ? "Collapse catalog" : "Expand catalog"}</span>
              {showEcosystem ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
          </button>

          {showEcosystem && (
            <div className="px-5 pb-5 pt-4 border-t border-[#94A3B8]/12 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#94A3B8] bg-[#0B1220] border border-[#94A3B8]/10 rounded-lg p-4">
                {ENCHANTMENT_SYSTEM_RULES.summary.slice(1, 5).map((rule, idx) => (
                  <p key={idx} className="leading-relaxed">
                    <span className="text-[#A78BFA] font-mono mr-1.5">{idx + 1}.</span>
                    {rule}
                  </p>
                ))}
              </div>

              <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-[#78889F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={ecoSearch}
                    onChange={(e) => {
                      setEcoSearch(e.target.value);
                      setEcoLimit(24);
                    }}
                    placeholder={
                      ecoView === "enchants"
                        ? "Search all 83 enchants (e.g., Empyrean, Overclocked, Crown)..."
                        : "Search all 11 relics (e.g., Cosmic, Empyrean, Sovereign)..."
                    }
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#0B1220] border border-[#94A3B8]/16 rounded-lg text-[#F0F4F8] placeholder-[#64748B] focus:border-[#4FD1C5] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#0B1220] border border-[#94A3B8]/12 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => setEcoView("enchants")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      ecoView === "enchants"
                        ? "bg-[#4FD1C5] text-[#06121A]"
                        : "text-[#94A3B8] hover:text-[#F0F4F8]"
                    }`}
                  >
                    Enchantments ({FULL_ENCHANTMENTS_DATA.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setEcoView("relics")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      ecoView === "relics"
                        ? "bg-[#A78BFA] text-[#0A0804]"
                        : "text-[#94A3B8] hover:text-[#F0F4F8]"
                    }`}
                  >
                    Relics ({RELICS_ECOSYSTEM_DATA.length})
                  </button>
                </div>
              </div>

              {ecoView === "enchants" && (
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        "All",
                        "Empyrean",
                        "Cosmic",
                        "Exalted",
                        "Standard",
                        "Twisted",
                        "Sovereign",
                        "Quest",
                        "Utility / Secondary",
                        "Event / Limited",
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setEcoCategory(cat);
                          setEcoLimit(24);
                        }}
                        className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap border ${
                          ecoCategory === cat
                            ? "bg-[#17273E] border-[#4FD1C5]/40 text-[#F0F4F8]"
                            : "bg-[#0B1220] border-[#94A3B8]/10 text-[#94A3B8] hover:text-[#F0F4F8]"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-[#94A3B8]/12 bg-[#0B1220]/90">
                    <table className="w-full text-left border-collapse text-xs min-w-[780px]">
                      <thead>
                        <tr className="border-b border-[#94A3B8]/14 bg-[#0D1526]">
                          <th className="px-4 py-2.5 font-medium text-[#CBD5E1]">Enchant</th>
                          <th className="px-4 py-2.5 font-medium text-[#CBD5E1]">System / Slot</th>
                          <th className="px-4 py-2.5 font-medium text-[#CBD5E1]">Relic</th>
                          <th className="px-4 py-2.5 font-medium text-[#CBD5E1]">Effect</th>
                          <th className="px-4 py-2.5 font-medium text-[#CBD5E1] text-right">Guide</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredFullEnchants.slice(0, ecoLimit).map((e) => (
                          <tr
                            key={e.id}
                            className="border-b border-[#94A3B8]/8 last:border-0 hover:bg-[#121D2D]/70 transition-colors"
                          >
                            <td className="px-4 py-3 align-top">
                              <div className="font-display text-sm font-semibold text-[#F0F4F8]">
                                {e.name}
                              </div>
                              {e.disagreementNote && (
                                <Tooltip label={e.disagreementNote}>
                                  <span className="text-[11px] text-[#F6C177] underline decoration-dotted cursor-help">
                                    Sources differ
                                  </span>
                                </Tooltip>
                              )}
                            </td>
                            <td className="px-4 py-3 align-top whitespace-nowrap">
                              <div className="text-[#A78BFA]">{e.category}</div>
                              <div className="text-[11px] text-[#78889F] mt-0.5">{e.slot}</div>
                            </td>
                            <td className="px-4 py-3 text-[#94A3B8] align-top whitespace-nowrap">
                              {e.relicName}
                            </td>
                            <td className="px-4 py-3 text-[#CBD5E1] leading-relaxed align-top max-w-[360px]">
                              {e.effect}
                            </td>
                            <td className="px-4 py-3 text-right align-top whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  onAskAI(
                                    `Explain the ${e.name} (${e.category}, ${e.slot}) enchantment in Roblox Fisch: exact effect, ${e.relicName} obtainment, and best compatible pairings.`
                                  )
                                }
                                className="text-[#4FD1C5] hover:text-[#81E6D9] transition-colors"
                              >
                                Ask →
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {filteredFullEnchants.length > ecoLimit && (
                    <div className="text-center">
                      <button
                        type="button"
                        onClick={() => setEcoLimit((p) => p + 36)}
                        className="btn-secondary px-4 py-2 text-xs font-medium rounded-lg"
                      >
                        Show More Enchantments ({filteredFullEnchants.length - ecoLimit} remaining)
                      </button>
                    </div>
                  )}
                </>
              )}

              {ecoView === "relics" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredRelics.map((r) => (
                    <article
                      key={r.id}
                      className="p-4 rounded-lg bg-[#0B1220] border border-[#94A3B8]/12 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        <div className="text-[11px] text-[#A78BFA]">
                          {r.relicType} · {r.slotApplied}
                        </div>
                        <h4 className="font-display text-base font-semibold text-[#F0F4F8]">
                          {r.name}
                        </h4>
                        <p className="text-xs text-[#94A3B8] leading-relaxed">{r.obtainment}</p>
                        <p className="text-[11px] text-[#78889F] leading-relaxed">
                          Grants: <span className="text-[#CBD5E1]">{r.possibleEnchants.slice(0, 6).join(", ")}{r.possibleEnchants.length > 6 ? "…" : ""}</span>
                        </p>
                      </div>
                      <div className="pt-2 border-t border-[#94A3B8]/10 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            onAskAI(`How do I get the ${r.name} in Roblox Fisch and which enchantments does it roll?`)
                          }
                          className="text-[#4FD1C5] hover:text-[#81E6D9]"
                        >
                          Ask relic guide →
                        </button>
                        <a
                          href={r.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#78889F] hover:text-[#F0F4F8]"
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
          )}
        </div>
      </div>
    </section>
  );
}
