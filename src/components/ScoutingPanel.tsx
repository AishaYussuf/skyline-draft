import React from 'react';
import { getChampionById } from '../data/champions';
import { Role, TeamScoutingProfile } from '../types/draft';
import { RoleIcon } from './RoleBadge';

interface ScoutingPanelProps {
  profile: TeamScoutingProfile;
  allProfiles: TeamScoutingProfile[];
  onSelectProfile: (id: string) => void;
  lockedChampIds: Set<string>;
  scarcityReport: Record<Role, { totalMeta: number; remaining: number; critical: boolean }>;
  onQuickBanOrPick?: (championId: string) => void;
}

export const ScoutingPanel: React.FC<ScoutingPanelProps> = ({
  profile,
  allProfiles,
  onSelectProfile,
  lockedChampIds,
  scarcityReport,
  onQuickBanOrPick,
}) => {
  return (
    <section className="panel scouting-panel" aria-labelledby="scouting-heading">
      <div className="panel-header">
        <div>
          <h2 id="scouting-heading">Opponent Macro Scouting &amp; Fearless Pool Matrix</h2>
          <p className="panel-subtitle">
            {profile.region} · {profile.patchWindow} ·{' '}
            <span className={`source-pill source-${profile.source.toLowerCase()}`}>
              {profile.source === 'GRID' ? `GRID Series #${profile.seriesId}` : 'Pro Scouting Preset'}
            </span>
          </p>
        </div>

        <div className="control-group">
          <label htmlFor="opponent-select" className="field-label">
            Scouted Opponent
          </label>
          <select
            id="opponent-select"
            value={profile.id}
            onChange={(e) => onSelectProfile(e.target.value)}
            className="select-control"
          >
            {allProfiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.tag})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Macro KPIs */}
      <div className="macro-kpi-grid" aria-label="Opponent macro tendencies">
        <div className="kpi-card">
          <span className="kpi-label">Preferred Tempo</span>
          <strong className="kpi-value">{profile.macro.preferredTempo.replace(/_/g, ' ')}</strong>
          <span className="kpi-meta">Avg {profile.macro.avgGameMinutes}m</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">First Drake / Grubs</span>
          <strong className="kpi-value">
            {profile.macro.firstDrakePct}% / {profile.macro.voidGrubsPct}%
          </strong>
          <span className="kpi-meta">Baron {profile.macro.firstBaronPct}%</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Side Win Rate</span>
          <strong className="kpi-value">
            Blue {profile.macro.blueWinRate}% · Red {profile.macro.redWinRate}%
          </strong>
          <span className="kpi-meta">
            GD@15 {profile.macro.goldDiffAt15 >= 0 ? '+' : ''}
            {profile.macro.goldDiffAt15}g
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Priority Bans</span>
          <div className="chip-row">
            {profile.priorityBans.map((id) => {
              const champ = getChampionById(id);
              const isLocked = lockedChampIds.has(id);
              return (
                <button
                  key={id}
                  type="button"
                  className={`mini-chip${isLocked ? ' is-locked' : ''}`}
                  disabled={!onQuickBanOrPick || isLocked}
                  onClick={() => onQuickBanOrPick?.(id)}
                >
                  {champ?.name ?? id}
                  {isLocked ? ' (Locked)' : ''}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fearless Scarcity Strip */}
      <div className="scarcity-strip" aria-label="Role Fearless scarcity meter">
        {(['TOP', 'JUNGLE', 'MID', 'BOT', 'SUPPORT'] as Role[]).map((role) => {
          const item = scarcityReport[role];
          return (
            <div
              key={role}
              className={`scarcity-cell${item.critical ? ' is-critical' : ''}`}
            >
              <span className="scarcity-role">
                <RoleIcon role={role} size={14} />
                {role}
              </span>
              <span className="scarcity-count">
                {item.remaining}/{item.totalMeta} S-tier open
              </span>
              {item.critical && <span className="alert-tag">CLIFF</span>}
            </div>
          );
        })}
      </div>

      {/* Semantic Roster Table */}
      <div className="table-scroll">
        <table className="scouting-table">
          <caption>
            Opponent player champion pools with live Fearless lockout status
          </caption>
          <thead>
            <tr>
              <th scope="col">Role</th>
              <th scope="col">Player</th>
              <th scope="col">Fearless Risk</th>
              <th scope="col">Stage-Ready Pool (Click to draft/ban)</th>
            </tr>
          </thead>
          <tbody>
            {profile.roster.map((player) => {
              const unlockedCount = player.pool.filter(
                (entry) => !lockedChampIds.has(entry.championId),
              ).length;

              return (
                <tr key={player.handle}>
                  <th scope="row" className="role-cell">
                    <span className="role-badge">
                      <RoleIcon role={player.role} size={14} />
                      {player.role}
                    </span>
                  </th>
                  <td>
                    <strong>{player.handle}</strong>
                    <div className="sub-note">
                      {unlockedCount}/{player.pool.length} tracked open
                    </div>
                  </td>
                  <td>
                    <span
                      className={`risk-pill risk-${player.fearlessVulnerability.toLowerCase()}`}
                    >
                      {player.fearlessVulnerability === 'HIGH' ? '▲ ' : ''}
                      {player.fearlessVulnerability}
                    </span>
                  </td>
                  <td>
                    <div className="pool-chips">
                      {player.pool.map((entry) => {
                        const champ = getChampionById(entry.championId);
                        const locked = lockedChampIds.has(entry.championId);
                        return (
                          <button
                            key={entry.championId}
                            type="button"
                            className={`pool-chip tier-${entry.priority.toLowerCase()}${locked ? ' is-locked' : ''}`}
                            disabled={locked || !onQuickBanOrPick}
                            onClick={() => onQuickBanOrPick?.(entry.championId)}
                          >
                            <span className="tier-tag">{entry.priority}</span>
                            <span>{champ?.name ?? entry.championId}</span>
                            <span className="wr-tag">{entry.winRate}%</span>
                            {locked && <span className="locked-tag">LOCKED</span>}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Signature Combos */}
      <div className="combos-row">
        {profile.signatureCombos.map((combo, idx) => {
          const c1 = getChampionById(combo.champions[0])?.name ?? combo.champions[0];
          const c2 = getChampionById(combo.champions[1])?.name ?? combo.champions[1];
          const broken =
            lockedChampIds.has(combo.champions[0]) || lockedChampIds.has(combo.champions[1]);
          return (
            <div key={idx} className={`combo-card${broken ? ' is-broken' : ''}`}>
              <div className="combo-title">
                <strong>
                  {c1} + {c2}
                </strong>
                <span className="combo-wr">
                  {broken ? 'Fearless Broken' : `${combo.winRate}% WR`}
                </span>
              </div>
              <p className="combo-note">{combo.note}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
