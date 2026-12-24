import { CHAMPIONS, getChampionById } from '../data/champions';
import { C9_BASELINE_COMFORT } from '../data/scoutingProfiles';
import {
  Champion,
  CompositionMetrics,
  DraftRecommendation,
  DraftSide,
  DraftSlotDescriptor,
  FearlessLock,
  FearlessMode,
  GameDraft,
  Role,
  SeriesFormat,
  TeamOwner,
  TeamScoutingProfile,
} from '../types/draft';

/**
 * Standard 20-step competitive LoL tournament draft sequence:
 * Phase 1 Bans (B-R-B-R-B-R) -> Phase 1 Picks (B1, R1-R2, B2-B3, R3) ->
 * Phase 2 Bans (R-B-R-B) -> Phase 2 Picks (R4, B4-B5, R5).
 */
export const DRAFT_SEQUENCE: DraftSlotDescriptor[] = [
  { index: 0, phase: 1, side: 'BLUE', type: 'BAN', slotIndex: 0, label: 'BB1' },
  { index: 1, phase: 1, side: 'RED', type: 'BAN', slotIndex: 0, label: 'RB1' },
  { index: 2, phase: 1, side: 'BLUE', type: 'BAN', slotIndex: 1, label: 'BB2' },
  { index: 3, phase: 1, side: 'RED', type: 'BAN', slotIndex: 1, label: 'RB2' },
  { index: 4, phase: 1, side: 'BLUE', type: 'BAN', slotIndex: 2, label: 'BB3' },
  { index: 5, phase: 1, side: 'RED', type: 'BAN', slotIndex: 2, label: 'RB3' },
  { index: 6, phase: 1, side: 'BLUE', type: 'PICK', slotIndex: 0, label: 'B1' },
  { index: 7, phase: 1, side: 'RED', type: 'PICK', slotIndex: 0, label: 'R1' },
  { index: 8, phase: 1, side: 'RED', type: 'PICK', slotIndex: 1, label: 'R2' },
  { index: 9, phase: 1, side: 'BLUE', type: 'PICK', slotIndex: 1, label: 'B2' },
  { index: 10, phase: 1, side: 'BLUE', type: 'PICK', slotIndex: 2, label: 'B3' },
  { index: 11, phase: 1, side: 'RED', type: 'PICK', slotIndex: 2, label: 'R3' },
  { index: 12, phase: 2, side: 'RED', type: 'BAN', slotIndex: 3, label: 'RB4' },
  { index: 13, phase: 2, side: 'BLUE', type: 'BAN', slotIndex: 3, label: 'BB4' },
  { index: 14, phase: 2, side: 'RED', type: 'BAN', slotIndex: 4, label: 'RB5' },
  { index: 15, phase: 2, side: 'BLUE', type: 'BAN', slotIndex: 4, label: 'BB5' },
  { index: 16, phase: 2, side: 'RED', type: 'PICK', slotIndex: 3, label: 'R4' },
  { index: 17, phase: 2, side: 'BLUE', type: 'PICK', slotIndex: 3, label: 'B4' },
  { index: 18, phase: 2, side: 'BLUE', type: 'PICK', slotIndex: 4, label: 'B5' },
  { index: 19, phase: 2, side: 'RED', type: 'PICK', slotIndex: 4, label: 'R5' },
];

export function createEmptyGameDraft(gameNumber: number, blueTeam: TeamOwner): GameDraft {
  return {
    gameNumber,
    blueTeam,
    blueBans: [null, null, null, null, null],
    redBans: [null, null, null, null, null],
    bluePicks: [null, null, null, null, null],
    redPicks: [null, null, null, null, null],
    winner: null,
    notes: '',
  };
}

export function createSeriesGames(format: SeriesFormat): GameDraft[] {
  const count = format === 'BO5' ? 5 : 3;
  return Array.from({ length: count }, (_, idx) =>
    createEmptyGameDraft(idx + 1, idx % 2 === 0 ? 'C9' : 'OPP'),
  );
}

/**
 * Computes all Fearless Draft lockouts active for `currentGameNumber` from prior games.
 * In GLOBAL Fearless (2025/2026 Tier-1 standard), any champion picked by either team in
 * games 1..(k-1) cannot be picked again by either team in game k.
 * In TEAM_ONLY Fearless, a champion is locked only for the team that previously picked it.
 */
