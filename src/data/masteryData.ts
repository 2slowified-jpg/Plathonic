// Comprehensive Roblox Fisch Mastery, Special Challenges, Fragments & Trials Dataset
// Single source of truth for PLATHONIC's knowledge engine and Mastery & Trials explorer.
// Every record distinguishes confirmed wiki facts, user-provided corrections, external multi-source
// corroboration, and known sequence/wording discrepancies.

export type MasteryVerification =
  | "Wiki Verified"
  | "User-Provided Correction + External Corroboration"
  | "Multi-Source Guide (Wiki Outdated)";

export interface MasteryQuestEntry {
  id: string;
  rodName: string;
  aliases?: string[];
  difficulty: "Starter" | "Mid-Game" | "Late-Game" | "Endgame" | "Extreme Trial";
  tasks: string[];
  restrictions?: string[];
  rewards: string[];
  fragmentOrKeyItem?: string;
  verification: MasteryVerification;
  discrepancyNote?: string;
  sourceUrl: string;
  sourceLabel: string;
  lastVerified: string;
}

export interface ChallengeAndFragmentRecord {
  id: string;
  name: string;
  aliases: string[];
  type: "Challenge / Trial" | "Fragment / Merging" | "Unlock Sequence";
  associatedRodOrArea: string;
  coreRequirements: string[];
  restrictions: string[];
  exactEntrySequence: string[];
  userSuppliedFacts?: string[];
  externalContext?: string[];
  rewards?: string[];
  discrepancyNote?: string;
  verification: MasteryVerification;
  sourceUrl: string;
  sourceLabel: string;
  lastVerified: string;
}

const VERIFIED = "Dec 2026";
const WIKI_MASTERY = "https://fisch.fandom.com/wiki/Mastery";
const FISCHIPEDIA_HALIBUT = "https://fischipedia.org/wiki/Halibut_Harpoon";

export const MASTERY_SYSTEM_OVERVIEW = {
  lastVerified: VERIFIED,
  sourceUrl: WIKI_MASTERY,
  summary: [
    "Rod Mastery is a multi-step quest system tied to specific fishing rods (31 older rods listed on Fisch Wiki's outdated Mastery page plus newer endgame masteries such as the Halibut Harpoon Mastery and Terminus Challenge).",
    "Completing a rod's mastery tasks permanently upgrades that rod's passives/stats and grants cosmetics such as Golden skins, special skins (e.g., Flak Krakenling), lanterns, bobbers, titles, C$, or boats.",
    "Some endgame masteries include special Trials / Challenges with strict equipment restrictions (e.g., Terminus Challenge requires beating 25 Hunt fishes in a row without breaks, with NO Companions and NO Gloves equipped).",
    "Because Fisch Wiki's Mastery page is tagged Outdated and lacks newer rod masteries like Halibut Harpoon / Terminus, PLATHONIC combines the live wiki table with verified external sources and clearly labeled user-provided corrections — never claiming a mastery challenge does not exist just because it is missing from the wiki table.",
  ],
};

