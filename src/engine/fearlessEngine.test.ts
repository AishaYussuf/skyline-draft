import { describe, expect, it } from 'vitest';
import { DEMO_SCOUTING_PROFILES } from '../data/scoutingProfiles';
import {
  createSeriesGames,
  evaluateComposition,
  getActiveDraftSlot,
  getFearlessLocksForGame,
  isChampionAvailable,
  recommendForSlot,
} from './fearlessEngine';

describe('Fearless Draft Engine', () => {
  it('locks champions picked in earlier games across the series in GLOBAL mode', () => {
    const games = createSeriesGames('BO5');
    games[0].bluePicks = ['ksante', 'skarner', 'azir', 'varus', 'rell'];
    games[0].redPicks = ['rumble', 'vi', 'orianna', 'kaisa', 'nautilus'];

    const g2Locks = getFearlessLocksForGame(games, 2, 'GLOBAL');
    expect(g2Locks.size).toBe(10);
    expect(g2Locks.get('skarner')?.lockedInGame).toBe(1);
    expect(g2Locks.get('orianna')?.pickedBy).toBe('OPP');

    const g2ActiveSlot = {
      index: 6,
      phase: 1 as const,
      side: 'BLUE' as const,
      type: 'PICK' as const,
      slotIndex: 0,
      label: 'B1',
    };
    const check = isChampionAvailable('skarner', games[1], games, 'GLOBAL', g2ActiveSlot);
    expect(check.available).toBe(false);
    expect(check.reason).toContain('Game 1');
  });

  it('allows picks in TEAM_ONLY mode if only the opponent picked them previously', () => {
    const games = createSeriesGames('BO3');
    // Game 1: C9 is BLUE, OPP is RED
    games[0].bluePicks = ['ksante', 'vi', 'ahri', 'varus', 'rell'];
    games[0].redPicks = ['gnar', 'skarner', 'azir', 'kaisa', 'nautilus'];

    // Game 2: OPP is BLUE, C9 is RED
    const g2LocksForC9 = getFearlessLocksForGame(games, 2, 'TEAM_ONLY', 'C9');
    expect(g2LocksForC9.has('ksante')).toBe(true);
    expect(g2LocksForC9.has('skarner')).toBe(false);
  });

  it('advances draft slot sequentially from BB1 through R5', () => {
    const games = createSeriesGames('BO3');
    const g1 = games[0];
    expect(getActiveDraftSlot(g1)?.label).toBe('BB1');

    g1.blueBans[0] = 'kalista';
    expect(getActiveDraftSlot(g1)?.label).toBe('RB1');
  });

  it('flags missing AP damage and recommends AP carries when draft is all AD', () => {
    const games = createSeriesGames('BO5');
    const g1 = games[0];
    g1.blueBans = ['kalista', 'skarner', 'aurora', 'rell', 'vi'];
    g1.redBans = ['ksante', 'azir', 'poppy', 'maokai', 'yone'];
    g1.bluePicks = ['renekton', 'xin_zhao', 'jhin', null, null];
    g1.redPicks = ['gnar', 'sejuani', 'orianna', 'kaisa', null];

    const metrics = evaluateComposition(g1.bluePicks);
    expect(metrics.apCount).toBe(0);
    expect(metrics.warnings.some((w) => w.includes('Zero AP'))).toBe(true);

    const activeSlot = getActiveDraftSlot(g1);
    expect(activeSlot?.label).toBe('B4');

    const recs = recommendForSlot({
      game: g1,
      games,
      mode: 'GLOBAL',
      slot: activeSlot!,
      profile: DEMO_SCOUTING_PROFILES[0],
      roleFilter: 'MID',
    });
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.some((r) => r.reasons.some((reason) => reason.includes('AP')))).toBe(true);
  });
});
