import React, { useMemo, useState } from 'react';
import { BriefModal } from './components/BriefModal';
import { GridModal } from './components/GridModal';
import { ChampionEmblem, formatDamageLabel, RoleIcon } from './components/RoleBadge';
import { ScoutingPanel } from './components/ScoutingPanel';
import { CHAMPIONS, getChampionById } from './data/champions';
import { DEMO_SCOUTING_PROFILES } from './data/scoutingProfiles';
import { generateCoachBriefMarkdown } from './engine/briefGenerator';
import {
  createSeriesGames,
  DRAFT_SEQUENCE,
  evaluateComposition,
  getActiveDraftSlot,
  getFearlessLocksForGame,
  getRoleScarcityReport,
  getTeamOwnerForSide,
  getUsedInCurrentGame,
  isChampionAvailable,
  recommendForSlot,
} from './engine/fearlessEngine';
import {
  CompositionMetrics,
  DraftSide,
  FearlessMode,
  GameDraft,
  Role,
  SeriesFormat,
  TeamScoutingProfile,
} from './types/draft';

function buildSampleBo5Series(): GameDraft[] {
  const games = createSeriesGames('BO5');
  // Game 1: C9 Blue vs OPP Red (C9 Win)
  games[0].blueBans = ['kalista', 'skarner', 'aurora', 'rell', 'vi'];
  games[0].redBans = ['ksante', 'azir', 'poppy', 'maokai', 'yone'];
  games[0].bluePicks = ['gnar', 'sejuani', 'orianna', 'varus', 'nautilus'];
  games[0].redPicks = ['ambessa', 'viego', 'ahri', 'kaisa', 'rakan'];
  games[0].winner = 'C9';
  games[0].notes = 'Game 1 clean Dragon Soul setup at 28:40; Sejuani + Orianna denied mid river.';

  // Game 2: OPP Blue vs C9 Red (OPP Win)
  games[1].blueBans = ['rumble', 'yone', 'vi', 'rell', 'azir'];
  games[1].redBans = ['kalista', 'skarner', 'aurora', 'jinx', 'leona'];
  games[1].bluePicks = ['ksante', 'wukong', 'taliyah', 'ezreal', 'braum'];
  games[1].redPicks = ['renekton', 'zyra', 'corki', 'ashe', 'alistar'];
  games[1].winner = 'OPP';
  games[1].notes = '20 champions now Fearless-locked entering Game 3. Target OPP Jungle/Support!';

  // Game 3: C9 Blue vs OPP Red — live mid-draft (Phase 1 picks)
  games[2].blueBans = ['kalista', 'aurora', 'rell', null, null];
  games[2].redBans = ['skarner', 'azir', 'yone', null, null];
  games[2].bluePicks = ['rumble', null, null, null, null];
  games[2].redPicks = ['vi', 'xayah', null, null, null];
  games[2].notes = 'Game 3: OPP locked Vi + Xayah. C9 has Rumble B1 — need primary engage & AD threat.';

  return games;
}

