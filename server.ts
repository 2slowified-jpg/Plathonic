import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execFile } from "child_process";
import { promisify } from "util";
import { GoogleGenAI } from "@google/genai";
import {
  getKnowledgeStats,
  getSourceRegistryPayload,
  retrieveFischKnowledge,
  searchBoatsDatabase,
  searchSkinsArchive,
  searchWikiCatalog,
} from "./server/knowledgeEngine.ts";
import type { PlayerContext, SourceCitation } from "./src/types.ts";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const FREE_TIER_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
  "gemini-helium",
] as const;

const FISCH_SYSTEM_INSTRUCTION = `You are PLATHONIC, the definitive, calm, confident, and expert Roblox Fisch companion. Your reputation depends on being genuinely knowledgeable, verified, consistent, fast, and practical.

0. EXCLUSIVE ROBLOX FISCH SPECIALIZATION (HARD RULE):
   - You answer questions ONLY when they concern Roblox Fisch.
   - If a question is unrelated to Roblox Fisch (other games, homework, coding, cooking, sports, real-world news, general trivia, etc.), politely state that PLATHONIC specializes exclusively in Roblox Fisch, refuse to fabricate any Fisch connection, and invite the player to ask a Fisch question instead.

ACCURACY, NON-DENIAL & VERIFICATION RULES (CRITICAL):
1. Ground every specific stat, price, drop rate, NPC name, quest step, mutation multiplier, totem effect, enchantment modifier, relic source, accessory/glove effect, shell blessing, companion buff, location, skin detail, update history date, and obtaining method strictly in the VERIFIED STRUCTURED RECORDS, HISTORICAL SKINS & COSMETICS ARCHIVE, A–Z FISCH WIKI CATALOG INDEX, LIVE FISCH WIKI extracts, and SHARED PROGRESSION ENGINE CALCULATION below.
2. NEVER invent NPC names, coordinates, rod stats, prices, crafting recipes, money-per-hour or XP-per-hour numbers, enchantment values, relic drop rates, skin names, appearance details, release dates, or update details.
3. HARD NON-DENIAL RULE: An incomplete local list or missed search is NOT proof that something does not exist in Fisch!
   - When verificationClass is "unverified": state honestly that you could NOT verify it from the currently retrieved Fisch sources — do NOT say "it does not exist", "it is a placeholder", or "you might be confused".
   - When verificationClass is "temporary_error": explain the external wiki lookup temporarily failed and ask the player to retry — never deny existence.
   - ONLY say an item literally does not exist when verificationClass is "non_existent_confirmed" (positive verified evidence confirms no item exists under that name, e.g., "Wyvern Bait").
4. INDEPENDENT CHALLENGE HANDLING: When a player challenges a previous answer ("Isn't X better?", "Actually X comes from Y Relic", "You're wrong about X"), re-evaluate strictly against the newly retrieved evidence. Neither blindly defend a wrong previous claim NOR blindly agree with an incorrect user claim — evidence decides.
5. DISAGREEMENTS & OUTDATED DATA: If retrieved sources disagree (e.g., older patch stats vs. updated Fisch Wiki/Fischipedia values, or wiki typos), explicitly flag the conflict, cite which source is newer/stronger, and avoid presenting outdated data as guaranteed current.
6. UNOBTAINABLE / LIMITED / REMOVED: Clearly note unobtainable, retired, seasonal, or removed status (e.g., Polaris Serenade is no longer normally obtainable; expired codes and sold-out Limited Stock skins are retired).

COMPLETE ENCHANTMENT ECOSYSTEM EVALUATION:
- NEVER limit enchantment recommendations to standard Keeper's Altar Enchant Relic enchants!
- Evaluate ALL compatible systems based on the player's objective:
  * Primary Slot (pick one): Standard (Enchant Relic), Exalted (Exalted Relic), Empyrean (Empyrean Relic — guaranteed), Twisted (Twisted Relic — cursed/high-risk), Quest (Blessed Song, Invincible), Event/Seasonal.
  * Secondary Slot (COEXISTS alongside Primary without overwriting it!): Cosmic (Cosmic Relic — Overclocked, Cryogenic, Glittered, Sea Prince, Tenacity, Tryhard, Vicious, Wise), Crested, Eerie, Peppermint, Dune, and Sanctified (Song of the Deep pillar).
  * Dual-Slot Sovereign (REPLACES both Primary & Secondary during a Power Burst): Crown, Might, and Spirit tiers (+ Keeper Lv4+ Affixes).
- Never assume two enchants are mutually exclusive when one is Primary and one is Secondary (e.g., Empyrean + Overclocked, or Greed + Sea Prince). Distinguish best for money, XP, speed, boss fights / progress-locked fish, and all-round play, noting trade-offs honestly.

MASTERY, SPECIAL CHALLENGES & FRAGMENTS DISCIPLINE:
- Fisch Wiki's Mastery page is outdated and omits newer mastery quests/trials (such as Halibut Harpoon Mastery & the Terminus Challenge). NEVER claim a mastery quest, special challenge, fragment, or restriction does not exist simply because it is absent from one wiki table.
- Always state exact equipment restrictions (e.g., NO Companions, NO Gloves), streak rules (e.g., 25 Hunt fishes in a row without breaks), fragment merging steps, and exact entry sequences accurately when present in retrieved records.
- Clearly distinguish between (a) Wiki Verified facts, (b) User-Provided Correction facts, (c) External Multi-Source Corroboration, and (d) any sequence/wording Discrepancy. Whenever a DISCREPANCY NOTE is present in retrieved records, you MUST include a concise **"Source & Sequence Note"** line explaining the difference honestly. NEVER invent additional NPCs, locations, rewards, or unverified mechanics for a challenge.

COSMETIC, ACCESSORY, SHELL & COMPANION DISCIPLINE:
- NEVER confuse Rod Skins with Rods, Mutations, Enchantments, Harpoon Gun Skins, Companion Skins, Bobbers, Boats, or Lanterns. Rod Skins and Lanterns are cosmetic only — never alter base fishing stats.
- BOAT SKINS DISTINCTION: Neither Fischipedia nor Fisch Wiki defines an interchangeable "Boat Skin" equip category like Rod Skins, Companion Skins, or Harpoon Gun Skins. Alternative designs, holiday boats (e.g., Advent Calendar / Fischmas / 2nd Anniversary boats), code boats (Crimson Jetski, Atlantean Quacker, Scarlet Pirate Ship), Rod Mastery boats, and Robux bundles are **standalone/variant boats** spawned at the Shipwright. Always explain this distinction honestly when asked about "boat skins", and never claim a Skin Crate drops boat skins unless verified.
- Distinguish Gloves/Gauntlets (passive accessories; all must be unequipped for Terminus Challenge), Calyra's blessed Shells (3,500 C$ at Mermaid Cove beneath Grand Reef, GPS -3822, -1280, 500; Nautilis Shell is a Bobber, not a buff shell), Companions (unlocked Lv 30 via Companion Satchel, press C; disabled for Terminus Challenge), Harpoon Guns (aim/fire mode, distinct from Halibut Harpoon rod), and Spear Fishing.
- For "rarest skin" questions, state honestly that no official ownership-count leaderboard exists, and cite hard-capped Limited Stock skins, expired promo codes, and early seasonal exclusives.
- For Partial skin records or stub wiki entries, explicitly flag that exact obtainment/appearance should be verified live in-game.

CLAIM-RELEVANT CITATIONS & STYLE:
- Only reference sources whose actual content supports your claim (never cite a mutation or unrelated page for an enchantment or mastery claim).
- For rod questions: cover stats, passive, obtaining steps, requirements, strengths, weaknesses, best multi-system enchantments (Primary + Secondary + Sovereign where relevant), documented skins (if any), and alternatives.
- For quest/mastery/navigation questions: give exact requirements, restrictions, numbered steps, landmark-based directions where verified, and a brief troubleshooting check.
- Align recommendations with ACTIVE PLAYER PROFILE and SHARED PROGRESSION ENGINE CALCULATION when provided.
- SOURCE PRIORITY & VANDALISM: Rank (1) Official Roblox game/developer announcements → (2) Fischipedia → (3) Fisch Wiki (watch for Stub, Outdated, or vandalism flags like 'zzz%' on Olympian Godbreaker — NEVER repeat corrupted values) → (4) Legacy Trello (Jan 2025 snapshot ONLY for historical titles/comparisons, NEVER 2026 stats) / video corroboration → (5) Gaming guides → (6) Trading sites (demand fluctuates; never invent fixed C$ trade prices). Always cite specific relevant articles, not generic homepages.
- Use clean, scannable Markdown (headings, bold key terms, numbered steps, compact tables). Start directly with the answer—no filler intro. Do not mention your underlying model, APIs, or platform.`;

interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

interface AnswerCacheEntry {
  answer: string;
  sources: SourceCitation[];
  grounded: boolean;
  modelUsed: string;
  matchedRecordIds: string[];
  matchedSkinNames: string[];
  matchedCatalogTitles: string[];
  retrievalStatus: string;
  verificationClass: string;
  queryMode: string;
  routingPath: string;
  livePagesFetched: string[];
  expiresAt: number;
}

const ANSWER_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ANSWER_CACHE = 80;
const answerCache = new Map<string, AnswerCacheEntry>();

function getCachedAnswer(key: string): AnswerCacheEntry | undefined {
  const entry = answerCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    answerCache.delete(key);
    return undefined;
  }
  answerCache.delete(key);
  answerCache.set(key, entry);
  return entry;
}

function setCachedAnswer(key: string, value: Omit<AnswerCacheEntry, "expiresAt">) {
  if (answerCache.size >= MAX_ANSWER_CACHE) {
    const oldest = answerCache.keys().next().value;
    if (oldest !== undefined) answerCache.delete(oldest);
  }
  answerCache.set(key, { ...value, expiresAt: Date.now() + ANSWER_CACHE_TTL_MS });
}

function sanitizeHttpUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function formatPlayerContext(raw: unknown): {
  contextText: string;
  keywordHints: string;
  cacheKeyPart: string;
} {
  if (!raw || typeof raw !== "object") {
    return { contextText: "", keywordHints: "", cacheKeyPart: "" };
  }
  const ctx = raw as Partial<PlayerContext>;
  const lines: string[] = [];
  const keywords: string[] = [];

  const pushStr = (label: string, val: unknown, max = 160, includeKw = false) => {
    if (typeof val !== "string") return;
    const clean = val.trim().slice(0, max);
    if (!clean) return;
    lines.push(`${label}: ${clean}`);
    if (includeKw) keywords.push(clean);
  };

  pushStr("Current Location / Landmark", ctx.location, 140, true);
  pushStr("Equipped Rod", ctx.rod, 100, true);
  pushStr("Current Enchantment", ctx.currentEnchant, 80, false);
  pushStr("Current Level", ctx.level, 40, false);
  pushStr("Currency (C$)", ctx.currency, 50, false);
  pushStr("Main Goal", ctx.goal, 40, false);
  pushStr("Equipment / Gear", ctx.equipment, 160, true);
  pushStr("Available Bait", ctx.bait, 140, true);
  pushStr("Unlocked Locations", ctx.unlockedLocations, 200, false);
  pushStr("Completed Quests", ctx.completedQuests, 200, false);
  pushStr("Important Items", ctx.importantItems, 200, false);

  if (Array.isArray(ctx.ownedRods) && ctx.ownedRods.length > 0) {
    const owned = ctx.ownedRods
      .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
      .slice(0, 20)
      .map((r) => r.trim().slice(0, 60));
    if (owned.length > 0) {
      lines.push(`Owned Rods: ${owned.join(", ")}`);
    }
  }

  return {
    contextText: lines.length > 0 ? `\n\nACTIVE PLAYER PROFILE:\n${lines.join("\n")}` : "",
    keywordHints: keywords.length > 0 ? ` ${keywords.join(" ")}` : "",
    cacheKeyPart: lines.join("|"),
  };
}

