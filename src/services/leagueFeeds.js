import { shareFeedValue } from '../feedUpdates.js';
import { fetchText } from './fetchText.js';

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

// Requests stay fresh; identical bodies skip parsing and changed bodies retain
// references for unchanged teams and matches. One bounded snapshot per league.
const feedCache = new Map();
export async function fetchLeague(league, signal) {
  const path = (import.meta.env?.BASE_URL ?? './') + 'data/' + league.file;
  const text = await fetchText(path, signal);
  const key = league.id + ':' + path;
  const cached = feedCache.get(key);
  if (cached?.text === text) return cached.data;
  const json = JSON.parse(text);
  validateFeed(json, league.id);
  const data = shareFeedValue(cached?.data, flattenFeed(json, league.id));
  feedCache.set(key, { text, data });
  return data;
}