export const TERMINUS_CHALLENGE_RECORD: ChallengeAndFragmentRecord = {
  id: "terminus-challenge",
  name: "Terminus Challenge",
  aliases: [
    "terminus",
    "terminus fragment",
    "terminus fragments",
    "halibut harpoon mastery",
    "halibut mastery",
    "terminus trial",
    "terminus gauntlet",
    "terminus boss rush",
  ],
  type: "Challenge / Trial",
  associatedRodOrArea: "Halibut Harpoon (Mastery)",
  coreRequirements: [
    "Part of completing the Halibut Harpoon's mastery.",
    "Beat 25 Hunt fishes in a row without any breaks.",
    "Use your Terminus Fragments and merge them together to obtain Terminus.",
  ],
  restrictions: [
    "Must be completed WITHOUT any companions equipped.",
    "Must be completed WITHOUT any gloves equipped.",
    "Must be done with the Halibut Harpoon.",
    "25 Hunt fishes must be beaten consecutively in a single run without breaks (failing any fish resets the streak).",
  ],
  exactEntrySequence: [
    "Merge your Terminus Fragments together to obtain Terminus.",
    "Click on Terminus.",
    "Click anywhere on the screen to enter the Terminus Challenge.",
  ],
  userSuppliedFacts: [
    "The Terminus Challenge is part of completing the Halibut Harpoon's mastery.",
    "You must beat 25 Hunt fishes in a row without any breaks.",
    "You must do this without companions and without gloves.",
    "After completing the requirement, you use your Terminus Fragments and merge them together to obtain Terminus.",
    "Click on Terminus, then click anywhere on the screen to enter the Terminus Challenge.",
  ],
  externalContext: [
    "Multiple independent community guides (Fischipedia, games.gg, sportskeeda, cixgaming) corroborate that the Halibut Harpoon mastery consists of 4 steps, where the first 3 riddle quests each grant 1 Terminus Fragment (3 total to merge into Terminus): (1) '500 Suggestions' — catch 5 Limited (blue-named) fish in regular casting mode; (2) 'These are Pufferfish?' — catch Hadal Halibut, Hadal Greenland Halibut, and Hadal Hoarfrost Halibut; (3) 'They fly now?' — catch 1 Hadal Wyvern during a Wyvern Hunt Above the Clouds.",
    "External guides also confirm the Terminus Challenge is a 25-boss Hunt fish gauntlet with NO Companions and NO Gloves allowed (failing resets the run while keeping the Terminus item). Reported mastery completion rewards across those guides include the Terminus Lantern, Flak Krakenling skin, and upgraded Halibut Harpoon fish weight / harpoon passive enhancements.",
    "External strategy guides recommend Primary Empyrean (or Piercing) + Secondary Overclocked (or Crested) to handle heavy progress-lock scaling during the gauntlet.",
  ],
  rewards: [
    "Advances / completes Halibut Harpoon mastery (external guides report Flak Krakenling skin, Terminus Lantern, and passive weight buff upgrade from +20% to +35%).",
  ],
  discrepancyNote:
    "Sequence wording note: User-provided correction states 'After completing the requirement, you use your Terminus Fragments and merge them together to obtain Terminus; click on Terminus, then click anywhere on the screen to enter the Terminus Challenge.' External guides (Fischipedia / games.gg / cixgaming) describe earning 3 Terminus Fragments from the first 3 mastery quests, merging them to create Terminus, and then activating Terminus to start the 25-Hunt-fish challenge. Both agree on the core requirements (Halibut Harpoon mastery, 25 Hunt fishes in a row without breaks, no companions, no gloves, merge fragments into Terminus). Do NOT invent unverified NPCs, locations, or extra steps beyond what is stated above.",
  verification: "User-Provided Correction + External Corroboration",
  sourceUrl: FISCHIPEDIA_HALIBUT,
  sourceLabel: "User Correction + Fischipedia / Multi-Source Guides",
  lastVerified: VERIFIED,
};