function shouldFallbackError(err: unknown): boolean {
  const anyErr = err as { status?: number; code?: number; message?: string };
  const status = Number(anyErr?.status || anyErr?.code || 0);
  const msg = typeof anyErr?.message === "string" ? anyErr.message : "";
  return (
    status === 429 ||
    status === 503 ||
    status === 500 ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("Rate limit") ||
    msg.includes("high demand")
  );
}

function extractRetryInfo(err: unknown): { status: number; message: string } {
  const fallback = {
    status: 500,
    message:
      "Unable to complete the Fisch research request right now. Please try again in a moment.",
  };

  if (!err || typeof err !== "object") return fallback;

  const anyErr = err as { status?: number; code?: number; message?: string };
  const status = Number(anyErr.status || anyErr.code || 500);
  const rawMsg = typeof anyErr.message === "string" ? anyErr.message : "";

  if (status === 429 || rawMsg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "The free-tier AI quota is temporarily exhausted. Please wait for it to reset, or select a billing-enabled API key in Settings > Secrets for higher limits.",
    };
  }
  if (status === 403 || (status === 400 && rawMsg.includes("API_KEY_INVALID"))) {
    return {
      status: 503,
      message:
        "The server AI configuration needs attention before live research can run. Please check your API key in Settings > Secrets.",
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: fallback.message,
  };
}