export function getFearlessLocksForGame(
  games: GameDraft[],
  currentGameNumber: number,
  mode: FearlessMode,
  actingTeam?: TeamOwner,
): Map<string, FearlessLock> {
  const locks = new Map<string, FearlessLock>();

  for (const game of games) {
    if (game.gameNumber >= currentGameNumber) continue;

    const recordSide = (picks: (string | null)[], side: DraftSide) => {
      const owner: TeamOwner =
        side === 'BLUE' ? game.blueTeam : game.blueTeam === 'C9' ? 'OPP' : 'C9';

      if (mode === 'TEAM_ONLY' && actingTeam && owner !== actingTeam) {
        return;
      }

      for (const champId of picks) {
        if (!champId || locks.has(champId)) continue;
        locks.set(champId, {
          championId: champId,
          lockedInGame: game.gameNumber,
          pickedBy: owner,
          side,
        });
      }
    };

    recordSide(game.bluePicks, 'BLUE');
    recordSide(game.redPicks, 'RED');
  }

  return locks;
}

export function getUsedInCurrentGame(game: GameDraft): Set<string> {
  const used = new Set<string>();
  for (const list of [game.blueBans, game.redBans, game.bluePicks, game.redPicks]) {
    for (const id of list) {
      if (id) used.add(id);
    }
  }
  return used;
}

export function getActiveDraftSlot(game: GameDraft): DraftSlotDescriptor | null {
  for (const step of DRAFT_SEQUENCE) {
    const arr =
      step.type === 'BAN'
        ? step.side === 'BLUE'
          ? game.blueBans
          : game.redBans
        : step.side === 'BLUE'
          ? game.bluePicks
          : game.redPicks;

    if (!arr[step.slotIndex]) {
      return step;
    }
  }
  return null;
}

export function getTeamOwnerForSide(game: GameDraft, side: DraftSide): TeamOwner {
  return side === 'BLUE' ? game.blueTeam : game.blueTeam === 'C9' ? 'OPP' : 'C9';
}

export function isChampionAvailable(
  championId: string,
  game: GameDraft,
  games: GameDraft[],
  mode: FearlessMode,
  actingSlot: DraftSlotDescriptor | null,
): { available: boolean; reason?: string } {
  const used = getUsedInCurrentGame(game);
  if (used.has(championId)) {
    return { available: false, reason: 'Already picked or banned in this game' };
  }

  // Fearless locks restrict PICKS (teams do not need to waste bans on locked champs)
  if (!actingSlot || actingSlot.type === 'PICK') {
    const owner = actingSlot ? getTeamOwnerForSide(game, actingSlot.side) : undefined;
    const locks = getFearlessLocksForGame(games, game.gameNumber, mode, owner);
    const lock = locks.get(championId);
    if (lock) {
      return {
        available: false,
        reason: `Fearless Locked in Game ${lock.lockedInGame} (${lock.pickedBy})`,
      };
    }
  }

  return { available: true };
}

export function evaluateComposition(pickIds: (string | null)[]): CompositionMetrics {
  const champs = pickIds
    .map((id) => getChampionById(id))
    .filter((c): c is Champion => Boolean(c));

  if (champs.length === 0) {
    return {
      adCount: 0,
      apCount: 0,
      engageScore: 0,
      frontlineScore: 0,
      earlyScore: 0,
      lateScore: 0,
      objectiveScore: 0,
      warnings: ['No champions locked yet — draft Phase 1 priority flex or comfort first.'],
      strengths: [],
      winCondition: 'Awaiting initial picks to project team identity and power spikes.',
    };
  }

  const adCount = champs.filter((c) => c.damageType === 'AD' || c.damageType === 'HYBRID').length;
  const apCount = champs.filter((c) => c.damageType === 'AP' || c.damageType === 'HYBRID').length;

  const avg = (picker: (c: Champion) => number) =>
    Math.round((champs.reduce((sum, c) => sum + picker(c), 0) / champs.length) * 10) / 10;

  const engageScore = avg((c) => c.engage);
  const frontlineScore = avg((c) => c.frontline);
  const earlyScore = avg((c) => c.earlyPower);
  const lateScore = avg((c) => c.lateScaling);
  const objectiveScore = avg((c) => c.objectiveControl);

  const warnings: string[] = [];
  const strengths: string[] = [];

  if (champs.length >= 3 && apCount === 0) {
    warnings.push('Zero AP threat — enemy frontline can stack armor cleanly.');
  }
  if (champs.length >= 3 && adCount === 0) {
    warnings.push('Zero AD threat — low sustained DPS against objectives & MR.');
  }
  if (champs.length >= 3 && frontlineScore < 4.2) {
    warnings.push('Low frontline durability — vulnerable to hard dive or fog-of-war engage.');
  }
  if (champs.length >= 3 && engageScore < 5.0) {
    warnings.push('Limited primary engage — relies on enemy mistakes to start fights.');
  }

  if (adCount >= 1 && apCount >= 1) {
    strengths.push('Balanced AD/AP damage split prevents easy defensive itemization.');
  }
  if (engageScore >= 7.2) {
    strengths.push('Reliable primary engage to force Dragon & Baron setups.');
  }
  if (frontlineScore >= 6.5) {
    strengths.push('Sturdy frontline anchor capable of absorbing river contests.');
  }
  if (objectiveScore >= 7.5) {
    strengths.push('High objective burn & secure speed for Voidgrubs / Baron.');
  }
  if (earlyScore >= 7.5) {
    strengths.push('Strong early lane priority to dictate river & invade tempo.');
  }
  if (lateScore >= 7.8) {
    strengths.push('Superior 3-item teamfight scaling insurance.');
  }

  let winCondition = 'Play balanced neutral-objective control around mid-lane priority.';
  if (earlyScore >= 7.4 && earlyScore - lateScore >= 1.0) {
    winCondition = 'Snowball early Voidgrubs & turret plates through lane priority before 22 min.';
  } else if (lateScore >= 7.8 && engageScore >= 6.8) {
    winCondition = 'Stabilize early waves, then force 5v5 Dragon Soul & Baron fights at 2–3 items.';
  } else if (champs.some((c) => c.primaryArchetype === 'SPLIT')) {
    winCondition = 'Create 1-3-1 side-lane pressure and collapse on outnumbered rotations.';
  } else if (champs.some((c) => c.primaryArchetype === 'PICK') && engageScore >= 6.8) {
    winCondition = 'Control river vision and convert single-target picks into Baron setup.';
  }

  return {
    adCount,
    apCount,
    engageScore,
    frontlineScore,
    earlyScore,
    lateScore,
    objectiveScore,
    warnings,
    strengths,
    winCondition,
  };
}