const CompositionCard: React.FC<{
  title: string;
  metrics: CompositionMetrics;
}> = ({ title, metrics }) => {
  const bars = [
    { label: 'Engage', value: metrics.engageScore },
    { label: 'Frontline', value: metrics.frontlineScore },
    { label: 'Early Prio', value: metrics.earlyScore },
    { label: 'Late Scale', value: metrics.lateScore },
    { label: 'Objectives', value: metrics.objectiveScore },
  ];

  return (
    <div className="comp-card">
      <h3>{title}</h3>
      <div className="dmg-split-row">
        <span className="split-badge">AD/Hyb: {metrics.adCount}</span>
        <span className="split-badge">AP/Hyb: {metrics.apCount}</span>
      </div>
      <div className="meter-list">
        {bars.map((bar) => (
          <div key={bar.label} className="meter-row">
            <span>{bar.label}</span>
            <div className="meter-track" aria-hidden="true">
              <div
                className="meter-fill"
                style={{ width: `${Math.min(100, bar.value * 10)}%` }}
              />
            </div>
            <span>{bar.value.toFixed(1)}</span>
          </div>
        ))}
      </div>
      <div className="win-cond-box">
        <strong>Win Condition:</strong> {metrics.winCondition}
      </div>
      {metrics.warnings.length > 0 && (
        <ul className="alert-list">
          {metrics.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  const [seriesFormat, setSeriesFormat] = useState<SeriesFormat>('BO5');
  const [fearlessMode, setFearlessMode] = useState<FearlessMode>('GLOBAL');
  const [games, setGames] = useState<GameDraft[]>(() => buildSampleBo5Series());
  const [activeGameIdx, setActiveGameIdx] = useState<number>(2);

  const [profiles, setProfiles] = useState<TeamScoutingProfile[]>(DEMO_SCOUTING_PROFILES);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(DEMO_SCOUTING_PROFILES[0].id);

  const [roleFilter, setRoleFilter] = useState<Role | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [hideLocked, setHideLocked] = useState(false);

  const [gridModalOpen, setGridModalOpen] = useState(false);
  const [briefModalOpen, setBriefModalOpen] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  const activeGame = games[activeGameIdx] ?? games[0];
  const activeProfile =
    profiles.find((p) => p.id === selectedProfileId) ?? profiles[0];

  const activeSlot = useMemo(() => getActiveDraftSlot(activeGame), [activeGame]);

  const fearlessLocks = useMemo(
    () =>
      getFearlessLocksForGame(
        games,
        activeGame.gameNumber,
        fearlessMode,
        activeSlot ? getTeamOwnerForSide(activeGame, activeSlot.side) : undefined,
      ),
    [games, activeGame, fearlessMode, activeSlot],
  );

  const allSeriesLocks = useMemo(
    () => getFearlessLocksForGame(games, activeGame.gameNumber, 'GLOBAL'),
    [games, activeGame.gameNumber],
  );

  const lockedChampIds = useMemo(
    () => new Set(allSeriesLocks.keys()),
    [allSeriesLocks],
  );

  const usedInGame = useMemo(() => getUsedInCurrentGame(activeGame), [activeGame]);

  const scarcityReport = useMemo(
    () => getRoleScarcityReport(games, activeGame.gameNumber, fearlessMode),
    [games, activeGame.gameNumber, fearlessMode],
  );

  const recommendations = useMemo(() => {
    if (!activeSlot) return [];
    return recommendForSlot({
      game: activeGame,
      games,
      mode: fearlessMode,
      slot: activeSlot,
      profile: activeProfile,
      roleFilter,
      limit: 6,
    });
  }, [activeGame, games, fearlessMode, activeSlot, activeProfile, roleFilter]);

  const blueMetrics = useMemo(
    () => evaluateComposition(activeGame.bluePicks),
    [activeGame.bluePicks],
  );

  const redMetrics = useMemo(
    () => evaluateComposition(activeGame.redPicks),
    [activeGame.redPicks],
  );

  const filteredChampions = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return CHAMPIONS.filter((champ) => {
      if (roleFilter !== 'ALL' && !champ.roles.includes(roleFilter)) return false;
      if (query && !champ.name.toLowerCase().includes(query)) return false;
      if (hideLocked && fearlessLocks.has(champ.id)) return false;
      return true;
    });
  }, [roleFilter, searchTerm, hideLocked, fearlessLocks]);

  const briefMarkdown = useMemo(
    () =>
      generateCoachBriefMarkdown({
        seriesFormat,
        fearlessMode,
        games,
        activeGameIndex: activeGameIdx,
        profile: activeProfile,
      }),
    [seriesFormat, fearlessMode, games, activeGameIdx, activeProfile],
  );

  const handleFormatChange = (nextFormat: SeriesFormat) => {
    setSeriesFormat(nextFormat);
    const nextGames = createSeriesGames(nextFormat);
    setGames(nextGames);
    setActiveGameIdx(0);
    setLiveStatus(`Reset series to empty ${nextFormat} Fearless Draft.`);
  };

  const handleLoadSampleBo5 = () => {
    setSeriesFormat('BO5');
    setFearlessMode('GLOBAL');
    setGames(buildSampleBo5Series());
    setActiveGameIdx(2);
    setLiveStatus('Loaded sample Bo5 series at Game 3 with 20 champions Fearless-locked.');
  };

  const handleResetGame = () => {
    setGames((prev) =>
      prev.map((g, idx) =>
        idx === activeGameIdx
          ? {
              ...g,
              blueBans: [null, null, null, null, null],
              redBans: [null, null, null, null, null],
              bluePicks: [null, null, null, null, null],
              redPicks: [null, null, null, null, null],
              winner: null,
            }
          : g,
      ),
    );
    setLiveStatus(`Cleared Game ${activeGame.gameNumber} draft.`);
  };

  const handleSwapSides = () => {
    setGames((prev) =>
      prev.map((g, idx) =>
        idx === activeGameIdx
          ? { ...g, blueTeam: g.blueTeam === 'C9' ? 'OPP' : 'C9' }
          : g,
      ),
    );
  };

  const handleSetWinner = (winner: 'C9' | 'OPP') => {
    setGames((prev) =>
      prev.map((g, idx) =>
        idx === activeGameIdx
          ? { ...g, winner: g.winner === winner ? null : winner }
          : g,
      ),
    );
  };

  const handleAssignChampion = (championId: string) => {
    if (!activeSlot) return;
    const availability = isChampionAvailable(
      championId,
      activeGame,
      games,
      fearlessMode,
      activeSlot,
    );
    if (!availability.available) {
      setLiveStatus(availability.reason ?? 'Champion unavailable.');
      return;
    }

    const champName = getChampionById(championId)?.name ?? championId;
    setGames((prev) =>
      prev.map((g, idx) => {
        if (idx !== activeGameIdx) return g;
        const copy = {
          ...g,
          blueBans: [...g.blueBans],
          redBans: [...g.redBans],
          bluePicks: [...g.bluePicks],
          redPicks: [...g.redPicks],
        };
        if (activeSlot.type === 'BAN') {
          if (activeSlot.side === 'BLUE') copy.blueBans[activeSlot.slotIndex] = championId;
          else copy.redBans[activeSlot.slotIndex] = championId;
        } else {
          if (activeSlot.side === 'BLUE') copy.bluePicks[activeSlot.slotIndex] = championId;
          else copy.redPicks[activeSlot.slotIndex] = championId;
        }
        return copy;
      }),
    );
    setLiveStatus(`Locked ${champName} into ${activeSlot.label}.`);
  };

  const handleClearSlot = (side: DraftSide, type: 'BAN' | 'PICK', slotIndex: number) => {
    setGames((prev) =>
      prev.map((g, idx) => {
        if (idx !== activeGameIdx) return g;
        const copy = {
          ...g,
          blueBans: [...g.blueBans],
          redBans: [...g.redBans],
          bluePicks: [...g.bluePicks],
          redPicks: [...g.redPicks],
        };
        if (type === 'BAN') {
          if (side === 'BLUE') copy.blueBans[slotIndex] = null;
          else copy.redBans[slotIndex] = null;
        } else {
          if (side === 'BLUE') copy.bluePicks[slotIndex] = null;
          else copy.redPicks[slotIndex] = null;
        }
        return copy;
      }),
    );
  };

  const handleImportGridProfile = (imported: TeamScoutingProfile) => {
    setProfiles((prev) => [imported, ...prev.filter((p) => p.id !== imported.id)]);
    setSelectedProfileId(imported.id);
    setLiveStatus(`Imported ${imported.name} from GRID Central Data.`);
  };

  const blueTeamLabel = activeGame.blueTeam === 'C9' ? 'Cloud9 (C9)' : `${activeProfile.name} (${activeProfile.tag})`;
  const redTeamLabel = activeGame.blueTeam === 'C9' ? `${activeProfile.name} (${activeProfile.tag})` : 'Cloud9 (C9)';

  return (
    <div className="app-shell">
      <a href="#main-workspace" className="skip-link visually-hidden">
        Skip to draft workspace
      </a>

      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            C9
          </div>
          <div>
            <h1>Skyline Draft — Fearless Draft &amp; Macro Scouting Copilot</h1>
            <p className="brand-sub">
              Cloud9 × JetBrains Hackathon · Live Bo3/Bo5 Fearless Lockouts + GRID Central Data
            </p>
          </div>
        </div>

        <div className="toolbar-actions">
          <button type="button" className="btn-secondary" onClick={handleLoadSampleBo5}>
            Load Demo Bo5 (Game 3)
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setGridModalOpen(true)}
          >
            GRID Data API
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setBriefModalOpen(true)}
          >
            Export Coach Brief
          </button>
        </div>
      </header>

      <nav className="series-bar" aria-label="Series games and Fearless rules">
        <div className="game-tabs">
          {games.map((g, idx) => {
            const c9IsBlue = g.blueTeam === 'C9';
            const picksDone =
              g.bluePicks.filter(Boolean).length + g.redPicks.filter(Boolean).length;
            return (
              <button
                key={g.gameNumber}
                type="button"
                className="game-tab"
                aria-current={idx === activeGameIdx ? 'page' : undefined}
                onClick={() => setActiveGameIdx(idx)}
              >
                <span>Game {g.gameNumber}</span>
                <span className="tab-side">{c9IsBlue ? 'C9 Blue' : 'C9 Red'}</span>
                {g.winner && (
                  <span className={`win-pill ${g.winner.toLowerCase()}`}>
                    {g.winner === 'C9' ? 'C9 W' : `${activeProfile.tag} W`}
                  </span>
                )}
                {!g.winner && picksDone > 0 && (
                  <span className="tab-side">{picksDone}/10</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="series-meta-controls">
          <div className="inline-field">
            <label htmlFor="series-format" className="field-label">
              Format
            </label>
            <select
              id="series-format"
              value={seriesFormat}
              onChange={(e) => handleFormatChange(e.target.value as SeriesFormat)}
              className="select-control"
            >
              <option value="BO5">Best of 5</option>
              <option value="BO3">Best of 3</option>
            </select>
          </div>

          <div className="inline-field">
            <label htmlFor="fearless-mode" className="field-label">
              Rule
            </label>
            <select
              id="fearless-mode"
              value={fearlessMode}
              onChange={(e) => setFearlessMode(e.target.value as FearlessMode)}
              className="select-control"
            >
              <option value="GLOBAL">Global Fearless (Tier 1)</option>
              <option value="TEAM_ONLY">Team-Only Fearless</option>
            </select>
          </div>

          <div className="lock-counter" aria-live="polite">
            {allSeriesLocks.size} Fearless Locked in G{activeGame.gameNumber}
          </div>
        </div>
      </nav>

      <div className="visually-hidden" role="status" aria-live="polite">
        {liveStatus}
      </div>

      <main id="main-workspace" tabIndex={-1} className="draft-workspace">
        {/* BLUE SIDE */}
        <section className="panel side-panel side-blue" aria-labelledby="blue-side-heading">
          <div className="side-header">
            <div className="side-header-top">
              <span className="side-tag">Blue Side · First Pick</span>
              <div className="inline-row">
                <button type="button" className="btn-ghost btn-compact" onClick={handleSwapSides}>
                  Swap
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  aria-pressed={activeGame.winner === activeGame.blueTeam}
                  onClick={() => handleSetWinner(activeGame.blueTeam)}
                >
                  {activeGame.winner === activeGame.blueTeam ? 'Winner ✓' : 'Mark Win'}
                </button>
              </div>
            </div>
            <h2 id="blue-side-heading">{blueTeamLabel}</h2>
          </div>

          <div className="ban-strip" aria-label="Blue side bans">
            {activeGame.blueBans.map((champId, idx) => {
              const champ = getChampionById(champId);
              const isActive =
                activeSlot?.side === 'BLUE' &&
                activeSlot.type === 'BAN' &&
                activeSlot.slotIndex === idx;
              return (
                <button
                  key={`bb-${idx}`}
                  type="button"
                  className={`ban-slot${champ ? ' is-filled' : ''}${isActive ? ' is-active' : ''}`}
                  onClick={() => champ && handleClearSlot('BLUE', 'BAN', idx)}
                  disabled={!champ}
                  aria-label={champ ? `Clear Blue Ban ${idx + 1}: ${champ.name}` : `Blue Ban ${idx + 1} empty`}
                >
                  <span className="slot-code">BB{idx + 1}</span>
                  <span>{champ ? champ.name : '—'}</span>
                </button>
              );
            })}
          </div>

          <div className="pick-list" aria-label="Blue side picks">
            {activeGame.bluePicks.map((champId, idx) => {
              const champ = getChampionById(champId);
              const isActive =
                activeSlot?.side === 'BLUE' &&
                activeSlot.type === 'PICK' &&
                activeSlot.slotIndex === idx;
              return (
                <button
                  key={`bp-${idx}`}
                  type="button"
                  className={`pick-slot${isActive ? ' is-active' : ''}`}
                  onClick={() => champ && handleClearSlot('BLUE', 'PICK', idx)}
                  disabled={!champ}
                  aria-label={champ ? `Clear Blue Pick ${idx + 1}: ${champ.name}` : `Blue Pick ${idx + 1} empty`}
                >
                  <div className="pick-left">
                    <span className="slot-code">B{idx + 1}</span>
                    {champ ? (
                      <>
                        <ChampionEmblem champion={champ} />
                        <div>
                          <strong>{champ.name}</strong>
                          <div className="pick-meta">
                            {champ.roles.join('/')} · {formatDamageLabel(champ.damageType)} · {champ.primaryArchetype}
                          </div>
                        </div>
                      </>
                    ) : (
                      <span className="pick-meta">{isActive ? 'Selecting now...' : 'Open pick slot'}</span>
                    )}
                  </div>
                  {champ && <span className="sub-note">Clear</span>}
                </button>
              );
            })}
          </div>

          <CompositionCard title="Blue Side Macro Profile" metrics={blueMetrics} />
        </section>

        {/* CENTER COPILOT & CHAMPION POOL */}
        <section className="panel" aria-labelledby="copilot-heading">
          <div className="turn-banner">
            <div className="turn-title">
              {activeSlot
                ? `Step ${activeSlot.index + 1} / ${DRAFT_SEQUENCE.length}: ${activeSlot.side} ${activeSlot.type} (${activeSlot.label}) — ${
                    getTeamOwnerForSide(activeGame, activeSlot.side) === 'C9'
                      ? 'Cloud9'
                      : activeProfile.name
                  }`
                : `Game ${activeGame.gameNumber} Draft Complete (20/20)`}
            </div>
            <button type="button" className="btn-ghost" onClick={handleResetGame}>
              Reset Game {activeGame.gameNumber}
            </button>
          </div>

          <div className="copilot-box">
            <h2 id="copilot-heading">
              {activeSlot
                ? `AI Copilot Recommendations for ${activeSlot.label}`
                : 'Draft Complete — Review Scouting & Export Brief'}
            </h2>
            {activeSlot && (
              <div className="rec-grid">
                {recommendations.map((rec) => (
                  <button
                    key={rec.champion.id}
                    type="button"
                    className="rec-card"
                    onClick={() => handleAssignChampion(rec.champion.id)}
                  >
                    <div className="rec-top">
                      <span className="rec-name">
                        <ChampionEmblem champion={rec.champion} compact />
                        {rec.champion.name}
                      </span>
                      <span className="rec-score">Fit {rec.totalScore}</span>
                    </div>
                    {(rec.scarcityAlert || rec.opponentThreat) && (
                      <div className="rec-badges">
                        {rec.scarcityAlert && (
                          <span className="badge-cliff">FEARLESS CLIFF</span>
                        )}
                        {rec.opponentThreat && (
                          <span className="badge-threat">{activeProfile.tag} THREAT</span>
                        )}
                      </div>
                    )}
                    <ul className="rec-reasons">
                      {rec.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="catalog-filters">
            <div className="role-filter-row" role="group" aria-label="Filter champions by role">
              {(['ALL', 'TOP', 'JUNGLE', 'MID', 'BOT', 'SUPPORT'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  className="role-btn"
                  aria-pressed={roleFilter === role}
                  onClick={() => setRoleFilter(role)}
                >
                  {role !== 'ALL' && <RoleIcon role={role} size={13} />}
                  {role}
                </button>
              ))}
            </div>

            <div className="search-row">
              <label htmlFor="champ-search" className="visually-hidden">
                Search champions
              </label>
              <input
                id="champ-search"
                type="search"
                placeholder="Search champion..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="text-input"
              />
              <label className="inline-field">
                <input
                  type="checkbox"
                  checked={hideLocked}
                  onChange={(e) => setHideLocked(e.target.checked)}
                />
                <span>Hide locked</span>
              </label>
            </div>
          </div>

          <div className="champ-grid" aria-label="Champion pool">
            {filteredChampions.map((champ) => {
              const lock = fearlessLocks.get(champ.id);
              const isUsedNow = usedInGame.has(champ.id);
              const isBlocked =
                !activeSlot ||
                isUsedNow ||
                (activeSlot.type === 'PICK' && Boolean(lock));

              return (
                <button
                  key={champ.id}
                  type="button"
                  className={`champ-tile${lock ? ' is-fearless-locked' : ''}`}
                  disabled={isBlocked}
                  onClick={() => handleAssignChampion(champ.id)}
                >
                  <div className="champ-tile-top">
                    <ChampionEmblem champion={champ} compact />
                    {lock ? (
                      <span className="lock-tag">LOCK G{lock.lockedInGame}</span>
                    ) : isUsedNow ? (
                      <span className="lock-tag">IN DRAFT</span>
                    ) : (
                      <span className="champ-tile-sub">{formatDamageLabel(champ.damageType)}</span>
                    )}
                  </div>
                  <span className="champ-tile-name">{champ.name}</span>
                  <span className="champ-tile-sub">{champ.roles.join(' / ')}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* RED SIDE */}
        <section className="panel side-panel side-red" aria-labelledby="red-side-heading">
          <div className="side-header">
            <div className="side-header-top">
              <span className="side-tag">Red Side · Counter Pick</span>
              <button
                type="button"
                className="btn-secondary btn-compact"
                aria-pressed={activeGame.winner !== null && activeGame.winner !== activeGame.blueTeam}
                onClick={() =>
                  handleSetWinner(activeGame.blueTeam === 'C9' ? 'OPP' : 'C9')
                }
              >
                {activeGame.winner !== null && activeGame.winner !== activeGame.blueTeam
                  ? 'Winner ✓'
                  : 'Mark Win'}
              </button>
            </div>
            <h2 id="red-side-heading">{redTeamLabel}</h2>
          </div>

          <div className="ban-strip" aria-label="Red side bans">
            {activeGame.redBans.map((champId, idx) => {
              const champ = getChampionById(champId);
              const isActive =
                activeSlot?.side === 'RED' &&
                activeSlot.type === 'BAN' &&
                activeSlot.slotIndex === idx;
              return (
                <button
                  key={`rb-${idx}`}
                  type="button"
                  className={`ban-slot${champ ? ' is-filled' : ''}${isActive ? ' is-active' : ''}`}
                  onClick={() => champ && handleClearSlot('RED', 'BAN', idx)}
                  disabled={!champ}
                  aria-label={champ ? `Clear Red Ban ${idx + 1}: ${champ.name}` : `Red Ban ${idx + 1} empty`}
                >
                  <span className="slot-code">RB{idx + 1}</span>
                  <span>{champ ? champ.name : '—'}</span>
                </button>
              );
            })}
          </div>

          <div className="pick-list" aria-label="Red side picks">
            {activeGame.redPicks.map((champId, idx) => {
              const champ = getChampionById(champId);
              const isActive =
                activeSlot?.side === 'RED' &&
                activeSlot.type === 'PICK' &&
                activeSlot.slotIndex === idx;
              return (
                <button
                  key={`rp-${idx}`}
                  type="button"
                  className={`pick-slot${isActive ? ' is-active' : ''}`}
                  onClick={() => champ && handleClearSlot('RED', 'PICK', idx)}
                  disabled={!champ}
                  aria-label={champ ? `Clear Red Pick ${idx + 1}: ${champ.name}` : `Red Pick ${idx + 1} empty`}
                >
                  <div className="pick-left">
                    <span className="slot-code">R{idx + 1}</span>
                    {champ ? (
                      <>
                        <ChampionEmblem champion={champ} />
                        <div>
                          <strong>{champ.name}</strong>
                          <div className="pick-meta">
                            {champ.roles.join('/')} · {formatDamageLabel(champ.damageType)} · {champ.primaryArchetype}
                          </div>
                        </div>
                      </>
                    ) : (
                      <span className="pick-meta">{isActive ? 'Selecting now...' : 'Open pick slot'}</span>
                    )}
                  </div>
                  {champ && <span className="sub-note">Clear</span>}
                </button>
              );
            })}
          </div>

          <CompositionCard title="Red Side Macro Profile" metrics={redMetrics} />
        </section>
      </main>

      {/* OPPONENT SCOUTING MATRIX */}
      <ScoutingPanel
        profile={activeProfile}
        allProfiles={profiles}
        onSelectProfile={setSelectedProfileId}
        lockedChampIds={lockedChampIds}
        scarcityReport={scarcityReport}
        onQuickBanOrPick={activeSlot ? handleAssignChampion : undefined}
      />

      {/* SERIES LOCKOUT LEDGER & COACH NOTES */}
      <section className="bottom-grid" aria-label="Fearless lockout ledger and coach notes">
        <div className="panel">
          <h2>Series Fearless Lockout Ledger (Before Game {activeGame.gameNumber})</h2>
          {allSeriesLocks.size === 0 ? (
            <p className="panel-subtitle">
              No champions locked yet — picks made in Game 1 will lock automatically for Game 2+.
            </p>
          ) : (
            <div className="lock-ledger">
              {Array.from(allSeriesLocks.values()).map((lock) => {
                const champ = getChampionById(lock.championId);
                return (
                  <span key={lock.championId} className="ledger-pill">
                    <strong>{champ?.name ?? lock.championId}</strong>
                    <span className="sub-note">
                      G{lock.lockedInGame} · {lock.pickedBy === 'C9' ? 'C9' : activeProfile.tag}
                    </span>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel">
          <label htmlFor="coach-notes" className="field-label">
            Game {activeGame.gameNumber} Coach &amp; Jungle Pathing Notes
          </label>
          <textarea
            id="coach-notes"
            className="notes-area"
            value={activeGame.notes}
            onChange={(e) => {
              const value = e.target.value;
              setGames((prev) =>
                prev.map((g, idx) => (idx === activeGameIdx ? { ...g, notes: value } : g)),
              );
            }}
            placeholder="Record lane swap plans, lvl 1 invade angles, or Game 4 Fearless contingencies..."
          />
        </div>
      </section>

      <footer className="app-footer">
        Skyline Draft · Original tactical vector assets (Riot IP compliant) · Built for Cloud9 × JetBrains Hackathon 2026
      </footer>

      <GridModal
        open={gridModalOpen}
        onClose={() => setGridModalOpen(false)}
        onImportProfile={handleImportGridProfile}
      />

      <BriefModal
        open={briefModalOpen}
        markdown={briefMarkdown}
        onClose={() => setBriefModalOpen(false)}
      />
    </div>
  );
};