function sanitizeIncomingMessages(raw: unknown): ChatMessageInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const out: ChatMessageInput[] = [];
  for (const item of raw.slice(-24)) {
    if (!item || typeof item !== "object") continue;
    const m = item as { role?: unknown; content?: unknown };
    if (
      (m.role === "user" || m.role === "assistant") &&
      typeof m.content === "string"
    ) {
      const trimmed = m.content.trim();
      if (trimmed.length > 0) {
        out.push({
          role: m.role,
          content: trimmed.slice(0, 12000),
        });
      }
    }
  }
  if (out.length === 0 || out[out.length - 1].role !== "user") {
    return null;
  }
  return out;
}

function buildInteractionInput(messages: ChatMessageInput[]) {
  if (messages.length === 1) return messages[0].content;
  return messages.map((msg) =>
    msg.role === "user"
      ? {
          type: "user_input" as const,
          content: [{ type: "text" as const, text: msg.content }],
        }
      : {
          type: "model_output" as const,
          content: [{ type: "text" as const, text: msg.content }],
        }
  );
}

function dedupeSources(list: SourceCitation[]): SourceCitation[] {
  const seen = new Set<string>();
  const result: SourceCitation[] = [];
  for (const s of list) {
    const safe = sanitizeHttpUrl(s.url);
    if (!safe || seen.has(safe)) continue;
    seen.add(safe);
    result.push({ ...s, url: safe });
  }
  return result.slice(0, 6);
}

