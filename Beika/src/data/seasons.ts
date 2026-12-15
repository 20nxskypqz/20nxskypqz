export type EpisodeType = 'Manga-Adapted' | 'TV Original';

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

export interface SeasonInfo {
  season: number;
  year: string;
  description: string;
  episodes: EpisodeSummary[];
}

export const SEASONS: SeasonInfo[] = [
  {
    season: 1,
    year: '1996',
    description: 'จุดเริ่มต้นของยอดนักสืบจิ๋วโคนัน เมื่อคุโด้ ชินอิจิ ถูกองค์กรชุดดำกรอกยาพิษจนตัวหดเล็กลง',
    episodes: [
      {
        id: 1,
        season: 1,
        ep: 1,
        titleTh: 'คดีฆาตกรรมบนรถไฟเหาะ',
        titleEn: 'Roller Coaster Murder Case',
        airDate: 'January 8, 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #003DA5 0%, #000044 100%)',
        icon: 'attractions',
      },
    ],
  },
];
