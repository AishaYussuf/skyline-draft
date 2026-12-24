import { getChampionById } from '../data/champions';
import {
  FearlessMode,
  GameDraft,
  SeriesFormat,
  TeamScoutingProfile,
} from '../types/draft';
import {
  evaluateComposition,
  getFearlessLocksForGame,
  getRoleScarcityReport,
} from './fearlessEngine';

function nameOf(id: string | null): string {
  if (!id) return '—';
  return getChampionById(id)?.name ?? id;
}

export function generateCoachBriefMarkdown(params: {
  seriesFormat: SeriesFormat;
  fearlessMode: FearlessMode;
  games: GameDraft[];
  activeGameIndex: number;
  profile: TeamScoutingProfile;
}): string {
  const { seriesFormat, fearlessMode, games, activeGameIndex, profile } = params;
  const activeGame = games[activeGameIndex];
  const c9Side = activeGame.blueTeam === 'C9' ? 'BLUE' : 'RED';
  const c9Picks = c9Side === 'BLUE' ? activeGame.bluePicks : activeGame.redPicks;
  const oppPicks = c9Side === 'BLUE' ? activeGame.redPicks : activeGame.bluePicks;

  const c9Eval = evaluateComposition(c9Picks);
  const oppEval = evaluateComposition(oppPicks);
  const locks = getFearlessLocksForGame(games, activeGame.gameNumber, fearlessMode);
  const scarcity = getRoleScarcityReport(games, activeGame.gameNumber, fearlessMode);

  const lines: string[] = [
    `# Cloud9 vs ${profile.name} (${profile.tag}) — Fearless Draft Brief`,
    ``,
    `- **Format:** ${seriesFormat} (${fearlessMode === 'GLOBAL' ? 'Global Fearless' : 'Team-Only Fearless'})`,
    `- **Data Source:** ${profile.source === 'GRID' ? `GRID Central Data (Series #${profile.seriesId})` : `Scouting Preset — ${profile.region}`}`,
    `- **Active Game:** Game ${activeGame.gameNumber} (Cloud9 on **${c9Side} Side**)`,
    ``,
    `## 1. Opponent Macro Profile (${profile.name})`,
    `- **Preferred Tempo:** ${profile.macro.preferredTempo.replace(/_/g, ' ')} (Avg ${profile.macro.avgGameMinutes}m)`,
    `- **Early Objectives:** First Drake ${profile.macro.firstDrakePct}% | Voidgrubs ${profile.macro.voidGrubsPct}% | GD@15 ${profile.macro.goldDiffAt15 >= 0 ? '+' : ''}${profile.macro.goldDiffAt15}`,
    `- **Priority Bans:** ${profile.priorityBans.map((id) => nameOf(id)).join(', ')}`,
    `- **Fearless Pinch Targets:** ${
      profile.roster
        .filter((p) => p.fearlessVulnerability === 'HIGH')
        .map((p) => `${p.handle} (${p.role})`)
        .join(', ') || 'Balanced pools across roles'
    }`,
    ``,
    `## 2. Game ${activeGame.gameNumber} Draft State`,
    `- **Blue Bans:** ${activeGame.blueBans.map(nameOf).join(' | ')}`,
    `- **Red Bans:** ${activeGame.redBans.map(nameOf).join(' | ')}`,
    `- **Cloud9 (${c9Side}) Picks:** ${c9Picks.map(nameOf).join(', ')}`,
    `- **${profile.tag} Picks:** ${oppPicks.map(nameOf).join(', ')}`,
    ``,
    `## 3. Win Conditions & Alerts`,
    `- **C9 Win Condition:** ${c9Eval.winCondition}`,
    `- **${profile.tag} Expected Identity:** ${oppEval.winCondition}`,
    ...(c9Eval.warnings.length
      ? c9Eval.warnings.map((w) => `- **C9 Draft Alert:** ${w}`)
      : ['- **C9 Draft Integrity:** No structural composition gaps detected.']),
    ``,
    `## 4. Series Fearless Lockouts (${locks.size} champions locked entering Game ${activeGame.gameNumber})`,
    ...(['TOP', 'JUNGLE', 'MID', 'BOT', 'SUPPORT'] as const).map(
      (role) =>
        `- **${role}:** ${scarcity[role].remaining}/${scarcity[role].totalMeta} S-tier picks remaining${scarcity[role].critical ? ' [CRITICAL CLIFF]' : ''}`,
    ),
  ];

  if (activeGame.notes.trim()) {
    lines.push('', `## 5. Coach Notes`, activeGame.notes.trim());
  }

  return lines.join('\n');
}