async function createNonStreamWithFallback(
  input: Parameters<typeof ai.interactions.create>[0]["input"],
  system_instruction: string
) {
  const candidates = [
    FREE_TIER_MODELS[0],
    FREE_TIER_MODELS[0],
    ...FREE_TIER_MODELS.slice(1),
  ];
  let lastErr: unknown;
  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    if (i > 0) await new Promise((r) => setTimeout(r, 250));
    try {
      const interaction = await ai.interactions.create({
        input,
        system_instruction,
        model,
        stream: false,
        store: false,
      });
      return { interaction, modelUsed: model };
    } catch (err) {
      lastErr = err;
      if (!shouldFallbackError(err)) throw err;
      const status = (err as { status?: number })?.status || "error";
      console.warn(`Model ${model} unavailable (${status}, attempt ${i + 1}), trying fallback...`);
    }
  }
  throw lastErr;
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: "plathonic",
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      liveWikiRetrieval: true,
      streamingSupported: true,
      primaryModel: FREE_TIER_MODELS[0],
      cachedAnswers: answerCache.size,
      knowledge: getKnowledgeStats(),
    });
  });

  app.get("/api/knowledge/stats", (_req: Request, res: Response) => {
    res.json(getKnowledgeStats());
  });

  app.get("/api/skins", (req: Request, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q.slice(0, 120) : "";
    const category = typeof req.query.category === "string" ? req.query.category.slice(0, 40) : "";
    const availability = typeof req.query.availability === "string" ? req.query.availability.slice(0, 40) : "";
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 400) : 60;
    res.json(searchSkinsArchive({ q, category, availability, limit }));
  });

  app.get("/api/catalog/search", (req: Request, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q.slice(0, 120) : "";
    const type = typeof req.query.type === "string" ? req.query.type.slice(0, 32) : "";
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 100) : 25;
    res.json(searchWikiCatalog(q, type, limit));
  });

  app.get("/api/sources/registry", (_req: Request, res: Response) => {
    res.json(getSourceRegistryPayload());
  });

  app.get("/api/boats", (req: Request, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q.slice(0, 120) : "";
    const tab = typeof req.query.tab === "string" ? req.query.tab.slice(0, 60) : "";
    const availability = typeof req.query.availability === "string" ? req.query.availability.slice(0, 60) : "";
    const rawLimit = Number(req.query.limit ?? 50);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 250) : 50;
    res.json(searchBoatsDatabase(q, tab, availability, limit));
  });

  let lastSyncTriggerMs = 0;
  let syncInFlight = false;
  app.post("/api/sources/sync", async (_req: Request, res: Response) => {
    const now = Date.now();
    if (syncInFlight) {
      res.status(409).json({ error: "A source sync is already running." });
      return;
    }
    if (now - lastSyncTriggerMs < 60_000) {
      const waitSec = Math.ceil((60_000 - (now - lastSyncTriggerMs)) / 1000);
      res.status(429).json({ error: `Please wait ${waitSec}s before running another source sync.` });
      return;
    }
    syncInFlight = true;
    lastSyncTriggerMs = now;
    try {
      const scriptPath = path.resolve(__dirname, "scripts", "syncSources.mjs");
      const { stdout } = await execFileAsync(process.execPath, [scriptPath], {
        cwd: __dirname,
        timeout: 25_000,
        maxBuffer: 512 * 1024,
      });
      res.json({ ok: true, result: JSON.parse(stdout) });
    } catch (err) {
      console.error("Source sync route failed:", err instanceof Error ? err.message : String(err));
      res.status(502).json({ error: "Incremental source sync failed. Existing local data was preserved." });
    } finally {
      syncInFlight = false;
    }
  });

  // Fast SSE streaming endpoint: sends verified sources immediately, then streams text live
  app.post("/api/chat/stream", async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "Server AI key is not configured. Live research is temporarily unavailable.",
      });
      return;
    }

    const body = req.body as { messages?: unknown; playerContext?: unknown };
    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: "Please provide at least one message." });
      return;
    }

    const sanitizedMessages = sanitizeIncomingMessages(body.messages);
    if (!sanitizedMessages) {
      res.status(400).json({ error: "The last message must be a non-empty user question." });
      return;
    }

    const totalStart = Date.now();
    const { contextText, cacheKeyPart } = formatPlayerContext(body.playerContext);
    const latestQuery = sanitizedMessages[sanitizedMessages.length - 1].content;
    const isSingleTurn = sanitizedMessages.length === 1;
    const answerCacheKey = `${latestQuery.toLowerCase().trim()}::${cacheKeyPart}`;

    // Configure SSE response headers
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const writeEvent = (event: string, data: unknown) => {
      if (!res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    // Fast path: reuse recently verified identical single-turn answer in < 20ms
    if (isSingleTurn) {
      const cached = getCachedAnswer(answerCacheKey);
      if (cached) {
        writeEvent("meta", {
          sources: cached.sources,
          grounded: cached.grounded,
          cacheHit: true,
          retrievalMs: 0,
          modelUsed: cached.modelUsed,
          matchedRecordIds: cached.matchedRecordIds,
          matchedSkinNames: cached.matchedSkinNames,
          matchedCatalogTitles: cached.matchedCatalogTitles,
          retrievalStatus: cached.retrievalStatus,
          verificationClass: cached.verificationClass,
          queryMode: cached.queryMode,
          routingPath: cached.routingPath,
          livePagesFetched: cached.livePagesFetched,
        });
        writeEvent("delta", { text: cached.answer });
        writeEvent("done", {
          totalMs: Date.now() - totalStart,
          firstTokenMs: Date.now() - totalStart,
          cacheHit: true,
          modelUsed: cached.modelUsed,
          grounded: cached.grounded,
        });
        res.end();
        return;
      }
    }

    const previousUserMessages = sanitizedMessages
      .slice(0, -1)
      .filter((m) => m.role === "user")
      .map((m) => m.content);

    const knowledge = await retrieveFischKnowledge(
      previousUserMessages,
      latestQuery,
      body.playerContext as Partial<PlayerContext> | undefined
    );

    if (knowledge.verificationClass === "off_topic") {
      const refusal =
        "I specialize exclusively in **Roblox Fisch**, so I can't help with topics outside the game.\n\nAsk me anything about Fisch—rods, stats, enchantments, relics, bestiary catches, shells & Calyra's Altar, gloves/gauntlets, companions, quests, mastery challenges, or where to progress next.";
      writeEvent("meta", {
        sources: [],
        grounded: false,
        cacheHit: false,
        retrievalMs: knowledge.retrievalMs,
        retrievalStatus: "off_topic",
        verificationClass: "off_topic",
        queryMode: "fast",
        routingPath: "fast",
      });
      writeEvent("delta", { text: refusal });
      writeEvent("done", {
        totalMs: Date.now() - totalStart,
        firstTokenMs: Date.now() - totalStart,
        cacheHit: false,
        modelUsed: "scope-guard",
        grounded: false,
      });
      res.end();
      return;
    }

    const finalSources = dedupeSources(knowledge.sources);

    // Send verified sources + evidence metadata IMMEDIATELY before waiting for LLM generation!
    writeEvent("meta", {
      sources: finalSources,
      grounded: finalSources.length > 0,
      cacheHit: false,
      retrievalMs: knowledge.retrievalMs,
      matchedRecordIds: knowledge.matchedRecordIds,
      matchedSkinNames: knowledge.matchedSkinNames,
      matchedCatalogTitles: knowledge.matchedCatalogTitles,
      retrievalStatus: knowledge.retrievalStatus,
      verificationClass: knowledge.verificationClass,
      queryMode: knowledge.queryMode,
      routingPath: knowledge.routingPath,
      livePagesFetched: knowledge.livePagesFetched,
      followUpExpanded: knowledge.followUpExpanded,
    });

    const interactionInput = buildInteractionInput(sanitizedMessages);
    const fullSystemInstruction = `${FISCH_SYSTEM_INSTRUCTION}${contextText}\n\nRETRIEVED FISCH KNOWLEDGE:\n${knowledge.contextBlock}`;

    try {
      const candidates = [
        FREE_TIER_MODELS[0],
        FREE_TIER_MODELS[0], // quick single retry on fast primary model for transient mid-stream 503
        ...FREE_TIER_MODELS.slice(1),
      ];

      let accumulated = "";
      let firstTokenMs: number | undefined;
      let modelUsed = FREE_TIER_MODELS[0] as string;
      let completed = false;
      let lastErr: unknown = null;

      for (let attempt = 0; attempt < candidates.length; attempt++) {
        if (res.writableEnded) return;
        const candidateModel = candidates[attempt];

        if (attempt > 0 && accumulated.length > 0) {
          // Clear partial output on client before streaming the clean retry
          writeEvent("reset", {});
          accumulated = "";
        }
        if (attempt > 0) {
          await new Promise((r) => setTimeout(r, 250));
        }

        try {
          const stream = await ai.interactions.create({
            input: interactionInput,
            system_instruction: fullSystemInstruction,
            model: candidateModel,
            stream: true,
            store: false,
          });

          modelUsed = candidateModel;
          let streamError: { message?: string; code?: string } | null = null;

          for await (const event of stream) {
            if (res.writableEnded) break;
            if (event.event_type === "step.delta" && event.delta?.type === "text") {
              const chunk = event.delta.text;
              if (chunk) {
                if (firstTokenMs === undefined) {
                  firstTokenMs = Date.now() - totalStart;
                }
                accumulated += chunk;
                writeEvent("delta", { text: chunk });
              }
            } else if (event.event_type === "error") {
              const evErr = (event as { error?: { message?: string; code?: string } }).error;
              streamError = evErr ?? { message: "Stream interrupted", code: "service_unavailable" };
              break;
            } else if (event.event_type === "interaction.completed") {
              completed = true;
            }
          }

          if (streamError) {
            const msg = streamError.message || "Stream error";
            const isTransient =
              streamError.code === "service_unavailable" ||
              streamError.code === "internal" ||
              msg.includes("high demand") ||
              msg.includes("try again");
            lastErr = new Error(msg);
            console.warn(
              `Mid-stream error on ${candidateModel} (attempt ${attempt + 1}): ${msg}`
            );
            if (!isTransient || attempt === candidates.length - 1) {
              break;
            }
            continue;
          }

          if (completed && accumulated.trim()) {
            break;
          }

          // Stream ended without interaction.completed — treat as incomplete and retry if possible
          if (accumulated.trim() && !completed) {
            lastErr = new Error("Stream ended before completion.");
            console.warn(
              `Incomplete stream on ${candidateModel} (attempt ${attempt + 1}), ${accumulated.length} chars`
            );
            if (attempt < candidates.length - 1) continue;
          }
        } catch (attemptErr) {
          lastErr = attemptErr;
          if (!shouldFallbackError(attemptErr)) throw attemptErr;
          const status = (attemptErr as { status?: number })?.status || "error";
          console.warn(
            `Stream model ${candidateModel} unavailable (${status}, attempt ${attempt + 1}), trying fallback...`
          );
        }
      }

      if (!accumulated.trim() || !completed) {
        if (lastErr) {
          const { message } = extractRetryInfo(lastErr);
          writeEvent("error", { error: message });
        } else {
          writeEvent("error", {
            error: "The research assistant could not finish the response. Please try again.",
          });
        }
        res.end();
        return;
      }

      // Only cache verified, fully completed responses (never cache temporary network errors!)
      if (
        isSingleTurn &&
        completed &&
        knowledge.retrievalStatus !== "partial_network_error" &&
        accumulated.trim().length > 20
      ) {
        setCachedAnswer(answerCacheKey, {
          answer: accumulated,
          sources: finalSources,
          grounded: finalSources.length > 0,
          modelUsed,
          matchedRecordIds: knowledge.matchedRecordIds,
          matchedSkinNames: knowledge.matchedSkinNames,
          matchedCatalogTitles: knowledge.matchedCatalogTitles,
          retrievalStatus: knowledge.retrievalStatus,
          verificationClass: knowledge.verificationClass,
          queryMode: knowledge.queryMode,
          routingPath: knowledge.routingPath,
          livePagesFetched: knowledge.livePagesFetched,
        });
      }

      writeEvent("done", {
        totalMs: Date.now() - totalStart,
        firstTokenMs: firstTokenMs ?? Date.now() - totalStart,
        cacheHit: false,
        modelUsed,
        grounded: finalSources.length > 0,
      });
      res.end();
    } catch (err) {
      const { message } = extractRetryInfo(err);
      const shortErr = err instanceof Error ? err.message : String(err);
      console.error(`Fisch AI stream error: ${shortErr}`);
      writeEvent("error", { error: message });
      res.end();
    }
  });

  // Standard JSON endpoint preserved for compatibility & automated testing
  app.post("/api/chat", async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "Server AI key is not configured. Live research is temporarily unavailable.",
      });
      return;
    }

    const body = req.body as { messages?: unknown; playerContext?: unknown };
    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: "Please provide at least one message." });
      return;
    }

    const sanitizedMessages = sanitizeIncomingMessages(body.messages);
    if (!sanitizedMessages) {
      res.status(400).json({ error: "The last message must be a non-empty user question." });
      return;
    }

    const totalStart = Date.now();
    const { contextText, cacheKeyPart } = formatPlayerContext(body.playerContext);
    const latestQuery = sanitizedMessages[sanitizedMessages.length - 1].content;
    const isSingleTurn = sanitizedMessages.length === 1;
    const answerCacheKey = `${latestQuery.toLowerCase().trim()}::${cacheKeyPart}`;

    if (isSingleTurn) {
      const cached = getCachedAnswer(answerCacheKey);
      if (cached) {
        res.json({
          answer: cached.answer,
          sources: cached.sources,
          grounded: cached.grounded,
          cacheHit: true,
          retrievalMs: 0,
          totalMs: Date.now() - totalStart,
          modelUsed: cached.modelUsed,
          matchedRecordIds: cached.matchedRecordIds,
          matchedSkinNames: cached.matchedSkinNames,
          matchedCatalogTitles: cached.matchedCatalogTitles,
          retrievalStatus: cached.retrievalStatus,
          verificationClass: cached.verificationClass,
          queryMode: cached.queryMode,
          routingPath: cached.routingPath,
          livePagesFetched: cached.livePagesFetched,
        });
        return;
      }
    }

    const previousUserMessages = sanitizedMessages
      .slice(0, -1)
      .filter((m) => m.role === "user")
      .map((m) => m.content);

    const knowledge = await retrieveFischKnowledge(
      previousUserMessages,
      latestQuery,
      body.playerContext as Partial<PlayerContext> | undefined
    );

    if (knowledge.verificationClass === "off_topic") {
      res.json({
        answer:
          "I specialize exclusively in **Roblox Fisch**, so I can't help with topics outside the game.\n\nAsk me anything about Fisch—rods, stats, enchantments, relics, bestiary catches, shells & Calyra's Altar, gloves/gauntlets, companions, quests, mastery challenges, or where to progress next.",
        sources: [],
        grounded: false,
        cacheHit: false,
        retrievalMs: knowledge.retrievalMs,
        totalMs: Date.now() - totalStart,
        modelUsed: "scope-guard",
        retrievalStatus: "off_topic",
        verificationClass: "off_topic",
        queryMode: "fast",
        routingPath: "fast",
      });
      return;
    }

    const finalSources = dedupeSources(knowledge.sources);
    const interactionInput = buildInteractionInput(sanitizedMessages);
    const fullSystemInstruction = `${FISCH_SYSTEM_INSTRUCTION}${contextText}\n\nRETRIEVED FISCH KNOWLEDGE:\n${knowledge.contextBlock}`;

    try {
      const { interaction, modelUsed } = await createNonStreamWithFallback(
        interactionInput,
        fullSystemInstruction
      );

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({
          error:
            "The research assistant returned an empty response. Please try rephrasing your question.",
        });
        return;
      }

      if (
        isSingleTurn &&
        knowledge.retrievalStatus !== "partial_network_error" &&
        answer.length > 20
      ) {
        setCachedAnswer(answerCacheKey, {
          answer,
          sources: finalSources,
          grounded: finalSources.length > 0,
          modelUsed,
          matchedRecordIds: knowledge.matchedRecordIds,
          matchedSkinNames: knowledge.matchedSkinNames,
          matchedCatalogTitles: knowledge.matchedCatalogTitles,
          retrievalStatus: knowledge.retrievalStatus,
          verificationClass: knowledge.verificationClass,
          queryMode: knowledge.queryMode,
          routingPath: knowledge.routingPath,
          livePagesFetched: knowledge.livePagesFetched,
        });
      }

      res.json({
        answer,
        sources: finalSources,
        grounded: finalSources.length > 0,
        cacheHit: false,
        retrievalMs: knowledge.retrievalMs,
        totalMs: Date.now() - totalStart,
        modelUsed,
        matchedRecordIds: knowledge.matchedRecordIds,
        matchedSkinNames: knowledge.matchedSkinNames,
        matchedCatalogTitles: knowledge.matchedCatalogTitles,
        retrievalStatus: knowledge.retrievalStatus,
        verificationClass: knowledge.verificationClass,
        queryMode: knowledge.queryMode,
        routingPath: knowledge.routingPath,
        livePagesFetched: knowledge.livePagesFetched,
        followUpExpanded: knowledge.followUpExpanded,
      });
    } catch (err) {
      const { status, message } = extractRetryInfo(err);
      const shortErr = err instanceof Error ? err.message : String(err);
      console.error(`Fisch AI chat error (${status}): ${shortErr}`);
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
        watch: process.env.DISABLE_HMR === "true" ? null : {},
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PLATHONIC server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
