export type EpisodeType = 'Manga-Adapted' | 'TV Original';

export type CharacterGroup = 'main' | 'police' | 'case' | 'organization';

export interface EpisodeCharacter {
  name: string;
  role: string;
  group: CharacterGroup;
  description: string;
  isFirstAppearance?: boolean;
  isVictim?: boolean;
}

export interface EpisodeClue {
  id: string;
  title: string;
  category: string;
  detail: string;
  isKeyClue?: boolean;
}

export interface StoryBeat {
  step: number;
  title: string;
  location?: string;
  summary: string;
}

export interface CaseResolution {
  culprit: string;
  method: string;
  keyDeduction: string;
  motive: string;
}

export interface EpisodeDetail {
  thEp?: number;
  titleJp?: string;
  titleRomaji?: string;
  remasterDate?: string;
  mangaRef?: string;
  storyArcTag?: string;
  synopsis: string;
  beats: StoryBeat[];
  characters: EpisodeCharacter[];
  clues: EpisodeClue[];
  resolution?: CaseResolution;
  mainPlotImpact?: string;
  highlights?: string[];
}

export interface EpisodeSummary {
  id: number;
  season: number;
  ep: number;
  titleTh: string;
  titleEn: string;
  airDate: string;
  type: EpisodeType;
  gradient: string;
  icon: string;
}

export interface EpisodeRecord extends EpisodeSummary {
  detail?: EpisodeDetail;
}

export interface SeasonInfo {
  season: number;
  year: string;
  description: string;
  episodes: EpisodeRecord[];
}