/**
 * Counts how many S/A-tier champions remain unlocked in each role across the series
 * so the copilot detects Fearless Scarcity cliffs (e.g., only 2 engage supports left).
 */
export function getRoleScarcityReport(
  games: GameDraft[],
  currentGameNumber: number,
  mode: FearlessMode,
): Record<Role, { totalMeta: number; remaining: number; critical: boolean }> {
  const locks = getFearlessLocksForGame(games, currentGameNumber, mode);
  const currentGame = games.find((g) => g.gameNumber === currentGameNumber);
  const usedNow = currentGame ? getUsedInCurrentGame(currentGame) : new Set<string>();

  const roles: Role[] = ['TOP', 'JUNGLE', 'MID', 'BOT', 'SUPPORT'];
  const report = {} as Record<Role, { totalMeta: number; remaining: number; critical: boolean }>;

  for (const role of roles) {
    const metaPool = CHAMPIONS.filter((c) => c.roles.includes(role) && c.metaPriority >= 8);
    const remaining = metaPool.filter((c) => !locks.has(c.id) && !usedNow.has(c.id)).length;
    report[role] = {
      totalMeta: metaPool.length,
      remaining,
      critical: remaining <= Math.max(2, Math.floor(metaPool.length * 0.45)),
    };
  }

  return report;
}

/**
 * Ranks top draft recommendations (bans or picks) for the active draft slot,
 * combining Fearless scarcity, opponent scouting comfort/pinch threats,
 * and composition balance gaps.
 */
