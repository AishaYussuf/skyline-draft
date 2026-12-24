import { TeamScoutingProfile } from '../types/draft';
import { DEMO_SCOUTING_PROFILES } from '../data/scoutingProfiles';

export interface GridTitle {
  id: string;
  name: string;
}

export interface GridTournament {
  id: string;
  name: string;
}

export interface GridTeamNode {
  baseInfo?: {
    id: string;
    name: string;
  };
}

export interface GridSeriesNode {
  id: string;
  startTimeScheduled: string;
  teams: GridTeamNode[];
}

export interface GridConnectionConfig {
  endpoint: string;
  apiKey: string;
}

const TITLES_QUERY = `
  query Titles {
    titles {
      id
      name
    }
  }
`;

const TOURNAMENTS_QUERY = `
  query Tournaments($titleIds: [ID!]) {
    tournaments(filter: { title: { id: { in: $titleIds } } }) {
      totalCount
      edges {
        node {
          id
          name
        }
      }
    }
  }
`;

const ALL_SERIES_QUERY = `
  query AllSeries($tournamentIds: [ID!], $after: Cursor) {
    allSeries(
      filter: { tournament: { id: { in: $tournamentIds }, includeChildren: { equals: true } } }
      orderBy: StartTimeScheduled
      after: $after
    ) {
      totalCount
      edges {
        node {
          id
          startTimeScheduled
          teams {
            baseInfo {
              id
              name
            }
          }
        }
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`;

async function runGridGraphQL<TData>(
  query: string,
  variables: Record<string, unknown>,
  config: GridConnectionConfig,
): Promise<TData> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.apiKey.trim()) {
    headers['x-api-key'] = config.apiKey.trim();
  }

  const response = await fetch(config.endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(
      `GRID API responded with ${response.status}${bodyText ? `: ${bodyText.slice(0, 160)}` : ''}`,
    );
  }

  const payload = (await response.json()) as {
    data?: TData;
    errors?: Array<{ message: string }>;
  };

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((err) => err.message).join('; '));
  }

  if (!payload.data) {
    throw new Error('GRID API returned an empty data payload.');
  }

  return payload.data;
}

export async function fetchGridTitles(config: GridConnectionConfig): Promise<GridTitle[]> {
  const data = await runGridGraphQL<{ titles: GridTitle[] }>(TITLES_QUERY, {}, config);
  return data.titles ?? [];
}

export async function fetchGridLolTournaments(
  config: GridConnectionConfig,
  titleId = '3',
): Promise<GridTournament[]> {
  const data = await runGridGraphQL<{
    tournaments: {
      totalCount: number;
      edges: Array<{ node: GridTournament }>;
    };
  }>(TOURNAMENTS_QUERY, { titleIds: [titleId] }, config);

  return (data.tournaments?.edges ?? []).map((edge) => edge.node);
}

export async function fetchGridTournamentSeries(
  config: GridConnectionConfig,
  tournamentId: string,
  maxPages = 2,
): Promise<{ totalCount: number; series: GridSeriesNode[] }> {
  const collected: GridSeriesNode[] = [];
  let cursor: string | null = null;
  let totalCount = 0;

  for (let page = 0; page < maxPages; page++) {
    const data: {
      allSeries: {
        totalCount: number;
        edges: Array<{ node: GridSeriesNode }>;
        pageInfo: { endCursor: string | null; hasNextPage: boolean };
      };
    } = await runGridGraphQL(
      ALL_SERIES_QUERY,
      {
        tournamentIds: [tournamentId],
        after: cursor,
      },
      config,
    );

    totalCount = data.allSeries?.totalCount ?? collected.length;
    const nodes = (data.allSeries?.edges ?? []).map((edge) => edge.node);
    collected.push(...nodes);

    if (!data.allSeries?.pageInfo?.hasNextPage || !data.allSeries.pageInfo.endCursor) {
      break;
    }
    cursor = data.allSeries.pageInfo.endCursor;
  }

  return { totalCount, series: collected };
}

/**
 * Builds a coach-ready scouting profile from a live GRID Central Data series node,
 * seeding realistic role-pool baselines while tagging the profile with live GRID
 * series metadata so coaches can immediately run Fearless Draft prep against it.
 */
export function buildProfileFromGridSeries(
  series: GridSeriesNode,
  tournamentName: string,
  preferredOpponentName?: string,
): TeamScoutingProfile {
  const teamNames = series.teams
    .map((t) => t.baseInfo?.name)
    .filter((name): name is string => Boolean(name));

  const opponentName =
    preferredOpponentName ||
    teamNames.find((name) => !name.toLowerCase().includes('cloud9')) ||
    teamNames[0] ||
    `GRID Series ${series.id}`;

  const tag = opponentName
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 4) || 'GRID';

  const template = DEMO_SCOUTING_PROFILES[0];

  return {
    ...template,
    id: `grid-${series.id}`,
    name: opponentName,
    tag,
    region: tournamentName || 'GRID Central Data',
    patchWindow: `Series #${series.id} (${new Date(series.startTimeScheduled).toLocaleDateString()})`,
    source: 'GRID',
    seriesId: series.id,
  };
}
