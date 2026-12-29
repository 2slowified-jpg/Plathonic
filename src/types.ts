export type AppView = "home" | "rods" | "bestiary" | "locations" | "tools";

export type ProgressionStage =
  | "Beginner"
  | "Early-Game"
  | "Mid-Game"
  | "Late-Game"
  | "Endgame";

export type PlayerGoal =
  | "Money"
  | "Leveling"
  | "Rare Hunting"
  | "Boss Fights"
  | "Bestiary"
  | "All-Round";

export interface SourceCitation {
  url: string;
  title: string;
  domain: string;
  authority: "Official / Wiki" | "Guide Database" | "Community Source";
}

export interface ChatMeta {
  sources: SourceCitation[];
  grounded: boolean;
  cacheHit?: boolean;
  retrievalMs?: number;
  totalMs?: number;
  firstTokenMs?: number;
  modelUsed?: string;
  verificationClass?: string;
  queryMode?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  grounded?: boolean;
  timestamp: number;
  error?: boolean;
  retrievalMs?: number;
  totalMs?: number;
  cacheHit?: boolean;
  streaming?: boolean;
  verificationClass?: string;
  queryMode?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface PlayerContext {
  location: string;
  rod: string;
  level: string;
  currency?: string;
  ownedRods?: string[];
  currentEnchant?: string;
  equipment?: string;
  bait?: string;
  unlockedLocations?: string;
  completedQuests?: string;
  importantItems?: string;
  goal?: PlayerGoal | "";
}

export interface RodEntry {
  id: string;
  name: string;
  stage: ProgressionStage;
  lureSpeed: number;
  lureSpeedLabel: string;
  luck: number;
  luckLabel: string;
  control: number;
  resilience: number;
  maxWeight: string;
  maxWeightNumeric: number; // Infinity for unlimited
  priceLabel: string;
  priceNumeric: number; // 0 for free/quest reward
  levelReq: number;
  requirement: string;
  location: string;
  pools?: string;
  passive: string;
  obtaining: string[];
  recommendedEnchants: string[];
  bestFor: PlayerGoal[];
  pros: string[];
  cons: string[];
  nextUpgradeId?: string;
  lastVerified: string;
  sourceUrl: string;
  sourceLabel: string;
  note?: string;
}

export interface FishEntry {
  id: string;
  name: string;
  rarity: "Mythical" | "Exotic" | "Secret";
  location: string;
  eventCondition: string;
  preferredBait: string;
  weather: string;
  time: string;
  season: string;
  mechanicNote: string;
  lastVerified: string;
  sourceUrl: string;
  sourceLabel: string;
}

export interface BaitEntry {
  id: string;
  name: string;
  rarity: "Unusual" | "Legendary" | "Mythical" | "Exotic";
  preferredLuck: string;
  universalLuck: string;
  resilience: string;
  lureSpeed: string;
  obtaining: string;
  bestFor: string;
  lastVerified: string;
  sourceUrl: string;
  sourceLabel: string;
}

export interface MutationEntry {
  id: string;
  name: string;
  category: "Mutation" | "Permanent Attribute";
  multiplier: string;
  source: string;
  note: string;
  lastVerified: string;
  sourceUrl: string;
  sourceLabel: string;
}

export interface TotemEntry {
  id: string;
  name: string;
  effect: string;
  bestUse: string;
  lastVerified: string;
  sourceUrl: string;
  sourceLabel: string;
}

export interface EnchantEntry {
  id: string;
  name: string;
  effect: string;
  bestGoals: Array<"Money" | "Leveling" | "Rare Hunting" | "Boss Fights" | "All-Round">;
  idealRods: string[];
  reasoning: string;
  pros: string;
  cons: string;
  lastVerified: string;
  sourceUrl: string;
  sourceLabel: string;
}

export interface LocationEntry {
  id: string;
  name: string;
  region: string;
  access: string;
  landmarks: string[];
  npcs: string[];
  notableItems: string[];
  image?: string;
  lastVerified: string;
  sourceUrl: string;
  sourceLabel: string;
}

export interface QuestWalkthrough {
  id: string;
  title: string;
  category: "Item Unlock" | "Rod Quest" | "Event Prep" | "Progression" | "Boss / Mechanics";
  location: string;
  npc: string;
  prerequisites: string[];
  steps: string[];
  rewards: string;
  troubleshooting: string;
  lastVerified: string;
  sourceUrl: string;
  sourceLabel: string;
}

export interface FarmingSpotEntry {
  id: string;
  stage: ProgressionStage;
  focus: "Money" | "XP";
  location: string;
  target: string;
  requirements: string;
  limitations: string;
  recommendedSetup: string;
  lastVerified: string;
  sourceUrl: string;
  sourceLabel: string;
}
