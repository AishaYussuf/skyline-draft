export type Role = 'TOP' | 'JUNGLE' | 'MID' | 'BOT' | 'SUPPORT';

export type DamageType = 'AD' | 'AP' | 'HYBRID' | 'UTILITY';

export type Archetype = 'ENGAGE' | 'POKE' | 'PICK' | 'TEAMFIGHT' | 'SPLIT';

export type SeriesFormat = 'BO3' | 'BO5';

export type FearlessMode = 'GLOBAL' | 'TEAM_ONLY';

export type DraftSide = 'BLUE' | 'RED';

export type DraftActionType = 'BAN' | 'PICK';

export interface Champion {
  id: string;
  name: string;
  roles: Role[];
  damageType: DamageType;
  primaryArchetype: Archetype;
  engage: number; // 1-10
  frontline: number; // 1-10
  earlyPower: number; // 1-10
  lateScaling: number; // 1-10
  objectiveControl: number; // 1-10
  metaPriority: number; // 1-10
  tags: string[];
}

export interface DraftSlotDescriptor {
  index: number;
  phase: 1 | 2;
  side: DraftSide;
  type: DraftActionType;
  slotIndex: number;
  label: string;
}

export type TeamOwner = 'C9' | 'OPP';

export interface GameDraft {
  gameNumber: number;
  blueTeam: TeamOwner;
  blueBans: (string | null)[];
  redBans: (string | null)[];
  bluePicks: (string | null)[];
  redPicks: (string | null)[];
  winner: TeamOwner | null;
  notes: string;
}

export interface PlayerPoolEntry {
  championId: string;
  gamesPlayed: number;
  winRate: number;
  kda: number;
  priority: 'S' | 'A' | 'B';
}

export interface PlayerScouting {
  handle: string;
  role: Role;
  comfortDepth: number; // count of stage-ready champs
  fearlessVulnerability: 'LOW' | 'MEDIUM' | 'HIGH';
  pool: PlayerPoolEntry[];
}

export interface MacroTendencies {
  firstDrakePct: number;
  voidGrubsPct: number;
  firstBaronPct: number;
  avgGameMinutes: number;
  blueWinRate: number;
  redWinRate: number;
  goldDiffAt15: number;
  preferredTempo: 'EARLY_SKIRMISH' | 'BALANCED_CONTROL' | 'LATE_SCALING';
}

export interface SignatureCombo {
  champions: [string, string];
  winRate: number;
  note: string;
}

export interface TeamScoutingProfile {
  id: string;
  name: string;
  tag: string;
  region: string;
  patchWindow: string;
  source: 'DEMO' | 'GRID';
  seriesId?: string;
  macro: MacroTendencies;
  priorityBans: string[];
  signatureCombos: SignatureCombo[];
  roster: PlayerScouting[];
}

export interface FearlessLock {
  championId: string;
  lockedInGame: number;
  pickedBy: TeamOwner;
  side: DraftSide;
}

export interface CompositionMetrics {
  adCount: number;
  apCount: number;
  engageScore: number;
  frontlineScore: number;
  earlyScore: number;
  lateScore: number;
  objectiveScore: number;
  warnings: string[];
  strengths: string[];
  winCondition: string;
}

export interface DraftRecommendation {
  champion: Champion;
  totalScore: number;
  reasons: string[];
  scarcityAlert: boolean;
  opponentThreat: boolean;
}
