import React, { useEffect, useRef, useState } from 'react';
import {
  buildProfileFromGridSeries,
  fetchGridLolTournaments,
  fetchGridTitles,
  fetchGridTournamentSeries,
  GridSeriesNode,
  GridTitle,
  GridTournament,
} from '../services/gridClient';
import { TeamScoutingProfile } from '../types/draft';

interface GridModalProps {
  open: boolean;
  onClose: () => void;
  onImportProfile: (profile: TeamScoutingProfile) => void;
}

export const GridModal: React.FC<GridModalProps> = ({ open, onClose, onImportProfile }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [endpoint, setEndpoint] = useState('/api/grid');
  const [apiKey, setApiKey] = useState('');
  const [status, setStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [message, setMessage] = useState(
    'Connect using your Devpost GRID API key (or configure GRID_API_KEY in .env for proxy auth).',
  );
  const [titles, setTitles] = useState<GridTitle[]>([]);
  const [tournaments, setTournaments] = useState<GridTournament[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState('');
  const [seriesList, setSeriesList] = useState<GridSeriesNode[]>([]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleLoadTournaments = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('LOADING');
    setMessage('Querying GRID Central Data GraphQL (Titles -> LoL Tournaments)...');
    try {
      const cfg = { endpoint, apiKey };
      const fetchedTitles = await fetchGridTitles(cfg);
      setTitles(fetchedTitles);
      const lolTitle =
        fetchedTitles.find((t) => t.name.toLowerCase().includes('league'))?.id ?? '3';
      const fetchedTournaments = await fetchGridLolTournaments(cfg, lolTitle);
      setTournaments(fetchedTournaments);
      if (fetchedTournaments.length > 0) {
        setSelectedTournamentId(fetchedTournaments[0].id);
      }
      setStatus('SUCCESS');
      setMessage(
        `Connected to GRID! Loaded ${fetchedTournaments.length} League of Legends tournaments.`,
      );
    } catch (err) {
      setStatus('ERROR');
      setMessage(err instanceof Error ? err.message : 'Failed to connect to GRID Central Data API.');
    }
  };

  const handleLoadSeries = async () => {
    if (!selectedTournamentId) return;
    setStatus('LOADING');
    setMessage(`Fetching series for tournament #${selectedTournamentId}...`);
    try {
      const { totalCount, series } = await fetchGridTournamentSeries(
        { endpoint, apiKey },
        selectedTournamentId,
      );
      setSeriesList(series);
      setStatus('SUCCESS');
      setMessage(`Fetched ${series.length} of ${totalCount} scheduled/recent series.`);
    } catch (err) {
      setStatus('ERROR');
      setMessage(err instanceof Error ? err.message : 'Failed to load tournament series.');
    }
  };

  const handleImport = (series: GridSeriesNode) => {
    const tourneyName =
      tournaments.find((t) => t.id === selectedTournamentId)?.name ?? 'GRID Tournament';
    const imported = buildProfileFromGridSeries(series, tourneyName);
    onImportProfile(imported);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-labelledby="grid-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="modal-header">
        <div>
          <h2 id="grid-modal-title">GRID Central Data GraphQL Connector</h2>
          <p className="modal-subtitle">
            Query live esports titles, tournaments, and series into Skyline Draft.
          </p>
        </div>
        <button type="button" className="btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>

      <form onSubmit={handleLoadTournaments} className="modal-form">
        <div className="form-row">
          <label htmlFor="grid-endpoint" className="field-label">
            GraphQL Endpoint
          </label>
          <span id="grid-endpoint-hint" className="field-hint">
            Default /api/grid proxies to https://api-op.grid.gg/central-data/graphql
          </span>
          <input
            id="grid-endpoint"
            type="text"
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            aria-describedby="grid-endpoint-hint"
            className="text-input"
            required
          />
        </div>

        <div className="form-row">
          <label htmlFor="grid-api-key" className="field-label">
            GRID API Key (x-api-key)
          </label>
          <span id="grid-key-hint" className="field-hint">
            Optional if GRID_API_KEY is set in .env. Never persisted to disk.
          </span>
          <input
            id="grid-api-key"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            aria-describedby="grid-key-hint"
            placeholder="Paste hackathon GRID API key"
            autoComplete="off"
            className="text-input"
          />
        </div>

        <div className="modal-actions">
          <button type="submit" className="btn-primary" disabled={status === 'LOADING'}>
            {status === 'LOADING' ? 'Querying GRID...' : '1. Connect & Load LoL Tournaments'}
          </button>
        </div>
      </form>

      <div
        className={`status-banner status-${status.toLowerCase()}`}
        role={status === 'ERROR' ? 'alert' : 'status'}
        aria-live="polite"
      >
        {message}
      </div>

      {titles.length > 0 && (
        <p className="sub-note">
          Detected titles: {titles.map((t) => `${t.name} (#${t.id})`).join(', ')}
        </p>
      )}

      {tournaments.length > 0 && (
        <div className="grid-step-box">
          <div className="form-row">
            <label htmlFor="grid-tournament-select" className="field-label">
              2. Select LoL Tournament
            </label>
            <div className="inline-row">
              <select
                id="grid-tournament-select"
                value={selectedTournamentId}
                onChange={(e) => setSelectedTournamentId(e.target.value)}
                className="select-control"
              >
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (#{t.id})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleLoadSeries}
                disabled={status === 'LOADING'}
              >
                Load Series
              </button>
            </div>
          </div>
        </div>
      )}

      {seriesList.length > 0 && (
        <div className="series-results">
          <h3>3. Import Series into Scouting</h3>
          <ul className="series-list">
            {seriesList.slice(0, 12).map((s) => {
              const names = s.teams
                .map((t) => t.baseInfo?.name)
                .filter(Boolean)
                .join(' vs ');
              return (
                <li key={s.id} className="series-item">
                  <div>
                    <strong>{names || `Series #${s.id}`}</strong>
                    <div className="sub-note">
                      ID: {s.id} · {new Date(s.startTimeScheduled).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => handleImport(s)}
                  >
                    Import Opponent
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </dialog>
  );
};
