import { SEASON_1 } from './season-1';
import type { EpisodeRecord, SeasonInfo } from './types';

export type {
  CaseResolution,
  CharacterGroup,
  EpisodeCharacter,
  EpisodeClue,
  EpisodeDetail,
  EpisodeRecord,
  EpisodeSummary,
  EpisodeType,
  SeasonInfo,
  StoryBeat,
} from './types';

export const SEASONS: SeasonInfo[] = [SEASON_1];

export function getAllEpisodes(): EpisodeRecord[] {
  return SEASONS.flatMap((season) => season.episodes);
}

export function getEpisodeById(id: number): EpisodeRecord | undefined {
  return getAllEpisodes().find((ep) => ep.id === id);
}

export function getAdjacentEpisodes(id: number): {
  prev?: EpisodeRecord;
  next?: EpisodeRecord;
} {
  const all = getAllEpisodes();
  const index = all.findIndex((ep) => ep.id === id);
  if (index === -1) return {};
  return {
    prev: index > 0 ? all[index - 1] : undefined,
    next: index < all.length - 1 ? all[index + 1] : undefined,
  };
}