export const FRAGMENTS_AND_TRIALS_DATA: ChallengeAndFragmentRecord[] = [
  TERMINUS_CHALLENGE_RECORD,
  {
    id: "ancient-archives-fragments",
    name: "Ancient Archives 4-Fragment Unlock Puzzle",
    aliases: [
      "ancient archives",
      "ancient isle fragments",
      "deep sea fragment",
      "solar fragment",
      "earth fragment",
      "ancient fragment",
      "crafting altar unlock",
    ],
    type: "Fragment / Merging",
    associatedRodOrArea: "Ancient Isle — Ancient Archives Crafting Altar",
    coreRequirements: [
      "Collect 4 unique fragments around Ancient Isle: Deep Sea Fragment, Solar Fragment, Earth Fragment, and Ancient Fragment.",
      "Deep Sea Fragment is found underwater beneath the lower waterfall (bring diving gear).",
      "Solar Fragment, Earth Fragment, and Ancient Fragment are obtained via Ancient Isle exploration/fishing.",
      "Wait for or trigger an Eclipse event (Eclipse Totem works).",
    ],
    restrictions: [
      "The fragment door puzzle can ONLY be activated during an Eclipse event.",
      "Use a Glider inside to cross broken bridge gaps safely.",
    ],
    exactEntrySequence: [
      "Enter the cave behind the lower waterfall on Ancient Isle and climb down the rope into the puzzle room.",
      "Place each of the 4 fragments onto its matching pedestal/statue on the pressure plates.",
      "Rotate each fragment statue to face toward you during an active Eclipse.",
      "Once unlocked, the heavy stone door stays open permanently, granting access to the Ancient Archives Crafting Altar.",
    ],
    rewards: [
      "Permanent access to the Crafting Altar to craft rods, spears, and harpoons using materials (Mythical Driftwood, Amethyst, Magic Thread, Ruby, Scrap Metal, etc.), C$, and level requirements.",
    ],
    verification: "Wiki Verified",
    sourceUrl: "https://fisch.fandom.com/wiki/Ancient_Archives",
    sourceLabel: "Fisch Wiki (Ancient Archives)",
    lastVerified: VERIFIED,
  },
  {
    id: "keepers-altar-sovereign-trial",
    name: "Keeper's Altar Power Burst & Sovereign Pillar Ritual",
    aliases: [
      "power burst",
      "sovereign ritual",
      "sovereign pillars",
      "keeper level",
      "keeper's altar pillars",
      "sovereign crafting",
    ],
    type: "Unlock Sequence",
    associatedRodOrArea: "Keeper's Altar (Sovereign Dual-Slot Enchanting)",
    coreRequirements: [
      "Obtain a Sovereign Relic and supporting Pillar Relics (Enchant, Exalted, Cosmic, Quest, Twisted, or Limited Relics).",
      "Trigger a Power Burst at the Keeper's Altar.",
    ],
    restrictions: [
      "Sovereign Dual-Slot enchants REPLACE BOTH your active Primary and Secondary enchantments.",
      "Additional Affixes require Keeper Level 4+ and slotting corresponding Quest/Twisted/Limited Relics into pillars.",
    ],
    exactEntrySequence: [
      "Travel to the Keeper's Altar beneath Statue of Sovereignty.",
      "Wait for or initiate a Power Burst state at the altar.",
      "Place the Sovereign Relic alongside your desired Pillar Relic(s): Enchant Relic → Crown tier, Exalted Relic → Might tier, Cosmic Relic → Spirit tier.",
      "Apply to receive your Dual-Slot Sovereign enchantment (plus Affixes if Keeper Level 4+ pillars are filled).",
    ],
    rewards: [
      "Dual-Slot Sovereign enchantments (Monarch/Titan/Emperor Crown, Sovereign/Ascendant/Mythic Might, Starforged/Celestial/Astral Spirit) plus optional Affixes.",
    ],
    verification: "Wiki Verified",
    sourceUrl: "https://fisch.fandom.com/wiki/Enchantments",
    sourceLabel: "Fisch Wiki (Enchantments)",
    lastVerified: VERIFIED,
  },
  {
    id: "halibut-harpoon-unlock-questline",
    name: "Dr. Monty's Halibut Harpoon Unlock Questline",
    aliases: [
      "dr monty",
      "monty's lab",
      "electric boogaloo",
      "restricted halibut harpoon",
      "pufferfish abroad",
      "the final hoard",
    ],
    type: "Unlock Sequence",
    associatedRodOrArea: "Monty's Lab (The Deep) — Halibut Harpoon",
    coreRequirements: [
      "Reach Level 1,000 and visit Dr. Monty in Monty's Lab (The Deep).",
      "Solve 3 riddles: 'Hubbermeisterchen', '13,388.82 C$', and 'Orange'.",
      "Complete all 6 quest stages including a 5-hour real-world wait and 500 Perfect Catches on Pufferfish.",
      "Pay the final 50,000,000 C$ fee to unrestrict the Halibut Harpoon.",
    ],
    restrictions: [
      "Level 1,000 prerequisite.",
      "Quest 3 enforces a 5 real-world hour intermission.",
      "Quest 6 requires Perfect Catching 25 Bathyal, 25 Thalassic, and 25 Hadal Pufferfish.",
    ],
    exactEntrySequence: [
      "Quest 1 (Pufferfish Abroad): Catch 10 each of Pufferfish, Flying, Blight, Pufferflute, Pyrite, Carrot Pufferfish, and Mustard.",
      "Quest 2 (Mutated Pufferfish): Log 10 Perfect Catches each across 24 mutation/rod pairings.",
      "Quest 3 (Intermission): Wait 5 real-world hours and return to Dr. Monty.",
      "Quest 4 (Electric Boogaloo): Catch required mutated Pufferfish across 25 rare rod/event conditions.",
      "Quest 5: Receive the Restricted Halibut Harpoon and log 500 Perfect Catches on Pufferfish.",
      "Quest 6 (The Final Hoard): Perfect Catch 25 Bathyal, 25 Thalassic, and 25 Hadal Pufferfish, then pay 50,000,000 C$.",
    ],
    rewards: ["Unrestricted Halibut Harpoon (Stage 10 hybrid rod / harpoon gun)."],
    verification: "Multi-Source Guide (Wiki Outdated)",
    sourceUrl: FISCHIPEDIA_HALIBUT,
    sourceLabel: "Fischipedia + Fisch Wiki",
    lastVerified: VERIFIED,
  },
];

