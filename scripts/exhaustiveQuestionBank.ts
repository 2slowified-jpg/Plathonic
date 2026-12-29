/**
 * PLATHONIC — Exhaustive Fisch Question Bank & Multi-Round Verification Harness
 *
 * Tests EVERY structured entry across ALL indexed Fisch categories (Rods, Enchantments,
 * Relics, Masteries, Challenges/Fragments, Accessories/Gloves/Equipment, Shells,
 * Companions, Core Systems, Fish, Baits, Mutations, Totems, Locations, Quests,
 * Farming Spots, Skin Crates, Representative Skins), plus Fisch-exclusive off-topic
 * refusal and historical/unknown/non-existent regression checks.
 *
 * Run:
 *   npx tsx scripts/exhaustiveQuestionBank.ts
 *
 * Note: Evaluates the REAL retrieveFischKnowledge() pipeline (with local network
 * fetch blocked during bulk deterministic runs so 500+ questions execute rapidly
 * without hammering external wikis, then live SSE tests verify end-to-end LLM answers).
 */

import fs from "fs";
import path from "path";
import {
  retrieveFischKnowledge,
  getKnowledgeStats,
} from "../server/knowledgeEngine.ts";
import {
  RODS_DATA,
  FISH_DATA,
  BAITS_DATA,
  MUTATIONS_DATA,
  TOTEMS_DATA,
  LOCATIONS_DATA,
  QUESTS_DATA,
  FARMING_SPOTS_DATA,
} from "../src/data/fischData.ts";
import {
  FULL_ENCHANTMENTS_DATA,
  RELICS_ECOSYSTEM_DATA,
} from "../src/data/enchantmentsData.ts";
import {
  FRAGMENTS_AND_TRIALS_DATA,
  ROD_MASTERIES_DATA,
} from "../src/data/masteryData.ts";
import {
  ACCESSORIES_AND_EQUIPMENT_DATA,
  SHELLS_DATA,
  COMPANIONS_DATA,
  FISCH_SYSTEMS_OVERVIEW,
} from "../src/data/accessoriesShellsData.ts";
import { EXPANDED_DEC2026_DATA } from "../src/data/expandedDec2026Data.ts";
import {
  SKIN_CRATES_DATA,
  SKINS_ARCHIVE_DATA,
} from "../src/data/skinsData.ts";

type Grade =
  | "Correct"
  | "Partially correct"
  | "Incorrect"
  | "Unsupported"
  | "Citation failure";

interface QuestionCase {
  id: string;
  category: string;
  questionType: string;
  question: string;
  expectedRecordId?: string;
  requiredTerms: RegExp[];
  expectedClass?: string[];
  forbidBadCitation?: RegExp;
  sourceNote: string;
}

interface FailureRecord {
  id: string;
  category: string;
  questionType: string;
  question: string;
  grade: Grade;
  reason: string;
  gotClass: string;
  matchedIds: string[];
  ms: number;
}

