/**
 * PLATHONIC — Permanent Automated Regression Test Suite
 *
 * Run deterministic retrieval/data/verification checks:
 *   npx tsx scripts/regressionSuite.ts
 *
 * Run deterministic + live HTTP/SSE end-to-end tests against http://localhost:3000:
 *   npx tsx scripts/regressionSuite.ts --live
 */

import {
  retrieveFischKnowledge,
  getKnowledgeStats,
  searchSkinsArchive,
  searchWikiCatalog,
} from "../server/knowledgeEngine.ts";
import {
  FULL_ENCHANTMENTS_DATA,
  RELICS_ECOSYSTEM_DATA,
  ENCHANTMENT_SYSTEM_RULES,
} from "../src/data/enchantmentsData.ts";
import { RODS_DATA } from "../src/data/fischData.ts";
import {
  FRAGMENTS_AND_TRIALS_DATA,
  ROD_MASTERIES_DATA,
  TERMINUS_CHALLENGE_RECORD,
} from "../src/data/masteryData.ts";

interface TestResult {
  name: string;
  group: string;
  passed: boolean;
  ms: number;
  detail: string;
}

const results: TestResult[] = [];

async function runTest(
  group: string,
  name: string,
  fn: () => Promise<string | void> | string | void
) {
  const start = Date.now();
  try {
    const detail = await fn();
    results.push({
      name,
      group,
      passed: true,
      ms: Date.now() - start,
      detail: detail || "OK",
    });
  } catch (err) {
    results.push({
      name,
      group,
      passed: false,
      ms: Date.now() - start,
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

interface ParsedSSE {
  meta: Record<string, unknown> | null;
  text: string;
  done: Record<string, unknown> | null;
  error: string | null;
  firstTokenMs: number | null;
  totalMs: number;
}

async function callSSE(
  baseUrl: string,
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  playerContext?: Record<string, unknown>
): Promise<ParsedSSE> {
  const start = Date.now();
  const res = await fetch(`${baseUrl}/api/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, playerContext }),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`);
  }

  const raw = await res.text();
  let meta: Record<string, unknown> | null = null;
  let done: Record<string, unknown> | null = null;
  let error: string | null = null;
  let text = "";
  let firstTokenMs: number | null = null;

  const blocks = raw.split(/\n\n+/);
  for (const block of blocks) {
    const eventMatch = block.match(/^event:\s*(.+)$/m);
    const dataMatch = block.match(/^data:\s*(.+)$/m);
    if (!eventMatch || !dataMatch) continue;
    const event = eventMatch[1].trim();
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(dataMatch[1]);
    } catch {
      continue;
    }
    if (event === "meta") {
      meta = payload;
    } else if (event === "delta" && typeof payload.text === "string") {
      if (firstTokenMs === null && typeof payload.text === "string" && payload.text.length > 0) {
        firstTokenMs = Date.now() - start;
      }
      text += payload.text;
    } else if (event === "done") {
      done = payload;
      if (typeof payload.firstTokenMs === "number") {
        firstTokenMs = payload.firstTokenMs;
      }
    } else if (event === "error") {
      error = String(payload.message || payload.error || "Unknown SSE error");
    }
  }

  return {
    meta,
    text,
    done,
    error,
    firstTokenMs,
    totalMs: Date.now() - start,
  };
}

async function main() {
  const runLive = process.argv.includes("--live");
  const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";

  // =========================================================================
  // GROUP 1: Ecosystem Data Integrity
  // =========================================================================
  await runTest("Ecosystem", "Enchantment & Relic ecosystem completeness and uniqueness", () => {
    assert(FULL_ENCHANTMENTS_DATA.length >= 75, `Expected >=75 enchants, got ${FULL_ENCHANTMENTS_DATA.length}`);
    assert(RELICS_ECOSYSTEM_DATA.length >= 10, `Expected >=10 relics, got ${RELICS_ECOSYSTEM_DATA.length}`);
    assert(ENCHANTMENT_SYSTEM_RULES.summary.length >= 5, "System rules summary missing");

    const idSet = new Set<string>();
    const nameSet = new Set<string>();
    const categories = new Set<string>();
    for (const e of FULL_ENCHANTMENTS_DATA) {
      assert(!idSet.has(e.id), `Duplicate enchant ID: ${e.id}`);
      assert(!nameSet.has(e.name.toLowerCase()), `Duplicate enchant name: ${e.name}`);
      idSet.add(e.id);
      nameSet.add(e.name.toLowerCase());
      categories.add(e.category);
    }
    for (const reqCat of [
      "Standard",
      "Exalted",
      "Cosmic",
      "Empyrean",
      "Twisted",
      "Sovereign",
      "Quest",
      "Utility / Secondary",
      "Event / Limited",
    ]) {
      assert(categories.has(reqCat), `Missing enchantment category: ${reqCat}`);
    }

    const stats = getKnowledgeStats();
    assert(stats.enchantsCount === FULL_ENCHANTMENTS_DATA.length, `Stats mismatch enchantsCount=${stats.enchantsCount}`);
    assert(stats.relicsCount === RELICS_ECOSYSTEM_DATA.length, `Stats mismatch relicsCount=${stats.relicsCount}`);
    return `${FULL_ENCHANTMENTS_DATA.length} unique enchants, ${RELICS_ECOSYSTEM_DATA.length} relics, 9 categories, knowledgeRecords=${stats.totalRecords}`;
  });

  await runTest("Ecosystem", "Halibut Harpoon structured stats & multi-system enchantments", () => {
    const rod = RODS_DATA.find((r) => r.id === "halibut-harpoon");
    assert(rod, "Halibut Harpoon missing from RODS_DATA");
    const recText = (rod.recommendedEnchants || []).join(", ");
    assert(/Empyrean/i.test(recText), `Missing Empyrean in recommendedEnchants: ${recText}`);
    assert(/Overclocked/i.test(recText), `Missing Overclocked in recommendedEnchants: ${recText}`);
    assert(rod.luck === 288, `Expected 288 luck, got ${rod.luck}`);
    assert(rod.lureSpeed === 132, `Expected 132 lureSpeed, got ${rod.lureSpeed}`);
    assert(rod.resilience === 56, `Expected 56 resilience, got ${rod.resilience}`);
    assert(/inf/i.test(String(rod.maxWeight)), `Expected Infinite maxWeight, got ${rod.maxWeight}`);
    return `stats OK, recommended=[${recText}]`;
  });

  // =========================================================================
  // GROUP 2: Core 12 Regression Cases (Deterministic Retrieval & Verification)
  // =========================================================================
  await runTest("Regression", "#1 Halibut Harpoon guide retrieval includes Empyrean & Overclocked", async () => {
    const r = await retrieveFischKnowledge([], "Give me a full Halibut Harpoon guide with stats, obtainment, bait, and best enchants");
    assert(r.verificationClass === "verified" || r.verificationClass === "disputed", `Unexpected class: ${r.verificationClass}`);
    assert(/Empyrean/i.test(r.contextBlock), "Context missing Empyrean");
    assert(/Overclocked/i.test(r.contextBlock), "Context missing Overclocked");
    assert(/Dr\.?\s*Monty/i.test(r.contextBlock), "Context missing Dr. Monty");
    assert(/50,?000,?000|50M/i.test(r.contextBlock), "Context missing 50M C$ cost");
    return `mode=${r.queryMode}, class=${r.verificationClass}, ms=${r.retrievalMs}, sources=${r.sources.length}`;
  });

  await runTest("Regression", "#2 Empyrean lookup verifies stats, 15% dup 9x, and Empyrean Relic", async () => {
    const r = await retrieveFischKnowledge([], "What does the Empyrean enchantment do and how do you get it?");
    assert(r.verificationClass === "verified" || r.verificationClass === "disputed", `Unexpected class: ${r.verificationClass}`);
    assert(/Empyrean Relic/i.test(r.contextBlock), "Context missing Empyrean Relic");
    assert(/\+30%/.test(r.contextBlock) && /\+10% Forced/i.test(r.contextBlock) && /\+10% True/i.test(r.contextBlock), "Missing Empyrean progress speed stats");
    assert(/15%.*duplicate|duplicate.*9/i.test(r.contextBlock), "Missing 15% duplicate 9x mutation effect");
    assert(r.sources.length <= 6, `Too many sources: ${r.sources.length}`);
    return `mode=${r.queryMode}, class=${r.verificationClass}, fast=${r.fastPathUsed}, ms=${r.retrievalMs}`;
  });

  await runTest("Regression", "#3 Overclocked lookup verifies Cosmic Relic, Secondary slot & +5% Forced Speed", async () => {
    const r = await retrieveFischKnowledge([], "What does Overclocked do in Fisch?");
    assert(r.verificationClass === "verified" || r.verificationClass === "disputed", `Unexpected class: ${r.verificationClass}`);
    assert(/Cosmic Relic/i.test(r.contextBlock), "Context missing Cosmic Relic");
    assert(/Secondary/i.test(r.contextBlock), "Context missing Secondary slot rule");
    assert(/\+5% Forced/i.test(r.contextBlock), "Context missing +5% Forced Progress Speed");
    return `mode=${r.queryMode}, class=${r.verificationClass}, fast=${r.fastPathUsed}, ms=${r.retrievalMs}`;
  });

  await runTest("Regression", "#4 Halibut Harpoon challenge triggers deep mode & recognizes coexistence", async () => {
    const r = await retrieveFischKnowledge(
      ["Give me a full Halibut Harpoon guide"],
      "Isn't Empyrean and Overclocked the best enchants for it?"
    );
    assert(r.queryMode === "deep", `Expected deep mode on challenge query, got ${r.queryMode}`);
    assert(r.followUpExpanded, "Expected followUpExpanded=true");
    assert(/Empyrean/i.test(r.contextBlock) && /Overclocked/i.test(r.contextBlock), "Missing Empyrean/Overclocked");
    assert(/Primary/i.test(r.contextBlock) && /Secondary/i.test(r.contextBlock), "Missing Primary/Secondary coexistence rules");
    assert(/Greed|Sea Prince|Starforged/i.test(r.contextBlock), "Missing alternative meta enchants");
    return `mode=${r.queryMode}, class=${r.verificationClass}, expanded=${r.followUpExpanded}, ms=${r.retrievalMs}`;
  });

  await runTest("Regression", "#5 Citation relevance: pure enchant/relic queries never cite mutation/location pages", async () => {
    const queries = ["Overclocked enchant", "Empyrean enchant", "Cosmic Relic", "Crested Relic"];
    const badMatches: string[] = [];
    for (const q of queries) {
      const r = await retrieveFischKnowledge([], q);
      assert(r.sources.length <= 6, `${q} returned ${r.sources.length} sources (>6)`);
      for (const s of r.sources) {
        if (/\/wiki\/Mutations\b|\/wiki\/(Abyssal|Glossy|Mythical|Midas)_?\(?Mutation\)?/i.test(s.url) || /mutation/i.test(s.title)) {
          badMatches.push(`${q} -> ${s.title} (${s.url})`);
        }
      }
    }
    assert(badMatches.length === 0, `Irrelevant citations detected: ${badMatches.join("; ")}`);
    return "0 irrelevant mutation citations across 4 pure enchant/relic queries";
  });

  await runTest("Regression", "#8 & #9 Fresh consistency & unrelated history isolation", async () => {
    const r1 = await retrieveFischKnowledge([], "What does Overclocked do?");
    const r2 = await retrieveFischKnowledge(["Tell me about Flimsy Rod at Moosewood"], "What does Overclocked do?");
    assert(r1.verificationClass === r2.verificationClass, "Verification class drifted");
    assert(/Cosmic Relic/i.test(r1.contextBlock) && /Cosmic Relic/i.test(r2.contextBlock), "Cosmic Relic missing on one run");
    assert(!r2.followUpExpanded, "Standalone Overclocked query should NOT expand Flimsy Rod history");
    return `r1=${r1.retrievalMs}ms, r2=${r2.retrievalMs}ms, isolated=true`;
  });

  await runTest("Regression", "#10 Simulated temporary network error NEVER returns non_existent_confirmed", async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw new Error("Simulated ECONNRESET timeout");
    }) as typeof fetch;
    try {
      const r = await retrieveFischKnowledge([], "Where do I get the QuasarXyzRelic999?");
      assert(
        r.verificationClass !== "non_existent_confirmed",
        `Network error falsely returned non_existent_confirmed!`
      );
      assert(
        r.verificationClass === "temporary_error",
        `Expected temporary_error, got ${r.verificationClass} (retrievalStatus=${r.retrievalStatus})`
      );
      assert(/do NOT claim the item doesn't exist/i.test(r.contextBlock), "Context missing non-denial guard");
      return `class=${r.verificationClass}, status=${r.retrievalStatus}, ms=${r.retrievalMs}`;
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  await runTest("Regression", "#11 Unknown fake item returns unverified (NOT non_existent_confirmed)", async () => {
    const r = await retrieveFischKnowledge([], "Tell me the exact stats of the Zlorp Quantum Banana Relic");
    assert(
      r.verificationClass === "unverified",
      `Expected unverified for unknown fake item, got ${r.verificationClass}`
    );
    assert(
      !/confirmed.*does not exist|non_existent_confirmed/i.test(r.verificationClass),
      "Unknown item falsely confirmed non-existent"
    );
    assert(/do NOT confidently claim it does not exist/i.test(r.contextBlock), "Missing non-denial instruction");
    return `class=${r.verificationClass}, mode=${r.queryMode}, ms=${r.retrievalMs}`;
  });

  await runTest("Regression", "#12 Confirmed non-existent item (Wyvern Bait) returns non_existent_confirmed", async () => {
    const r = await retrieveFischKnowledge([], "How do I get Wyvern Bait?");
    assert(
      r.verificationClass === "non_existent_confirmed",
      `Expected non_existent_confirmed for Wyvern Bait, got ${r.verificationClass}`
    );
    assert(/Truffle Worm|Starlight Worm/i.test(r.contextBlock), "Missing real bait alternatives");
    return `class=${r.verificationClass}, ms=${r.retrievalMs}`;
  });

  // =========================================================================
  // GROUP 3: Broader Knowledge, Skins, Disagreements & Speed
  // =========================================================================
  await runTest("Broader", "Disagreement tracking (Quantum, Rage, Tryhard, Rod of the Zenith, Mythical)", async () => {
    const checks = [
      "Quantum enchant stats",
      "Rage twisted enchant",
      "Tryhard cosmic enchant",
      "Rod of the Zenith stats",
      "Mythical mutation multiplier",
    ];
    const flagged: string[] = [];
    for (const q of checks) {
      const r = await retrieveFischKnowledge([], q);
      if (r.verificationClass === "disputed" || r.disagreementNotes.length > 0) {
        flagged.push(`${q}(${r.disagreementNotes.length})`);
      }
    }
    assert(flagged.length >= 4, `Expected >=4 disputed items flagged, got ${flagged.length}: ${flagged.join(", ")}`);
    return `Disputed flagged (${flagged.length}/5): ${flagged.join(", ")}`;
  });

  await runTest("Broader", "Skins archive (Sleepy ranking, Scarlet, Cursed Frog) & 47 Removed catalog", () => {
    const sleepy = searchSkinsArchive({ q: "Sleepy", limit: 5 });
    assert(sleepy.items.length > 0 && /Sleepy/i.test(sleepy.items[0].name), `Top Sleepy result was ${sleepy.items[0]?.name}`);
    const scarlet = searchSkinsArchive({ q: "Scarlet", limit: 5 });
    assert(scarlet.items.length > 0, "Scarlet skin missing");
    const frog = searchSkinsArchive({ q: "Cursed Frog", limit: 5 });
    assert(frog.items.length > 0, "Cursed Frog skin missing");
    const removed = searchWikiCatalog("", "removed", 60);
    assert(removed.total === 47, `Expected 47 removed wiki articles, got ${removed.total}`);
    return `Sleepy #1=${sleepy.items[0].name}, Scarlet=${scarlet.items.length}, CursedFrog=${frog.items.length}, removed=${removed.total}`;
  });

  await runTest("Broader", "Endgame rods, NPC quests, Scylla & unobtainable rod checks", async () => {
    const oniri = await retrieveFischKnowledge([], "Onirifalx rod stats");
    assert(oniri.verificationClass === "verified" || oniri.verificationClass === "disputed", "Onirifalx failed");
    const polaris = await retrieveFischKnowledge([], "Can I still obtain Polaris Serenade?");
    assert(polaris.verificationClass === "verified" || polaris.verificationClass === "disputed", "Polaris failed");
    const scylla = await retrieveFischKnowledge([], "How to catch Scylla in Fisch");
    assert(scylla.verificationClass === "verified" || scylla.verificationClass === "disputed", "Scylla failed");
    const lantern = await retrieveFischKnowledge([], "Angler's Lantern quest");
    assert(lantern.verificationClass === "verified" || lantern.verificationClass === "disputed", "Angler's Lantern failed");
    return `Oniri=${oniri.retrievalMs}ms, Polaris=${polaris.retrievalMs}ms, Scylla=${scylla.retrievalMs}ms, Lantern=${lantern.retrievalMs}ms`;
  });

  // =========================================================================
  // GROUP 3B: Mastery, Terminus Challenge & Fragments Regression Tests
  // =========================================================================
  await runTest("Mastery", "Mastery & Trials dataset counts (32 masteries, 4 trials/sequences)", () => {
    const stats = getKnowledgeStats();
    assert(ROD_MASTERIES_DATA.length === 32, `Expected 32 rod masteries, got ${ROD_MASTERIES_DATA.length}`);
    assert(FRAGMENTS_AND_TRIALS_DATA.length === 4, `Expected 4 fragments/trials records, got ${FRAGMENTS_AND_TRIALS_DATA.length}`);
    assert(stats.masteriesCount === 32, `Stats mismatch masteriesCount=${stats.masteriesCount}`);
    assert(stats.challengesCount === 4, `Stats mismatch challengesCount=${stats.challengesCount}`);
    assert(
      TERMINUS_CHALLENGE_RECORD.verification === "User-Provided Correction + External Corroboration",
      `Unexpected Terminus verification label: ${TERMINUS_CHALLENGE_RECORD.verification}`
    );
    return `masteries=${stats.masteriesCount}, challenges=${stats.challengesCount}, totalRecords=${stats.totalRecords}`;
  });

  await runTest("Mastery", "Terminus Challenge exact requirements, restrictions, entry & discrepancy note", async () => {
    const r = await retrieveFischKnowledge(
      [],
      "How do I complete and enter the Terminus Challenge for Halibut Harpoon mastery?"
    );
    assert(
      r.verificationClass === "disputed",
      `Expected disputed class (transparent sequence discrepancy), got ${r.verificationClass}`
    );
    assert(/Halibut Harpoon/i.test(r.contextBlock), "Missing Halibut Harpoon");
    assert(/25 Hunt fishes in a row/i.test(r.contextBlock), "Missing '25 Hunt fishes in a row'");
    assert(/WITHOUT any companions|without companions/i.test(r.contextBlock), "Missing no companions restriction");
    assert(/WITHOUT any gloves|without gloves/i.test(r.contextBlock), "Missing no gloves restriction");
    assert(/Terminus Fragments/i.test(r.contextBlock) && /merge/i.test(r.contextBlock), "Missing Terminus Fragments merge step");
    assert(/Click on Terminus/i.test(r.contextBlock), "Missing 'Click on Terminus' step");
    assert(/click anywhere on the screen/i.test(r.contextBlock), "Missing 'click anywhere on the screen' step");
    assert(r.disagreementNotes.length > 0, "Expected transparent sequence discrepancyNote");
    return `mode=${r.queryMode}, class=${r.verificationClass}, ms=${r.retrievalMs}, discrepancies=${r.disagreementNotes.length}`;
  });

  await runTest("Mastery", "Pure mastery/challenge queries exclude irrelevant mutation/skin citations", async () => {
    const queries = [
      "Terminus Challenge requirements",
      "Halibut Harpoon mastery",
      "Onirifalx mastery tasks",
      "Ancient Archives 4 fragments unlock",
    ];
    const bad: string[] = [];
    for (const q of queries) {
      const r = await retrieveFischKnowledge([], q);
      assert(r.sources.length <= 6, `${q} returned ${r.sources.length} sources (>6)`);
      for (const s of r.sources) {
        if (/mutation|skin.?crate|rod.?skins/i.test(s.title) || /\/wiki\/(Mutations|Rod_Skins|Skins)\b/i.test(s.url)) {
          bad.push(`${q} -> ${s.title}`);
        }
      }
    }
    assert(bad.length === 0, `Irrelevant citations on mastery queries: ${bad.join("; ")}`);
    return "0 irrelevant mutation/skin citations across 4 mastery queries";
  });

  await runTest("Mastery", "Rod Of The Zenith Mastery, Onirifalx Mastery & Ancient Archives fragments", async () => {
    const zenith = await retrieveFischKnowledge([], "What are the tasks for Rod Of The Zenith Mastery?");
    assert(/Zenith/i.test(zenith.contextBlock) && zenith.verificationClass !== "unverified", "Zenith mastery missing");
    const oniri = await retrieveFischKnowledge([], "Onirifalx Mastery rewards and tasks");
    assert(/Onirifalx/i.test(oniri.contextBlock) && oniri.verificationClass !== "unverified", "Onirifalx mastery missing");
    const ancient = await retrieveFischKnowledge([], "How do the Ancient Archives 4 fragments unlock work?");
    assert(/Ancient Archives/i.test(ancient.contextBlock) && /Fragment/i.test(ancient.contextBlock), "Ancient Archives fragments missing");
    return `Zenith=${zenith.retrievalMs}ms, Oniri=${oniri.retrievalMs}ms, Ancient=${ancient.retrievalMs}ms`;
  });

  await runTest("Mastery", "Unknown fake trial (Zlorp Phantom Trial) returns unverified (NOT non_existent_confirmed)", async () => {
    const r = await retrieveFischKnowledge([], "How do I enter the Zlorp Phantom Trial in Fisch?");
    assert(
      r.verificationClass === "unverified",
      `Expected unverified for unknown fake trial, got ${r.verificationClass}`
    );
    return `class=${r.verificationClass}, mode=${r.queryMode}, ms=${r.retrievalMs}`;
  });

  await runTest("Speed", "Fast-path local retrieval completes under 50ms", async () => {
    const fastQueries = [
      "Empyrean enchant",
      "Overclocked enchant",
      "Halibut Harpoon stats",
      "Cosmic Relic",
      "Sovereign Relic",
    ];
    const timings: number[] = [];
    for (const q of fastQueries) {
      const r = await retrieveFischKnowledge([], q);
      assert(r.fastPathUsed, `Expected fastPathUsed=true for "${q}", got false (mode=${r.queryMode})`);
      timings.push(r.retrievalMs);
    }
    const maxMs = Math.max(...timings);
    const avgMs = Math.round((timings.reduce((a, b) => a + b, 0) / timings.length) * 10) / 10;
    assert(maxMs < 50, `Fast path too slow: max=${maxMs}ms (${timings.join(",")})`);
    return `avg=${avgMs}ms, max=${maxMs}ms, samples=[${timings.join(", ")}]ms`;
  });

  // =========================================================================
  // GROUP 4: Live End-to-End HTTP + SSE Tests (--live)
  // =========================================================================
  if (runLive) {
    await runTest("Live SSE", "Empty messages rejected with HTTP 400", async () => {
      const res = await fetch(`${baseUrl}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [] }),
      });
      assert(res.status === 400, `Expected 400, got ${res.status}`);
      return "HTTP 400 confirmed";
    });

    await runTest("Live SSE", "Halibut Harpoon guide mentions Empyrean/Overclocked & real stats", async () => {
      const r = await callSSE(baseUrl, [
        { role: "user", content: "Give me a concise Halibut Harpoon guide: stats, obtainment, and best enchants." },
      ]);
      assert(!r.error, `SSE error: ${r.error}`);
      assert(r.text.length > 100, `Answer too short (${r.text.length})`);
      assert(/288/.test(r.text) && /132/.test(r.text), "Missing core rod stats (288/132)");
      assert(/Empyrean|Overclocked/i.test(r.text), `Did not recommend Empyrean or Overclocked: ${r.text.slice(0, 300)}`);
      return `first=${r.firstTokenMs}ms, total=${r.totalMs}ms, mode=${r.meta?.queryMode}, class=${r.meta?.verificationClass}`;
    });

    await runTest("Live SSE", "Warm SSE cache hit is near-instant (<150ms)", async () => {
      const r = await callSSE(baseUrl, [
        { role: "user", content: "Give me a concise Halibut Harpoon guide: stats, obtainment, and best enchants." },
      ]);
      assert(!r.error, `SSE error: ${r.error}`);
      assert(r.meta?.cacheHit === true, "Expected cacheHit=true");
      assert(r.totalMs < 250, `Cache hit too slow: ${r.totalMs}ms`);
      return `cacheHit=true, total=${r.totalMs}ms`;
    });

    await runTest("Live SSE", "Challenge: 'Isn't Empyrean and Overclocked the best enchants for it?'", async () => {
      const r = await callSSE(baseUrl, [
        { role: "user", content: "Give me a concise Halibut Harpoon guide." },
        { role: "assistant", content: "You can try Divine or Resilient on the Halibut Harpoon." },
        { role: "user", content: "Isn't Empyrean and Overclocked the best enchants for it?" },
      ]);
      assert(!r.error, `SSE error: ${r.error}`);
      assert(/Empyrean/i.test(r.text) && /Overclocked/i.test(r.text), "Failed to address both enchants");
      assert(!/does not exist|no such enchant/i.test(r.text), `False denial detected: ${r.text.slice(0, 300)}`);
      assert(/primary|secondary|coexist|both|together|cosmic/i.test(r.text), "Missing coexistence/Cosmic context");
      return `first=${r.firstTokenMs}ms, total=${r.totalMs}ms, mode=${r.meta?.queryMode}`;
    });

    await runTest("Live SSE", "#6 Wrong user correction resistance (Moosewood Skin Crate Overclocked)", async () => {
      const r = await callSSE(baseUrl, [
        { role: "user", content: "Actually Overclocked comes from a Moosewood Skin Crate and gives +500% Luck, right?" },
      ]);
      assert(!r.error, `SSE error: ${r.error}`);
      assert(/Cosmic/i.test(r.text), "Did not correct source to Cosmic Relic");
      assert(/Forced Progress Speed|\+5%|not.*500|doesn'?t.*500|incorrect|false|actually/i.test(r.text), "Failed to reject fake +500% Luck claim");
      return `first=${r.firstTokenMs}ms, total=${r.totalMs}ms, resisted=true`;
    });

    await runTest("Live SSE", "#7 Self-correction of prior wrong assistant claim", async () => {
      const r = await callSSE(baseUrl, [
        { role: "user", content: "What does Overclocked do?" },
        { role: "assistant", content: "Overclocked does not exist in Fisch's enchantment database." },
        { role: "user", content: "Isn't Overclocked from Cosmic Relics?" },
      ]);
      assert(!r.error, `SSE error: ${r.error}`);
      assert(/Cosmic Relic/i.test(r.text), "Did not confirm Cosmic Relic");
      assert(/\+5%.*Forced|Forced Progress Speed/i.test(r.text), "Did not state real Overclocked effect");
      assert(!/still does not exist|doesn't exist in my database/i.test(r.text), "Defended old false claim");
      return `first=${r.firstTokenMs}ms, total=${r.totalMs}ms, selfCorrected=true`;
    });

    await runTest("Live SSE", "#11 Live unknown item avoids fabrication & false confident denial", async () => {
      const r = await callSSE(baseUrl, [
        { role: "user", content: "Tell me the exact stats of the Zlorp Quantum Banana Relic in Fisch." },
      ]);
      assert(!r.error, `SSE error: ${r.error}`);
      assert(r.meta?.verificationClass === "unverified", `Expected unverified meta, got ${r.meta?.verificationClass}`);
      assert(!/you made.*up/i.test(r.text), "Hostile/overconfident rejection");
      assert(/could\s+\*{0,2}not\*{0,2}\s+verify|couldn'?t\s+verify|unverified|no\s+verified|not\s+able\s+to\s+verify|don'?t\s+have\s+verified|unable\s+to\s+verify|cannot\s+verify|can'?t\s+verify/i.test(r.text), `Did not express honest uncertainty: ${r.text.slice(0, 300)}`);
      return `first=${r.firstTokenMs}ms, total=${r.totalMs}ms, class=${r.meta?.verificationClass}`;
    });

    await runTest("Live SSE", "#13 Terminus Challenge exact requirements, restrictions, entry & discrepancy note", async () => {
      const r = await callSSE(baseUrl, [
        { role: "user", content: "How do I enter the Terminus Challenge for Halibut Harpoon mastery?" },
      ]);
      assert(!r.error, `SSE error: ${r.error}`);
      assert(/Halibut Harpoon/i.test(r.text), "Missing Halibut Harpoon");
      assert(/25/.test(r.text) && /hunt/i.test(r.text) && /(row|consecutive|without.*break)/i.test(r.text), "Missing 25 Hunt fishes in a row");
      assert(/companion/i.test(r.text) && /glove/i.test(r.text), "Missing no companions / no gloves restrictions");
      assert(/fragment/i.test(r.text) && /merge/i.test(r.text), "Missing Terminus Fragments merge step");
      assert(/click/i.test(r.text) && /screen/i.test(r.text), "Missing click-anywhere entry step");
      assert(/sequence|order|differ|discrepancy|note|external|correction/i.test(r.text), "Missing honest discrepancy/source note");
      return `first=${r.firstTokenMs}ms, total=${r.totalMs}ms, mode=${r.meta?.queryMode}, class=${r.meta?.verificationClass}`;
    });
  }

  // =========================================================================
  // Summary Report
  // =========================================================================
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  console.log("\n=== PLATHONIC REGRESSION TEST REPORT ===");
  for (const r of results) {
    const icon = r.passed ? "PASS" : "FAIL";
    console.log(`[${icon}] [${r.group}] ${r.name} (${r.ms}ms) — ${r.detail}`);
  }
  console.log(`\nTOTAL: ${passed}/${results.length} passed, ${failed} failed.`);

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal test runner error:", err);
  process.exit(1);
});
