import versions from '../clubLogos.json' with { type: 'json' };
import { shareFeedValue } from '../feedUpdates.js';
import { fetchText } from './fetchText.js';

// Resolve once on feed ingestion. Importers own the upstream URLs, while
// the application owns the versioned artwork, including grouped rosters.
export function localizeLogos(feed, leagueId) {
  const catalog = versions[leagueId];
  const base = (import.meta.env?.BASE_URL ?? './') + 'logos/' + leagueId + '/';
  for (const roster of leagueId === 'second' ? feed.groups : [feed]) {
    for (const team of roster.teams) {
      // Keep the official colour source separate from the curated white mark.
      if (typeof team.logo === 'string' && /^https:\/\/(?:www\.tauron(?:1)?liga\.pl|assets\.volleystation\.com|images\.volleyballworld\.com|www\.svleague\.jp)\//.test(team.logo)) team.originalLogo = team.logo;
      const version = catalog && Object.hasOwn(catalog, team.id) && catalog[team.id];
      team.logo = version ? base + team.id + '-' + version + '.png' : '';
    }
  }
}

export function flattenFeed(data, id) {
  if (id !== 'second') return { ...data, matches: Array.isArray(data.matches) ? data.matches : [], teams: Array.isArray(data.teams) ? data.teams : [] };
  const groups = Array.isArray(data.groups) ? data.groups : [];
  return {
    ...data,
    matches: groups.flatMap(group => (group.matches || []).map(match => ({ ...match, group: match.group || group.name }))),
    teams: groups.flatMap(group => group.teams || [])
  };
}
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const validMatch = match => record(match) && nonempty(match.home) && nonempty(match.away);
const validTeam = team => record(team) && nonempty(team.name);
const validRows = rows => rows === undefined || (Array.isArray(rows) && rows.every(row => record(row) && nonempty(row.team)));
const validGroup = group => record(group) && nonempty(group.name) &&
  Array.isArray(group.matches) && group.matches.every(validMatch) &&
  Array.isArray(group.teams) && group.teams.every(validTeam) && validRows(group.table);

export function validateFeed(data, id) {
  const expectedLeague = id === 'pomorska' ? 'pomorska3liga' : id;
  const valid = record(data) && !data.error &&
    (data.league === undefined || data.league === expectedLeague) &&
    (id === 'second'
      ? Array.isArray(data.groups) && data.groups.every(validGroup)
      : Array.isArray(data.matches) && data.matches.every(validMatch) &&
        Array.isArray(data.teams) && data.teams.every(validTeam) && validRows(data.table));
  if (!valid) throw new Error('Nieprawidłowy format danych');
}

// A tiny production version index avoids transferring unchanged season snapshots.
// Never mark a fallback or stale CDN response as a newer version without checking its hash.
const validVersion = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
async function digest(text) {
  if (!globalThis.crypto?.subtle) return null;
  try {
    const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}

export async function fetchFeedVersions(signal) {
  const path = (import.meta.env?.BASE_URL ?? './') + 'data/versions.json';
  const json = JSON.parse(await fetchText(path, signal));
  if (!record(json) || !Object.values(json).every(validVersion)) throw new Error('Nieprawidłowy indeks danych');
  return json;
}

// Identical bodies skip parsing; unchanged data retain their object references.

const feedCache = new Map();
export async function fetchLeague(league, signal, { version, force = false } = {}) {
  const path = (import.meta.env?.BASE_URL ?? './') + 'data/' + league.file;
  const key = league.id + ':' + path;
  const cached = feedCache.get(key);
  if (!force && validVersion(version) && cached?.version === version) return cached.data;
  const text = await fetchText(path, signal);
  if (cached?.text === text) {
    if (validVersion(version) && cached.version !== version) cached.version = await digest(text);
    return cached.data;
  }
  const json = JSON.parse(text);
  validateFeed(json, league.id);
  localizeLogos(json, league.id);
  const data = shareFeedValue(cached?.data, flattenFeed(json, league.id));
  feedCache.set(key, { text, data, version: validVersion(version) ? await digest(text) : null });
  return data;
}