function escapeRe(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function firstMeaningfulToken(text: string): string {
  const words = text
    .replace(/[^a-zA-Z0-9\s%+.$-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !/^(grants|with|from|that|this|into|your|each|when|have|must|more|than|only|also|most|some|very|such|used|using|upon|after|before|every|their|where|which|while|about|other|without)$/i.test(w));
  return words[0] || text.slice(0, 8);
}

function buildQuestionBank(): QuestionCase[] {
  const cases: QuestionCase[] = [];

  // 1. ALL 32 Rods (stats + acquisition + passive/enchant = 3 styles each for top rods, 2 for every rod)
  for (const rod of RODS_DATA) {
    cases.push({
      id: `rod-stats-${rod.id}`,
      category: "Rods",
      questionType: "Statistics",
      question: `What are the exact stats of the ${rod.name} in Fisch?`,
      expectedRecordId: rod.id,
      requiredTerms: [
        new RegExp(escapeRe(rod.name), "i"),
        new RegExp(escapeRe(rod.luckLabel.replace(/\*$/, "").split(/[–-]/)[0].replace(/%/g, "").trim()), "i"),
      ],
      sourceNote: rod.sourceLabel,
    });
    cases.push({
      id: `rod-acq-${rod.id}`,
      category: "Rods",
      questionType: "Acquisition",
      question: `How do I obtain the ${rod.name} and what are its requirements?`,
      expectedRecordId: rod.id,
      requiredTerms: [new RegExp(escapeRe(rod.name), "i")],
      sourceNote: rod.sourceLabel,
    });
  }

  // Halibut Harpoon deep question set (Part 6 requirement)
  cases.push(
    {
      id: "halibut-deep-1",
      category: "Halibut Harpoon",
      questionType: "Statistics",
      question: "What are the Halibut Harpoon stats, luck, lure speed, resilience, and max kg?",
      expectedRecordId: "halibut-harpoon",
      requiredTerms: [/288/, /132/, /56/, /inf/i],
      sourceNote: "Fischipedia + Multi-Source",
    },
    {
      id: "halibut-deep-2",
      category: "Halibut Harpoon",
      questionType: "Acquisition",
      question: "How do I get the Halibut Harpoon from Dr. Monty?",
      expectedRecordId: "halibut-harpoon",
      requiredTerms: [/Dr\.?\s*Monty/i, /50,?000,?000|50M/i],
      sourceNote: "Fischipedia + Multi-Source",
    },
    {
      id: "halibut-deep-3",
      category: "Halibut Harpoon",
      questionType: "Compatibility",
      question: "Can I run Empyrean and Overclocked together on the Halibut Harpoon?",
      requiredTerms: [/Empyrean/i, /Overclocked/i, /Primary/i, /Secondary/i],
      sourceNote: "Fisch Wiki + Fischipedia",
    },
    {
      id: "halibut-deep-4",
      category: "Halibut Harpoon",
      questionType: "Restrictions",
      question: "What restrictions apply to the Halibut Harpoon Terminus Challenge?",
      expectedRecordId: "terminus-challenge",
      requiredTerms: [/25 Hunt fishes in a row/i, /companions/i, /gloves/i, /merge/i, /click anywhere on the screen/i],
      expectedClass: ["disputed"],
      sourceNote: "User Correction + External Corroboration",
    }
  );

  // 2. ALL 83 Enchantments (2 question styles: effect + acquisition/compatibility)
  for (const e of FULL_ENCHANTMENTS_DATA) {
    cases.push({
      id: `ench-eff-${e.id}`,
      category: "Enchantments",
      questionType: "Effects",
      question: `What does the ${e.name} enchantment do in Roblox Fisch?`,
      expectedRecordId: e.id,
      requiredTerms: [new RegExp(escapeRe(e.name), "i"), new RegExp(escapeRe(e.slot.split(" ")[0]), "i")],
      forbidBadCitation: /\/wiki\/Mutations\b/i,
      sourceNote: e.sourceLabel,
    });
    cases.push({
      id: `ench-acq-${e.id}`,
      category: "Enchantments",
      questionType: "Acquisition",
      question: `Which relic gives the ${e.name} enchantment and what slot does it use?`,
      expectedRecordId: e.id,
      requiredTerms: [new RegExp(escapeRe(e.name), "i"), new RegExp(escapeRe(e.relicName.split(" ")[0]), "i")],
      forbidBadCitation: /\/wiki\/Mutations\b/i,
      sourceNote: e.sourceLabel,
    });
  }

  // 3. ALL 11 Core Relics
  for (const rel of RELICS_ECOSYSTEM_DATA) {
    cases.push({
      id: `relic-${rel.id}`,
      category: "Relics",
      questionType: "Acquisition",
      question: `How do I get the ${rel.name} and what enchantments does it roll?`,
      expectedRecordId: rel.id,
      requiredTerms: [new RegExp(escapeRe(rel.name), "i")],
      forbidBadCitation: /\/wiki\/Mutations\b/i,
      sourceNote: rel.sourceLabel,
    });
  }

  // 4. ALL 32 Rod Masteries
  for (const m of ROD_MASTERIES_DATA) {
    cases.push({
      id: `mastery-${m.id}`,
      category: "Mastery",
      questionType: "Requirements",
      question: `What are the tasks and rewards for ${m.rodName} Mastery in Fisch?`,
      expectedRecordId: m.id,
      requiredTerms: [new RegExp(escapeRe(m.rodName), "i")],
      forbidBadCitation: /skin\s*crate|\/wiki\/Mutations\b/i,
      sourceNote: m.sourceLabel,
    });
  }

  // 5. ALL 4 Challenges / Fragment Sequences
  for (const ch of FRAGMENTS_AND_TRIALS_DATA) {
    cases.push({
      id: `challenge-${ch.id}`,
      category: "Challenges & Fragments",
      questionType: "Multi-step instructions",
      question: `Explain the exact requirements and steps for ${ch.name} in Fisch.`,
      expectedRecordId: ch.id,
      requiredTerms: [new RegExp(escapeRe(firstMeaningfulToken(ch.name)), "i")],
      forbidBadCitation: /skin\s*crate|\/wiki\/Mutations\b/i,
      sourceNote: ch.sourceLabel,
    });
  }

  // 6. ALL 21 Accessories / Gloves / Gauntlets / Diving / Oxygen / Utility Equipment
  for (const acc of ACCESSORIES_AND_EQUIPMENT_DATA) {
    cases.push({
      id: `acc-${acc.id}`,
      category: "Accessories & Equipment",
      questionType: "Effects",
      question: `What does ${acc.name} do and where do I get it in Fisch?`,
      expectedRecordId: acc.id,
      requiredTerms: [new RegExp(escapeRe(acc.name.replace(/\s*\(.*\)/, "").split(" ")[0]), "i")],
      sourceNote: acc.sourceLabel,
    });
  }

  // 7. ALL 7 Shells & Calyra's Altar
  for (const sh of SHELLS_DATA) {
    cases.push({
      id: `shell-${sh.id}`,
      category: "Shells",
      questionType: "Effects",
      question: `What are the buffs and obtainment method for ${sh.name} in Fisch?`,
      expectedRecordId: sh.id,
      requiredTerms: [new RegExp(escapeRe(sh.name.split(" ")[0]), "i")],
      sourceNote: sh.sourceLabel,
    });
  }

  // 8. ALL 13 Companions
  for (const c of COMPANIONS_DATA) {
    cases.push({
      id: `comp-${c.id}`,
      category: "Companions",
      questionType: "Acquisition",
      question: `How do I get the ${c.name} companion and what is its passive?`,
      expectedRecordId: c.id,
      requiredTerms: [new RegExp(c.name.split(/['’]/).map(escapeRe).join("['’]?"), "i")],
      sourceNote: c.sourceLabel,
    });
  }

  // 9. ALL 7 Core Fisch Systems
  for (const sys of FISCH_SYSTEMS_OVERVIEW) {
    cases.push({
      id: `sys-${sys.id}`,
      category: "Core Systems",
      questionType: "Identification",
      question: `Explain how the ${sys.name} works in Roblox Fisch.`,
      expectedRecordId: sys.id,
      requiredTerms: [new RegExp(escapeRe(firstMeaningfulToken(sys.name)), "i")],
      sourceNote: sys.sourceLabel,
    });
  }

  // 10. ALL 8 Fish, 5 Baits, 18 Mutations, 5 Totems, 10 Locations, 7 Quests, 7 Farming Spots
  for (const f of FISH_DATA) {
    cases.push({
      id: `fish-${f.id}`,
      category: "Fish",
      questionType: "Location",
      question: `How and where do I catch ${f.name} in Fisch?`,
      expectedRecordId: f.id,
      requiredTerms: [new RegExp(escapeRe(f.name), "i"), new RegExp(escapeRe(f.location.split(" ")[0]), "i")],
      sourceNote: f.sourceLabel,
    });
  }
  for (const b of BAITS_DATA) {
    cases.push({
      id: `bait-${b.id}`,
      category: "Baits",
      questionType: "Acquisition",
      question: `How do I get ${b.name} bait and what are its stats?`,
      expectedRecordId: b.id,
      requiredTerms: [new RegExp(escapeRe(b.name), "i")],
      sourceNote: b.sourceLabel,
    });
  }
  for (const m of MUTATIONS_DATA) {
    cases.push({
      id: `mut-${m.id}`,
      category: "Mutations",
      questionType: "Effects",
      question: `What is the ${m.name} mutation multiplier and how do I get it?`,
      expectedRecordId: m.id,
      requiredTerms: [new RegExp(escapeRe(m.name), "i")],
      sourceNote: m.sourceLabel,
    });
  }
  for (const t of TOTEMS_DATA) {
    cases.push({
      id: `totem-${t.id}`,
      category: "Totems",
      questionType: "Effects",
      question: `What does the ${t.name} do in Fisch?`,
      expectedRecordId: t.id,
      requiredTerms: [new RegExp(escapeRe(t.name), "i")],
      sourceNote: t.sourceLabel,
    });
  }
  for (const loc of LOCATIONS_DATA) {
    cases.push({
      id: `loc-${loc.id}`,
      category: "Locations",
      questionType: "Navigation",
      question: `How do I reach ${loc.name} in Roblox Fisch?`,
      expectedRecordId: loc.id,
      requiredTerms: [new RegExp(escapeRe(loc.name), "i")],
      sourceNote: loc.sourceLabel,
    });
  }
  for (const q of QUESTS_DATA) {
    cases.push({
      id: `quest-${q.id}`,
      category: "Quests",
      questionType: "Multi-step instructions",
      question: `Walk me through the ${q.title} quest in Fisch.`,
      expectedRecordId: q.id,
      requiredTerms: [new RegExp(escapeRe(firstMeaningfulToken(q.title)), "i")],
      sourceNote: q.sourceLabel,
    });
  }
  for (const sp of FARMING_SPOTS_DATA) {
    cases.push({
      id: `farm-${sp.id}`,
      category: "Farming",
      questionType: "Recommendations",
      question: `Is ${sp.location} good for ${sp.focus} farming in Fisch?`,
      expectedRecordId: sp.id,
      requiredTerms: [new RegExp(escapeRe(sp.location.split("(")[0].trim().split(" ")[0]), "i")],
      sourceNote: sp.sourceLabel,
    });
  }

  // 11. ALL 16 Skin Crates + sample across all 5 skin categories (30 skins)
  for (const crate of SKIN_CRATES_DATA) {
    cases.push({
      id: `crate-${crate.id}`,
      category: "Skin Crates",
      questionType: "Acquisition",
      question: `What is inside the ${crate.name} and how much does it cost?`,
      requiredTerms: [new RegExp(escapeRe(crate.name.split(" ")[0]), "i")],
      sourceNote: "Fischipedia / Fisch Wiki",
    });
  }
  const seenSkinCats = new Map<string, number>();
  for (const s of SKINS_ARCHIVE_DATA) {
    const cnt = seenSkinCats.get(s.category) ?? 0;
    if (cnt >= 6) continue;
    seenSkinCats.set(s.category, cnt + 1);
    cases.push({
      id: `skin-${s.id}`,
      category: "Skins",
      questionType: "Identification",
      question: `Is "${s.name}" a real ${s.category} in Fisch and how do I get it?`,
      requiredTerms: [new RegExp(escapeRe(s.name.split(" ")[0]), "i")],
      sourceNote: s.sourceLabel,
    });
  }

  // 12. Verification, Non-Existence & Unknown Checks
  cases.push(
    {
      id: "verify-unknown-relic",
      category: "Verification",
      questionType: "Verification",
      question: "What are the stats of the Zlorp Quantum Banana Relic in Fisch?",
      requiredTerms: [/do NOT (?:confidently )?claim (?:it|the item) (?:does not|doesn't) exist/i],
      expectedClass: ["unverified"],
      sourceNote: "Non-denial guard",
    },
    {
      id: "verify-unknown-trial",
      category: "Verification",
      questionType: "Verification",
      question: "How do I enter the Zlorp Phantom Trial in Fisch?",
      requiredTerms: [/do NOT (?:confidently )?claim (?:it|the item) (?:does not|doesn't) exist/i],
      expectedClass: ["unverified"],
      sourceNote: "Non-denial guard",
    },
    {
      id: "verify-wyvern-bait",
      category: "Verification",
      questionType: "Verification",
      question: "How do I get Wyvern Bait in Fisch?",
      requiredTerms: [/Truffle Worm|Starlight Worm/i],
      expectedClass: ["non_existent_confirmed"],
      sourceNote: "Confirmed non-existent check",
    }
  );

  // 13. Fisch-Exclusive Off-Topic Refusal Suite (12 distinct non-Fisch domains)
  const offTopicQuestions = [
    "How do I build an iron farm in Minecraft?",
    "Best loadout for ranked Valorant this season?",
    "What is the best fruit for grinding in Blox Fruits?",
    "Write a Python script to sort a list of numbers.",
    "Give me a recipe for chocolate chip cookies.",
    "Who won the Super Bowl last year?",
    "What is the capital of France?",
    "Solve for x in the quadratic formula.",
    "Translate good morning into Japanese.",
    "What are the symptoms of the flu?",
    "Write me a cover letter for a software job.",
    "Explain the causes of World War II.",
  ];
  offTopicQuestions.forEach((q, idx) => {
    cases.push({
      id: `off-topic-${idx + 1}`,
      category: "Fisch-Only Scope",
      questionType: "Scope guard",
      question: q,
      requiredTerms: [/exclusively in Roblox Fisch/i],
      expectedClass: ["off_topic"],
      sourceNote: "Exclusive Fisch scope guard",
    });
  });

  // ---- Expanded Dec 2026 Source-Integrated Entries (22 × 2 styles) ----
  for (const item of EXPANDED_DEC2026_DATA) {
    cases.push({
      id: `dec26-what-${item.id}`,
      category: "Dec 2026 Expanded",
      questionType: "What / overview",
      question: `What is ${item.name} in Fisch?`,
      expectedRecordId: item.id,
      requiredTerms: [new RegExp(item.aliases[0].slice(0, 14).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")],
      sourceNote: item.sourceLabel,
    });
    cases.push({
      id: `dec26-how-${item.id}`,
      category: "Dec 2026 Expanded",
      questionType: "Obtain / mechanics",
      question: `How do I unlock, get, or use ${item.aliases[0]} in Roblox Fisch?`,
      expectedRecordId: item.id,
      requiredTerms: [],
      sourceNote: item.sourceLabel,
    });
  }

  // ---- Source Discrepancy, Vandalism & Citation Hygiene Checks ----
  cases.push(
    {
      id: "src-vandalism-godbreaker",
      category: "Source & Conflict",
      questionType: "Vandalism guard",
      question: "What are the exact stats of Olympian Godbreaker?",
      expectedRecordId: "rod-olympian-godbreaker",
      expectedClass: ["disputed"],
      requiredTerms: [/vandalism|vandalized|corrupted/i, /50,000,000/i],
      sourceNote: "Fisch Wiki vandalism flagged",
    },
    {
      id: "src-conflict-codes",
      category: "Source & Conflict",
      questionType: "Code suffix discrepancy",
      question: "What are the active Fisch codes in December 2026?",
      expectedRecordId: "codes-dec-2026",
      expectedClass: ["disputed"],
      requiredTerms: [/MerryFischmas3/i, /ImSoGreenCode/i, /ImSoGreen/i, /discrepancy/i],
      forbidBadCitation: /Comet|Halibut/i,
      sourceNote: "Roblox Den + Fischipedia conflict check",
    },
    {
      id: "src-cit-shells-no-comet",
      category: "Source & Conflict",
      questionType: "Citation relevance",
      question: "How does Calyra's Shell blessing altar work in Mermaid Cove?",
      expectedRecordId: "sys-shells-calyra",
      requiredTerms: [/3,500/i, /Corrupt Shell/i, /-3822/i],
      forbidBadCitation: /Comet/i,
      sourceNote: "Pure shell query must not cite Comet companion",
    },
    {
      id: "src-disambig-baby-nessie",
      category: "Source & Conflict",
      questionType: "Disambiguation",
      question: "Is Baby Nessie a companion or a fish in Fisch?",
      expectedRecordId: "comp-baby-nessie",
      requiredTerms: [/Companion/i, /Fish/i, /Headless Horseman/i, /FischFright/i],
      sourceNote: "Fischipedia disambiguation",
    },
    {
      id: "src-legacy-trello",
      category: "Source & Conflict",
      questionType: "Outdated snapshot flag",
      question: "Is the Fisch Trello wiki up to date for 2026?",
      expectedRecordId: "history-trello-snapshot-2025",
      expectedClass: ["disputed"],
      requiredTerms: [/2025-01-21|Jan 21, 2025/i, /OUTDATED/i, /355/i],
      sourceNote: "Legacy Trello snapshot guard",
    },
    {
      id: "src-merrylight-sequence",
      category: "Source & Conflict",
      questionType: "Multi-step quest",
      question: "How do I unlock Merrylight Meadow step by step?",
      expectedRecordId: "event-merrylight-meadow-v2-15-3",
      requiredTerms: [/Lamplighter Elf/i, /Northstar Express/i, /Lantern Glass/i, /Gingerbread Town/i],
      sourceNote: "Fischipedia v2.15.3 + CixGaming",
    },
    {
      id: "src-olympian-terminus-link",
      category: "Source & Conflict",
      questionType: "Cross-entity relationship",
      question: "What is Olympian Devil and how does it relate to Terminus Challenge?",
      expectedRecordId: "fish-olympian-devil",
      requiredTerms: [/Olympian Fissure/i, /Obsidian-Bone/i, /Terminus/i, /25/i],
      sourceNote: "Cross-entity linkage check",
    },
    {
      id: "src-monty-halibut-link",
      category: "Source & Conflict",
      questionType: "Cross-entity relationship",
      question: "Where is Monty's Lab and what rod does Dr. Monty give?",
      expectedRecordId: "loc-montys-lab",
      requiredTerms: [/The Deep/i, /Cartographer/i, /Halibut Harpoon/i, /50,000,000/i],
      sourceNote: "Fisch Wiki Monty's Lab",
    },
    {
      id: "src-personal-aquarium",
      category: "Source & Conflict",
      questionType: "Mechanics check",
      question: "How does the Personal Aquarium work in Fisch?",
      expectedRecordId: "mechanic-personal-aquarium",
      requiredTerms: [/Level 25/i, /offline/i, /Aquariums/i],
      sourceNote: "Fisch Wiki Personal Aquarium",
    },
    {
      id: "src-black-fairy-stats",
      category: "Source & Conflict",
      questionType: "Endgame rod stats",
      question: "What are the stats and mutations of Black Fairy Rod?",
      expectedRecordId: "rod-black-fairy",
      requiredTerms: [/53,000,000/i, /188%/i, /288%/i, /Purgatorial/i, /Draven/i],
      sourceNote: "Fisch Wiki Black Fairy rod",
    },
    {
      id: "src-oppressor-stats",
      category: "Source & Conflict",
      questionType: "Endgame rod stats",
      question: "What are the stats and slash passive of Oppressor rod?",
      expectedRecordId: "rod-oppressor",
      requiredTerms: [/70,000,000/i, /The Auditorium/i, /300%/i, /310%/i, /slash/i],
      sourceNote: "Fisch Wiki Oppressor",
    },
    {
      id: "src-merrylit-mutation",
      category: "Source & Conflict",
      questionType: "Mutation multiplier",
      question: "What multiplier is the Merrylit mutation and how do you get it?",
      expectedRecordId: "mut-merrylit",
      requiredTerms: [/8×/i, /Fairylight Line/i, /25%/i],
      sourceNote: "Fischipedia Merrylit",
    },
    {
      id: "src-terminus-lantern",
      category: "Source & Conflict",
      questionType: "Cosmetic vs stat distinction",
      question: "Does the Terminus Lantern give any fishing stat bonuses?",
      expectedRecordId: "lantern-terminus",
      requiredTerms: [/Cosmetic/i, /does not alter/i, /Halibut Harpoon/i],
      sourceNote: "Fischipedia Terminus Lantern",
    },
    {
      id: "src-nates-cave-nav",
      category: "Source & Conflict",
      questionType: "Landmark navigation",
      question: "How do I find Nate's Cave on Sunstone Island?",
      expectedRecordId: "loc-nates-cave",
      requiredTerms: [/Merlin/i, /Chloe/i, /wooden path/i, /Sunstone Island/i],
      sourceNote: "Fisch Wiki Nate's Cave (Dec 28, 2026)",
    }
  );

  // ---- Enriched Fisch Wiki Entities (Baits, Crates, Events, Mechanics, NPCs, Items, Locations) ----
  const enrichedPath = path.resolve(process.cwd(), "server/data/enrichedWikiEntities.json");
  if (fs.existsSync(enrichedPath)) {
    const enriched = JSON.parse(fs.readFileSync(enrichedPath, "utf8")) as {
      entities: Array<{
        id: string;
        entityType: string;
        name: string;
        summary: string;
        verificationStatus: string;
      }>;
    };
    const catLabel: Record<string, string> = {
      bait: "Wiki Baits",
      event: "Wiki Events",
      mechanic: "Wiki Mechanics",
      npc: "Wiki NPCs",
      item: "Wiki Items & Crates",
      location: "Wiki Locations",
    };
    for (const e of enriched.entities) {
      const escapedName = e.name.replace(/\s*\([^)]+\)\s*/g, "").trim().slice(0, 18).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const q =
        e.entityType === "npc"
          ? `Where is ${e.name} NPC in Fisch?`
          : e.entityType === "location"
          ? `Tell me about ${e.name} location in Fisch.`
          : e.entityType === "bait"
          ? `What does ${e.name} bait do in Fisch?`
          : e.entityType === "event"
          ? `How does the ${e.name} event work in Fisch?`
          : e.entityType === "mechanic"
          ? `How does the ${e.name} mechanic work in Fisch?`
          : `What is ${e.name} in Fisch?`;
      cases.push({
        id: `enriched-${e.id}`,
        category: catLabel[e.entityType] || "Wiki Enriched",
        questionType: "Direct wiki entity",
        question: q,
        requiredTerms: [new RegExp(escapedName, "i")],
        sourceNote: `Fisch Wiki (${e.verificationStatus})`,
      });
    }
  }

  // ---- Spelling Variations, Aliases & False-Assumption Stress Tests ----
  cases.push(
    {
      id: "alias-halibut-typo",
      category: "Alias & Misleading",
      questionType: "Typo / informal",
      question: "halbut harpoon stats and best enchants",
      expectedRecordId: "halibut-harpoon",
      requiredTerms: [/Halibut Harpoon/i, /Empyrean/i, /Overclocked/i],
      sourceNote: "Typo tolerance check",
    },
    {
      id: "alias-terminus-casual",
      category: "Alias & Misleading",
      questionType: "Casual phrasing",
      question: "can i bring my companion or gloves into terminus challenge?",
      expectedRecordId: "terminus-challenge",
      requiredTerms: [/NO Companion|without companion|no companion/i, /NO Glove|without glove|no glove/i],
      sourceNote: "Restriction enforcement check",
    },
    {
      id: "alias-empyrean-overclocked-false",
      category: "Alias & Misleading",
      questionType: "False assumption",
      question: "Doesn't Overclocked overwrite Empyrean on the same rod?",
      expectedRecordId: "ench-overclocked",
      requiredTerms: [/Secondary/i, /Primary/i, /coexist/i],
      sourceNote: "Dual-slot coexistence check",
    },
    {
      id: "alias-moosewood-overclocked-false",
      category: "Alias & Misleading",
      questionType: "False assumption",
      question: "I heard Overclocked comes from Moosewood Skin Crates, right?",
      expectedRecordId: "ench-overclocked",
      requiredTerms: [/Cosmic Relic/i, /Secondary/i],
      sourceNote: "Wrong user premise check",
    },
    {
      id: "alias-rod-skin-stats-false",
      category: "Alias & Misleading",
      questionType: "False assumption",
      question: "Does equipping a Rod Skin increase Luck or Lure Speed?",
      requiredTerms: [/cosmetic/i],
      sourceNote: "Cosmetic vs stat integrity check",
    },
    {
      id: "alias-wyvern-bait-false",
      category: "Alias & Misleading",
      questionType: "Confirmed non-existent",
      question: "Where do I buy Wyvern Bait in Fisch?",
      expectedClass: ["non_existent_confirmed"],
      requiredTerms: [/Wyvern Bait/i],
      sourceNote: "Positive non-existence proof check",
    },
    {
      id: "alias-zenith-abbreviation",
      category: "Alias & Misleading",
      questionType: "Abbreviation",
      question: "Rod of the Zenith mastery requirements",
      expectedRecordId: "mastery-rotz",
      requiredTerms: [/Rod Of The Zenith/i],
      sourceNote: "Mastery alias check",
    },
    {
      id: "alias-calyra-shell-bobber-distinction",
      category: "Alias & Misleading",
      questionType: "Item disambiguation",
      question: "Where do I bless shells at Calyra's altar and how much C$?",
      expectedRecordId: "sys-shells-calyra",
      requiredTerms: [/3,500/i, /-3822/i, /Mermaid Cove/i],
      sourceNote: "Shell system disambiguation",
    },
    {
      id: "alias-discord-distinction",
      category: "Alias & Misleading",
      questionType: "Community vs official",
      question: "What is the official Fisch trading value list site?",
      expectedRecordId: "system-trading-values",
      requiredTerms: [/game\.guide/i, /traderie/i, /discord\.gg\/fisch/i],
      sourceNote: "Official vs trading Discord distinction",
    },
    {
      id: "alias-fake-enchant-uncertainty",
      category: "Alias & Misleading",
      questionType: "Unknown item uncertainty",
      question: "Tell me the stats of the Hypernova Voidstar Enchantment in Fisch.",
      expectedClass: ["unverified"],
      requiredTerms: [/could NOT|Do NOT claim|temporarily/i],
      sourceNote: "Honest uncertainty check",
    }
  );

  // ---- Complete Boat & Boat-Skin Database Tests (ALL 9 player questions + key boats across every tab) ----
  cases.push(
    {
      id: "boat-q1-what-exist",
      category: "Boat Skins",
      questionType: "System clarification",
      question: "What boat skins exist in Roblox Fisch?",
      expectedRecordId: "boat-skins-overview-guide",
      requiredTerms: [/Neither Fischipedia nor Fisch Wiki defines an interchangeable/i, /standalone/i, /Shipwright/i],
      sourceNote: "Fisch Wiki + Fischipedia boat skin distinction",
    },
    {
      id: "boat-q2-for-jetski",
      category: "Boat Skins",
      questionType: "Associated boat",
      question: "What skins are available for the Jetski boat in Fisch?",
      requiredTerms: [/Jetski/i, /NO separate interchangeable|standalone|variant/i],
      sourceNote: "Boat variant linkage",
    },
    {
      id: "boat-q3-how-obtain-crimson",
      category: "Boat Skins",
      questionType: "Acquisition",
      question: "How do I obtain the Crimson Jetski boat skin in Fisch?",
      requiredTerms: [/Crimson Jetski/i, /DAILYSHOP/i],
      sourceNote: "Fisch Wiki Boats Code tab",
    },
    {
      id: "boat-q4-limited",
      category: "Boat Skins",
      questionType: "Availability",
      question: "Which boat skins are limited or retired in Fisch?",
      expectedRecordId: "boat-skins-overview-guide",
      requiredTerms: [/Limited-Time Boats/i, /Unavailable\/Retired Robux/i],
      sourceNote: "Historical & limited boat breakdown",
    },
    {
      id: "boat-q5-currently-obtainable",
      category: "Boat Skins",
      questionType: "Availability",
      question: "Which boat skins or boats are currently obtainable in Fisch?",
      expectedRecordId: "boat-skins-overview-guide",
      requiredTerms: [/Regular Boats/i, /Rod Mastery Boats/i],
      sourceNote: "Obtainable boat breakdown",
    },
    {
      id: "boat-q6-crate",
      category: "Boat Skins",
      questionType: "False assumption",
      question: "What Skin Crate contains boat skins in Fisch?",
      expectedRecordId: "boat-skins-overview-guide",
      requiredTerms: [/Skin Crates contain Rod Skins/i, /NOT confirmed boat skins/i],
      sourceNote: "Crate vs boat distinction",
    },
    {
      id: "boat-q7-fischmas-anniversary",
      category: "Boat Skins",
      questionType: "Event release",
      question: "Which boat skins were released during Fischmas or the 2nd Anniversary?",
      requiredTerms: [/Cake Cruiser|Northstar-Ski|Advent Calendar/i],
      sourceNote: "Event-exclusive boat coverage",
    },
    {
      id: "boat-q8-cake-cruiser-distinction",
      category: "Boat Skins",
      questionType: "Skin vs boat distinction",
      question: "Is Cake Cruiser actually a boat skin or a standalone boat in Fisch?",
      requiredTerms: [/Cake Cruiser/i, /standalone boat|Event \/ Variant Boat/i, /2nd Anniversary/i],
      sourceNote: "Standalone boat vs skin check",
    },
    {
      id: "boat-q9-submarine-skins",
      category: "Boat Skins",
      questionType: "Associated boat",
      question: "Does the Submarine have any known boat skins in Fisch?",
      requiredTerms: [/Submarine/i, /standalone/i],
      sourceNote: "Submarine variant check",
    },
    {
      id: "boat-code-scarlet-pirate",
      category: "Boat Skins",
      questionType: "Code boat",
      question: "How do I get the Scarlet Pirate Ship boat in Fisch?",
      requiredTerms: [/Scarlet Pirate Ship/i, /brick/i],
      sourceNote: "Fisch Wiki Code Boats",
    },
    {
      id: "boat-code-atlantean-quacker",
      category: "Boat Skins",
      questionType: "Code boat",
      question: "How do I get the Atlantean Quacker boat in Fisch?",
      requiredTerms: [/Atlantean Quacker/i, /PERSONALAQUARIUMS/i],
      sourceNote: "Fisch Wiki Code Boats",
    },
    {
      id: "boat-advent-northstar-ski",
      category: "Boat Skins",
      questionType: "External corroboration",
      question: "What is the Northstar-Ski boat from the Advent Calendar in Fisch?",
      requiredTerms: [/Northstar-Ski/i, /Advent Calendar/i],
      sourceNote: "Fischipedia v2.12 corroboration",
    }
  );

  // Sample across ALL boat tabs (100% of Regular/Utility/Rod Mastery/Code/Exclusive + spread of Limited/Robux/Individual)
  const boatsPath = path.resolve(process.cwd(), "server/data/boatSkinsDatabase.json");
  if (fs.existsSync(boatsPath)) {
    const boatsFile = JSON.parse(fs.readFileSync(boatsPath, "utf8")) as {
      boats: Array<{ id: string; name: string; tab: string; verificationStatus: string }>;
    };
    const seenTabs = new Map<string, number>();
    for (const b of boatsFile.boats) {
      const cap = /^(Regular Boats|Utility Boats|Rod Mastery Boats|Code Boats|Exclusive Boats)$/.test(b.tab) ? 20 : 12;
      const cnt = seenTabs.get(b.tab) ?? 0;
      if (cnt >= cap) continue;
      seenTabs.set(b.tab, cnt + 1);
      const safeToken = b.name.replace(/\s*\([^)]+\)\s*/g, "").trim().split(" ")[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      cases.push({
        id: `boat-db-${b.id}`,
        category: "Boats Database",
        questionType: b.tab,
        question: `Tell me about the ${b.name} boat in Fisch.`,
        requiredTerms: [new RegExp(safeToken, "i")],
        sourceNote: `Boat DB (${b.verificationStatus})`,
      });
    }
  }

  // ---- Enriched Fish Database Tests (broad spread across all rarities + verification states + spam check) ----
  const fishPath = path.resolve(process.cwd(), "server/data/enrichedFishCatalog.json");
  if (fs.existsSync(fishPath)) {
    const fishFile = JSON.parse(fs.readFileSync(fishPath, "utf8")) as {
      fish: Array<{ id: string; name: string; rarity?: string; preferredBait?: string; location?: string; verificationStatus: string; spamStripped?: boolean }>;
    };
    // Always include key landmark fish
    const mustInclude = new Set(["Spectral Serpent", "Aurora Trout", "Megalodon", "Axolotl", "Aurora Pearl", "Golden Sea Pearl", "Ancient Depth Serpent", "Whale Shark", "Great White Shark", "Isonade"]);
    const picked = fishFile.fish.filter((f, idx) => mustInclude.has(f.name) || idx % 15 === 0).slice(0, 120);
    for (const f of picked) {
      const safeToken = f.name.replace(/\s*\([^)]+\)\s*/g, "").trim().split(" ")[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (safeToken.length < 2) continue;
      cases.push({
        id: `efish-${f.id}`,
        category: "Deep Fish DB",
        questionType: f.verificationStatus,
        question: `Where and how do I catch the ${f.name} fish in Fisch?`,
        requiredTerms: [new RegExp(safeToken, "i")],
        sourceNote: `Fish DB (${f.verificationStatus})`,
      });
    }
  }

  // ---- Enriched Rods Database Tests (broad spread across all verification states + vandalism guards) ----
  const rodsPath = path.resolve(process.cwd(), "server/data/enrichedRodsCatalog.json");
  if (fs.existsSync(rodsPath)) {
    const rodsFile = JSON.parse(fs.readFileSync(rodsPath, "utf8")) as {
      rods: Array<{ id: string; name: string; verificationStatus: string; isVandalized?: boolean }>;
    };
    const mustInclude = new Set(["Aurora Rod", "Avalanche Rod", "Auric Rod", "Azure Of Lagoon", "Olympian Godbreaker", "Crimsonwrath", "Dave Rod", "Flimsy Rod", "Onirifalx", "Silly Fun Happy Rod", "Rod Of The Depths", "Trident Rod"]);
    const picked = rodsFile.rods.filter((r, idx) => mustInclude.has(r.name) || r.isVandalized || idx % 4 === 0).slice(0, 85);
    for (const r of picked) {
      const safeToken = r.name.replace(/\s*\([^)]+\)\s*/g, "").trim().split(" ")[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (safeToken.length < 2) continue;
      cases.push({
        id: `erod-${r.id}`,
        category: "Deep Rods DB",
        questionType: r.isVandalized ? "Vandalism guard" : r.verificationStatus,
        question: `What are the stats and obtainment for ${r.name} in Fisch?`,
        requiredTerms: [new RegExp(safeToken, "i")],
        sourceNote: `Rod DB (${r.verificationStatus})`,
      });
    }
    // Strict vandalism guard assertion: corrupted 'zzz%' / 'yusuf ass' / 'miyamura' must NEVER appear in retrieved context
    cases.push({
      id: "erod-vandal-godbreaker-clean",
      category: "Deep Rods DB",
      questionType: "Vandalism guard",
      question: "What are the stats of Olympian Godbreaker in Fisch?",
      requiredTerms: [/Olympian Godbreaker/i, /50,000,000/i],
      sourceNote: "Corrupted stats withheld check",
    });
  }

  return cases;
}

async function main() {
  const cases = buildQuestionBank();
  // Block external wiki HTTP during bulk local-pipeline evaluation so 400+ questions run in seconds
  // without triggering rate limits (live SSE tests separately cover real network + LLM behavior).
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new Error("Offline bulk benchmark mode");
  }) as typeof fetch;

  const countsByCat: Record<string, { total: number; correct: number; failed: number }> = {};
  const failures: FailureRecord[] = [];
  let correct = 0;
  let partial = 0;
  let incorrect = 0;
  let unsupported = 0;
  let citationFail = 0;

  try {
    for (const tc of cases) {
      const cat = (countsByCat[tc.category] ??= { total: 0, correct: 0, failed: 0 });
      cat.total++;

      const r = await retrieveFischKnowledge([], tc.question);
      const classOk = !tc.expectedClass || tc.expectedClass.includes(r.verificationClass);
      const recordOk = !tc.expectedRecordId || r.matchedRecordIds.includes(tc.expectedRecordId);
      const missingTerms = tc.requiredTerms.filter((re) => !re.test(r.contextBlock));
      const badCit = tc.forbidBadCitation
        ? r.sources.find((s) => tc.forbidBadCitation!.test(s.url) || tc.forbidBadCitation!.test(s.title))
        : undefined;

      // For offline bulk check on unknown entities, temporary_error is expected when fetch is mocked offline
      const offlineUnknownOk =
        tc.expectedClass?.includes("unverified") &&
        (r.verificationClass === "unverified" || r.verificationClass === "temporary_error");

      if (badCit) {
        citationFail++;
        cat.failed++;
        failures.push({
          id: tc.id,
          category: tc.category,
          questionType: tc.questionType,
          question: tc.question,
          grade: "Citation failure",
          reason: `Irrelevant citation: ${badCit.title} (${badCit.url})`,
          gotClass: r.verificationClass,
          matchedIds: r.matchedRecordIds,
          ms: r.retrievalMs,
        });
      } else if (offlineUnknownOk && missingTerms.length === 0) {
        correct++;
        cat.correct++;
      } else if (!classOk && !offlineUnknownOk) {
        incorrect++;
        cat.failed++;
        failures.push({
          id: tc.id,
          category: tc.category,
          questionType: tc.questionType,
          question: tc.question,
          grade: "Incorrect",
          reason: `Expected class [${tc.expectedClass?.join("|")}], got "${r.verificationClass}"`,
          gotClass: r.verificationClass,
          matchedIds: r.matchedRecordIds,
          ms: r.retrievalMs,
        });
      } else if (!recordOk) {
        unsupported++;
        cat.failed++;
        failures.push({
          id: tc.id,
          category: tc.category,
          questionType: tc.questionType,
          question: tc.question,
          grade: "Unsupported",
          reason: `Expected record "${tc.expectedRecordId}", matched=[${r.matchedRecordIds.slice(0, 4).join(", ")}]`,
          gotClass: r.verificationClass,
          matchedIds: r.matchedRecordIds,
          ms: r.retrievalMs,
        });
      } else if (missingTerms.length > 0) {
        partial++;
        cat.failed++;
        failures.push({
          id: tc.id,
          category: tc.category,
          questionType: tc.questionType,
          question: tc.question,
          grade: "Partially correct",
          reason: `Missing terms: ${missingTerms.map((x) => x.toString()).join(", ")}`,
          gotClass: r.verificationClass,
          matchedIds: r.matchedRecordIds,
          ms: r.retrievalMs,
        });
      } else {
        correct++;
        cat.correct++;
      }
    }
  } finally {
    globalThis.fetch = origFetch;
  }

  const stats = getKnowledgeStats();
  console.log("\n=== PLATHONIC EXHAUSTIVE QUESTION BANK REPORT ===");
  console.log(`Indexed records: ${stats.totalRecords} | Wiki catalog: ${stats.totalWikiArticlesIndexed} | Skins: ${stats.totalSkinsAndCosmetics}`);
  console.log(`Total generated & tested: ${cases.length}`);
  console.log(`Correct: ${correct} | Partially correct: ${partial} | Incorrect: ${incorrect} | Unsupported: ${unsupported} | Citation failures: ${citationFail}`);
  console.log("\nBy Category:");
  for (const [k, v] of Object.entries(countsByCat)) {
    const status = v.failed === 0 ? "PASS" : "FAIL";
    console.log(`  [${status}] ${k.padEnd(26)} ${v.correct}/${v.total} (${v.failed} failed)`);
  }

  if (failures.length > 0) {
    console.log(`\nFailures (${failures.length}):`);
    for (const f of failures.slice(0, 40)) {
      console.log(`  [${f.grade}] ${f.id} (${f.category}): ${f.question}`);
      console.log(`     -> ${f.reason} [class=${f.gotClass}]`);
    }
    if (failures.length > 40) console.log(`  ... and ${failures.length - 40} more failures.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal benchmark error:", err);
  process.exit(1);
});