export function recommendForSlot(params: {
  game: GameDraft;
  games: GameDraft[];
  mode: FearlessMode;
  slot: DraftSlotDescriptor;
  profile: TeamScoutingProfile;
  roleFilter?: Role | 'ALL';
  limit?: number;
}): DraftRecommendation[] {
  const { game, games, mode, slot, profile, roleFilter = 'ALL', limit = 6 } = params;
  const actingOwner = getTeamOwnerForSide(game, slot.side);
  const locks = getFearlessLocksForGame(games, game.gameNumber, mode, actingOwner);
  const allLocksGlobal = getFearlessLocksForGame(games, game.gameNumber, 'GLOBAL');
  const usedNow = getUsedInCurrentGame(game);
  const scarcity = getRoleScarcityReport(games, game.gameNumber, mode);

  const allyPicks = slot.side === 'BLUE' ? game.bluePicks : game.redPicks;
  const allyChamps = allyPicks
    .map((id) => getChampionById(id))
    .filter((c): c is Champion => Boolean(c));
  const allyMetrics = evaluateComposition(allyPicks);

  const coveredRoles = new Set<Role>();
  for (const champ of allyChamps) {
    if (champ.roles.length === 1) {
      coveredRoles.add(champ.roles[0]);
    }
  }

  const oppPrioritySet = new Set(profile.priorityBans);
  const oppComfortMap = new Map<string, { handle: string; priority: 'S' | 'A' | 'B'; winRate: number }>();
  const vulnerableLanes = new Set<Role>();

  for (const player of profile.roster) {
    if (player.fearlessVulnerability === 'HIGH') {
      vulnerableLanes.add(player.role);
    }
    for (const entry of player.pool) {
      oppComfortMap.set(entry.championId, {
        handle: player.handle,
        priority: entry.priority,
        winRate: entry.winRate,
      });
    }
  }

  const results: DraftRecommendation[] = [];

  for (const champ of CHAMPIONS) {
    if (usedNow.has(champ.id)) continue;
    if (slot.type === 'PICK' && locks.has(champ.id)) continue;
    // In BAN phase, don't recommend banning a champ that is already globally Fearless-locked!
    if (slot.type === 'BAN' && mode === 'GLOBAL' && allLocksGlobal.has(champ.id)) continue;
    if (roleFilter !== 'ALL' && !champ.roles.includes(roleFilter)) continue;

    let score = champ.metaPriority * 6;
    const reasons: string[] = [];
    let scarcityAlert = false;
    let opponentThreat = false;

    const oppComfort = oppComfortMap.get(champ.id);

    if (slot.type === 'BAN') {
      if (oppPrioritySet.has(champ.id)) {
        score += 24;
        opponentThreat = true;
        reasons.push(`Top priority ban vs ${profile.tag}`);
      }
      if (oppComfort) {
        const tierBonus = oppComfort.priority === 'S' ? 26 : oppComfort.priority === 'A' ? 14 : 5;
        score += tierBonus;
        opponentThreat = oppComfort.priority === 'S';
        reasons.push(
          `${oppComfort.handle} ${oppComfort.priority}-tier (${oppComfort.winRate}% WR)`,
        );
      }
      if (champ.roles.some((r) => vulnerableLanes.has(r))) {
        score += 14;
        scarcityAlert = true;
        reasons.push(`Pinches ${profile.tag} shallow ${champ.roles[0]} Fearless pool`);
      }
      if (champ.roles.length > 1) {
        score += 8;
        reasons.push(`Denies ${champ.roles.join('/')} flex`);
      }
    } else {
      // PICK scoring
      if (champ.roles.length > 1) {
        score += 10;
        reasons.push(`Multi-role flex (${champ.roles.join('/')})`);
      }

      // Role completion bonus
      const fillsOpenRole = champ.roles.some((r) => !coveredRoles.has(r));
      if (allyChamps.length >= 2 && !fillsOpenRole) {
        score -= 18;
      } else if (fillsOpenRole && allyChamps.length >= 1) {
        score += 8;
      }

      // Composition balance corrections
      if (allyChamps.length >= 1) {
        if (allyMetrics.apCount === 0 && (champ.damageType === 'AP' || champ.damageType === 'HYBRID')) {
          score += 18;
          reasons.push('Balances AP damage profile');
        }
        if (allyMetrics.adCount === 0 && (champ.damageType === 'AD' || champ.damageType === 'HYBRID')) {
          score += 16;
          reasons.push('Adds physical DPS');
        }
        if (allyMetrics.frontlineScore < 5.2 && champ.frontline >= 7) {
          score += 15;
          reasons.push('Reinforces frontline stability');
        }
        if (allyMetrics.engageScore < 6.0 && champ.engage >= 8) {
          score += 15;
          reasons.push('Provides primary engage');
        }
      }

      // Fearless Scarcity alert
      const scarceRole = champ.roles.find((r) => scarcity[r]?.critical);
      if (scarceRole && champ.metaPriority >= 8) {
        score += 14;
        scarcityAlert = true;
        reasons.push(`Fearless Cliff: only ${scarcity[scarceRole].remaining} S-tier ${scarceRole} left`);
      }

      // Deny enemy S-tier comfort if actingTeam is C9
      if (actingOwner === 'C9' && oppComfort?.priority === 'S') {
        score += 11;
        opponentThreat = true;
        reasons.push(`Denies ${oppComfort.handle} comfort`);
      }

      // C9 baseline comfort
      if (
        actingOwner === 'C9' &&
        champ.roles.some((r) => C9_BASELINE_COMFORT[r]?.includes(champ.id))
      ) {
        score += 9;
        reasons.push('High C9 comfort');
      }
    }

    if (reasons.length === 0) {
      reasons.push(`${champ.primaryArchetype} priority (${champ.tags[0] ?? 'Meta'})`);
    }

    results.push({
      champion: champ,
      totalScore: Math.round(score),
      reasons: reasons.slice(0, 3),
      scarcityAlert,
      opponentThreat,
    });
  }

  return results.sort((a, b) => b.totalScore - a.totalScore).slice(0, limit);
}