export const ROD_MASTERIES_DATA: MasteryQuestEntry[] = [
  // Featured Endgame Mastery (User-Corrected + Externally Corroborated)
  {
    id: "mastery-halibut-harpoon",
    rodName: "Halibut Harpoon",
    aliases: ["halibut mastery", "terminus challenge", "terminus fragment"],
    difficulty: "Extreme Trial",
    tasks: [
      "Step 1 ('500 Suggestions' — external guide detail): Catch 5 Limited (blue-named) fish using the Halibut Harpoon in regular casting mode.",
      "Step 2 ('These are Pufferfish?' — external guide detail): Catch Hadal Halibut, Hadal Greenland Halibut, and Hadal Hoarfrost Halibut.",
      "Step 3 ('They fly now?' — external guide detail): Catch 1 Hadal Wyvern during a Wyvern Hunt Above the Clouds.",
      "Terminus Challenge (User-Provided Core Facts): Beat 25 Hunt fishes in a row without any breaks, without companions and without gloves. Merge your Terminus Fragments together to obtain Terminus, click on Terminus, then click anywhere on the screen to enter the Terminus Challenge.",
    ],
    restrictions: [
      "Terminus Challenge: NO Companions equipped.",
      "Terminus Challenge: NO Gloves equipped.",
      "25 Hunt fishes must be beaten consecutively without any breaks.",
      "External guides note regular casting mode is required for Step 1 mastery catches.",
    ],
    rewards: [
      "Terminus Fragments (3 merged into Terminus)",
      "External guides report: Flak Krakenling skin, Terminus Lantern, and permanent passive fish weight upgrade (+20% → +35%).",
    ],
    fragmentOrKeyItem: "Terminus Fragments → Terminus",
    verification: "User-Provided Correction + External Corroboration",
    discrepancyNote:
      "User-supplied phrasing places merging Terminus Fragments into Terminus and clicking Terminus (then anywhere on screen) after completing the requirement; external guides describe gathering 3 fragments from Steps 1–3, merging into Terminus, and then running the 25-boss gauntlet. Both sources agree completely on the 25 Hunt fish streak, no breaks, no companions, and no gloves.",
    sourceUrl: FISCHIPEDIA_HALIBUT,
    sourceLabel: "User Correction + Fischipedia / Multi-Source Guides",
    lastVerified: VERIFIED,
  },
  // All 31 Rods parsed directly from live fisch.fandom.com/wiki/Mastery
  {
    id: "mastery-abyssal-specter-rod",
    rodName: "Abyssal Specter Rod",
    difficulty: "Late-Game",
    tasks: [
      "Use Conception Conch 50 times.",
      "Catch 200 fish with Crab Cages.",
      "Catch 1 Phantom Megalodon with the Abyssal mutation using the Abyssal Specter Rod.",
    ],
    rewards: ["Ghostly Conch Bobber", "Ghostly Trapper title", "+10% Weight Buff, +10% Abyssal Rate, +5% Progress Speed", "Golden Abyssal Specter Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-aurora-rod",
    rodName: "Aurora Rod",
    difficulty: "Mid-Game",
    tasks: [
      "Catch 70 fish with the Aurora mutation using the Aurora Rod.",
      "Catch 25 Captain's Goldfish with the Aurora mutation using the Aurora Rod.",
      "Use the Aurora Totem 3 times.",
    ],
    rewards: ["35,000 C$ and 50 Aurora Bait", "Aurora Light lantern", "+30% Lure Speed, +10% Aurora Rate", "Golden Aurora Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-blade-of-glorp",
    rodName: "Blade Of Glorp",
    difficulty: "Late-Game",
    tasks: [
      "Perfect Catch 250 fish with the Blade Of Glorp.",
      "Sell 150 Gleebous fish.",
      "Catch 10 Gleebous Enchant Relics with the Blade Of Glorp.",
    ],
    rewards: ["+1 UFO for laser to strike & +10% Gleebous Rate", "UFO Of Glorp bobber", "Glorply title", "Golden Blade Of Glorp skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-destiny-rod",
    rodName: "Destiny Rod",
    difficulty: "Late-Game",
    tasks: [
      "Catch 100 fish that are Shiny and Sparkling using the Destiny Rod.",
      "Perfect Catch 150 Sparkling fish using the Destiny Rod.",
      "Catch 200 Shiny Legendary and Mythical fish using the Destiny Rod.",
    ],
    rewards: ["+25% Progress Speed", "Destiny title", "Dark Destiny skin", "Golden Destiny Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-duskwire",
    rodName: "Duskwire",
    difficulty: "Endgame",
    tasks: [
      "Catch 100 fish with the Serene mutation using the Duskwire.",
      "Perfect Catch 1,000 fish using the Duskwire.",
      "Catch 2,000 Legendary and Mythical fish with the Chaotic mutation using the Duskwire.",
    ],
    rewards: ["+20% Chaotic & +3% Serene (+7% on perfect catches) Rate", "Dusk title", "Dusk Bobber", "Golden Duskwire skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-elder-mossripper",
    rodName: "Elder Mossripper",
    difficulty: "Endgame",
    tasks: [
      "Catch 300 Legendary and Mythical fish with the Shrouded mutation using the Elder Mossripper.",
      "Catch 150 fish with the Mossy mutation and a perfect cast using the Elder Mossripper.",
      "Catch 5 Elder Mossjaw with a perfect cast using the Elder Mossripper.",
    ],
    rewards: ["Doubled Mossjaw Passive Catch Rate", "Mossjaw boat", "Elder Spirit skin", "Golden Elder Mossripper skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-ethereal-prism-rod",
    rodName: "Ethereal Prism Rod",
    difficulty: "Endgame",
    tasks: [
      "Sell 350 Shimmering Silverside, Crystal Corydoras, Ruby Rasbora, and Prismatic Parrotfish.",
      "Catch 250 fish with the Prismize mutation and a perfect cast using the Ethereal Prism Rod.",
      "Catch 20 Crystallized Seadragon with the Prismize mutation and a perfect cast using the Ethereal Prism Rod.",
    ],
    rewards: ["Prismatic Gem bobber", "Ethereal title", "+10% Progress Speed, +5% Lure Speed, +10% Prismize Rate", "Golden Ethereal Prism Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-evil-pitchfork",
    rodName: "Evil Pitchfork",
    difficulty: "Endgame",
    tasks: [
      "Catch 5 Enchant Relics with the Evil mutation using the Evil Pitchfork.",
      "Catch 100 fish with the Evil mutation and a perfect cast using the Evil Pitchfork.",
      "Perfect Catch 3 Colossal Ancient Dragons with the Evil Pitchfork.",
    ],
    rewards: ["5× Value → 10× Value passive upgrade", "Evil title", "Voidpiercer skin", "Golden Evil Pitchfork skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-flimsy-rod",
    rodName: "Flimsy Rod",
    difficulty: "Starter",
    tasks: ["Catch 20 fish using the Flimsy Rod.", "Catch 8 fish with a perfect cast using the Flimsy Rod.", "Sell 10 fish."],
    rewards: ["2,500 C$", "5,000 XP", "20 Seaweed bait", "Golden Flimsy Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-heavens-rod",
    rodName: "Heaven's Rod",
    difficulty: "Late-Game",
    tasks: [
      "Catch 50 fish using Heaven's Rod.",
      "Catch 100 Legendary fish using Heaven's Rod.",
      "Catch 50 Exotic fish with the Heavenly mutation using Heaven's Rod.",
    ],
    rewards: ["Heavenly Angler title", "+10% Progress Speed", "Heavenly Breeze skin", "Golden Heaven's Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-kings-rod",
    rodName: "Kings Rod",
    difficulty: "Mid-Game",
    tasks: [
      "Catch 50 Mythical and Legendary fish using Kings Rod.",
      "Sell 3 Great White Shark, Whale Shark, and Great Hammerhead Shark.",
      "Catch 8 Megalodon using Kings Rod.",
      "Appraise 150 Megalodon.",
    ],
    rewards: ["55,000 C$", "King of the Seas title", "+10% Size, +20% Progress Speed", "XL Kings Rod skin", "Golden Kings Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-magnet-rod",
    rodName: "Magnet Rod",
    difficulty: "Starter",
    tasks: [
      "Catch 50 Bait Crates using the Magnet Rod.",
      "Catch 75 Quality Bait Crates using the Magnet Rod.",
      "Use Magnet bait 50 times.",
    ],
    rewards: ["20,000 C$", "+70% Lure Speed", "Magnet boat", "Golden Magnet Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-midas-rod",
    rodName: "Midas Rod",
    difficulty: "Mid-Game",
    tasks: [
      "Catch 25 Mythical and Legendary fish with the Midas mutation using the Midas Rod.",
      "Catch 50 fish with the Midas mutation and a perfect cast using the Midas Rod.",
    ],
    rewards: ["75,000 C$", "+30% Resilience, +10% Progress Speed", "Golden Midas Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-mythical-rod",
    rodName: "Mythical Rod",
    difficulty: "Mid-Game",
    tasks: [
      "Catch 70 fish with the Mythical mutation using the Mythical Rod.",
      "Appraise 100 fish.",
      "Perfect Catch 100 fish using the Mythical Rod.",
    ],
    rewards: ["35,000 C$ and 115 Coral bait", "Founders Rainbow bobber", "+35% Lure Speed, +5% Mythical Rate", "Golden Mythical Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-no-life-rod",
    rodName: "No-Life Rod",
    difficulty: "Endgame",
    tasks: [
      "Perfect Catch 500 fish with the Hexed mutation using the No-Life Rod.",
      "Sell 20 Scylla.",
      "Catch 500 fish using the No-Life Rod.",
    ],
    rewards: ["Hexed Luminescence lantern", "Lifeless Merchant title", "+25% Progress Speed, +0.05 Control, +10% Lure Speed", "Golden No-Life Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-onirifalx",
    rodName: "Onirifalx",
    difficulty: "Extreme Trial",
    tasks: [
      "Catch 1 each of the 5 required emoji-denoted species using the Onirifalx.",
      "Perfect Catch 15 Scylla using the Onirifalx.",
      "Perfect Catch 500 Floppy using the Onirifalx.",
      "Appraise 500 Floppy.",
      "Catch 10,000 fish using the Onirifalx.",
    ],
    rewards: ["XL Onirifalx skin", "The Greatest title", "Floppy Bobber", "Floppinator skin", "Pure Strength passive upgrade", "Golden Onirifalx skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-rotd",
    rodName: "Rod Of The Depths",
    difficulty: "Mid-Game",
    tasks: [
      "Catch 5 Enchant Relics using the Rod Of The Depths.",
      "Appraise 100 Ancient Depth Serpents.",
      "Catch 20 Ancient Depth Serpents using the Rod Of The Depths.",
    ],
    rewards: ["Abyssal Fischer title", "Abyssal Glow lantern", "Increased Spirit Catch Frequency", "Golden Rod Of The Depths skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-roeo",
    rodName: "Rod Of The Exalted One",
    difficulty: "Late-Game",
    tasks: [
      "Catch 1 Exalted Relic using the Rod Of The Exalted One.",
      "Catch 3 Exalted Relics using the Rod Of The Exalted One.",
      "Catch 10 Exalted Relics using the Rod Of The Exalted One.",
    ],
    rewards: ["25,000 C$ + 75,000 C$", "Tiny chance to fish Song of the Deep directly", "Golden Rod Of The Exalted One skin"],
    fragmentOrKeyItem: "Song of the Deep (passive unlock)",
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-roff",
    rodName: "Rod Of The Forgotten Fang",
    difficulty: "Endgame",
    tasks: [
      "Catch 20 Megalodon using the Rod Of The Forgotten Fang.",
      "Catch 15 Ancient Megalodon using the Rod Of The Forgotten Fang.",
      "Catch 2 Phantom Megalodon using the Rod Of The Forgotten Fang.",
    ],
    rewards: ["Forgotten title", "Ancient Megalodon boat", "Increased Megalodon Catch Frequency", "Golden Rod Of The Forgotten Fang skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-rotz",
    rodName: "Rod Of The Zenith",
    difficulty: "Late-Game",
    tasks: [
      "Perfect Catch 3 Crowned Anglerfish using the Rod Of The Zenith.",
      "Catch 100 Legendary and Mythical fish with the Wrath mutation using the Rod Of The Zenith.",
      "Perfect Catch 1 Scylla with the Rod Of The Zenith.",
    ],
    rewards: ["Mini Crowned Anglerfish boat", "Wrath title", "+20% Progress Speed", "Golden Rod Of The Zenith skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-ruinous-oath",
    rodName: "Ruinous Oath",
    difficulty: "Endgame",
    tasks: [
      "Catch 1,000 fish with the Mastered mutation using the Ruinous Oath.",
      "Catch 5 Cataclysmic fish using the Ruinous Oath.",
      "Perfect Catch 2 Colossal Ethereal Dragons using the Ruinous Oath.",
    ],
    rewards: ["+15% Fish Size", "Ruined title", "Ethereal Bobber", "Golden Ruinous Oath skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-seraphic-rod",
    rodName: "Seraphic Rod",
    difficulty: "Endgame",
    tasks: [
      "Catch 1,000 fish with the Blessed mutation using the Seraphic Rod.",
      "Perfect Catch 20 Apex fish with the Seraphic Rod.",
      "Perfect Catch 1,000 fish using the Seraphic Rod.",
    ],
    rewards: ["Blessed Gleam lantern", "Blessing title", "+8% Shiny & Sparkling chance, +0.05 Control, +5% Blessed chance", "Golden Seraphic Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-spiritbinder",
    rodName: "Spiritbinder",
    difficulty: "Endgame",
    tasks: [
      "Catch 500 fish with the Spirit mutation using the Spiritbinder.",
      "Perfect Catch 1,000 fish using the Spiritbinder.",
      "Catch 100 Secret fish using the Spiritbinder.",
    ],
    rewards: ["Passive fish every 45 seconds", "Spirit title", "Spirit Bobber", "Golden Spiritbinder skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-steady-rod",
    rodName: "Steady Rod",
    difficulty: "Starter",
    tasks: [
      "Catch 25 Manta Ray using the Steady Rod.",
      "Catch 5 Colossal Squid using the Steady Rod.",
      "Sell 50 fish.",
    ],
    rewards: ["5,000 C$", "Steady Conqueror title", "+30% Lure Speed, +10% Progress Speed", "Golden Steady Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-summit-rod",
    rodName: "Summit Rod",
    difficulty: "Mid-Game",
    tasks: [
      "Use the Avalanche Totem 1 time.",
      "Catch 75 Icebeard Shark and Borealis Snapper using the Summit Rod.",
      "Catch 15 Ice Anchovy with the Blighted mutation using the Summit Rod.",
    ],
    rewards: ["125,000 C$", "+25% Lure Speed, +5% Rate to each Mutation", "Mountain title", "Golden Summit Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-sunken-rod",
    rodName: "Sunken Rod",
    difficulty: "Mid-Game",
    tasks: [
      "Catch 20 fish with the Sunken mutation using the Sunken Rod.",
      "Appraise 50 fish.",
      "Perfect Catch 100 fish using the Sunken Rod.",
    ],
    rewards: ["2,500 C$", "Sunken Sailor title", "+35% Lure Speed, +5% Sunken Rate"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-boom-ball",
    rodName: "The Boom Ball",
    difficulty: "Mid-Game",
    tasks: ["Catch 1,000 fish with the Exploded mutation using The Boom Ball."],
    rewards: ["Guaranteed Explosions with sound boost", "Golden The Boom Ball skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-trident-rod",
    rodName: "Trident Rod",
    difficulty: "Mid-Game",
    tasks: [
      "Catch 25 Captain's Goldfish with the Atlantean mutation using the Trident Rod.",
      "Use Seaweed bait 120 times.",
      "Catch 3 Sea Mine with Crab Cages.",
      "Catch 200 Mythical and Legendary fish using the Trident Rod.",
    ],
    rewards: ["Atlantean Pontoon boat", "Poseidon's Light lantern", "125,000 C$", "Boomer title", "+35% Lure Speed", "Golden Trident Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-tryhard-rod",
    rodName: "Tryhard Rod",
    difficulty: "Extreme Trial",
    tasks: [
      "Catch 5,000 fish using the Tryhard Rod.",
      "Sell 10,000 fish.",
      "Perfect Catch 30 fish using the Tryhard Rod.",
    ],
    rewards: ["Tryhard Lantern", "Tryhard Bobber", "+20% Lure Speed, +25% Progress Speed", "Golden Tryhard Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-wisdom-rod",
    rodName: "Wisdom Rod",
    difficulty: "Starter",
    tasks: [
      "Appraise 50 fish.",
      "Catch 50 fish using the Wisdom Rod.",
      "Catch 200 Mythical and Exotic fish using the Wisdom Rod.",
    ],
    rewards: ["150,000 XP + 300,000 XP", "Double XP gained from Passive", "Golden Wisdom Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
  {
    id: "mastery-zeus-rod",
    rodName: "Zeus Rod",
    difficulty: "Late-Game",
    tasks: [
      "Catch 25 Zeus' Herald using the Zeus Rod while the Rapid Catcher ability is active.",
      "Use the Zeus Storm Totem 3 times.",
      "Catch 300 fish with the Electric Shock mutation using the Zeus Rod.",
    ],
    rewards: ["750,000 C$", "Silver Bolt skin", "+10% Progress Speed", "Golden Zeus Rod skin"],
    verification: "Wiki Verified",
    sourceUrl: WIKI_MASTERY,
    sourceLabel: "Fisch Wiki (Mastery)",
    lastVerified: VERIFIED,
  },
];
