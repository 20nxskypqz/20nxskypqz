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
    description:
      'เรื่องราวการเริ่มต้นของนักสืบอัจฉริยะที่ต้องซ่อนตัวในร่างเด็ก และไขคดีเพื่อค้นหาความจริงเบื้องหลังองค์กรลึกลับ',
    episodes: [
      {
        id: 1,
        season: 1,
        ep: 1,
        titleTh: 'คดีฆาตกรรมบนรถไฟเหาะ',
        titleEn: 'Roller Coaster Murder Case',
        airDate: 'January 8 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #0047AB, #000044)',
        icon: 'train',
      },
      {
        id: 2,
        season: 1,
        ep: 2,
        titleTh: 'คดีลักพาตัวลูกสาวประธานบริษัท',
        titleEn: "Company President's Daughter Kidnapping Case",
        airDate: 'January 15 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #E60012, #8B0000)',
        icon: 'accessibility_new',
      },
      {
        id: 3,
        season: 1,
        ep: 3,
        titleTh: 'คดีฆาตกรรมในห้องปิดตายของยอดดารา',
        titleEn: "Idol's Locked Room Murder Case",
        airDate: 'January 22 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #F59E0B, #DB2777)',
        icon: 'mic',
      },
      {
        id: 4,
        season: 1,
        ep: 4,
        titleTh: 'คดีลายแทงรหัสลับ',
        titleEn: 'Coded Map of the City Case',
        airDate: 'January 29 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #1e3a8a, #7c3aed)',
        icon: 'map',
      },
      {
        id: 5,
        season: 1,
        ep: 5,
        titleTh: 'คดีระเบิดชินคันเซ็น',
        titleEn: "Shinkansen's Bomb Case",
        airDate: 'February 5 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #ef4444, #f97316)',
        icon: 'bomb',
      },
      {
        id: 6,
        season: 1,
        ep: 6,
        titleTh: 'คดีฆาตกรรมวันวาเลนไทน์',
        titleEn: 'Valentine Murder Case',
        airDate: 'February 12 1996',
        type: 'TV Original',
        gradient: 'linear-gradient(135deg, #ec4899, #be123c)',
        icon: 'favorite',
      },
      {
        id: 7,
        season: 1,
        ep: 7,
        titleTh: 'คดีของขวัญอันตราย',
        titleEn: 'Once-A-Month Present Threat Case',
        airDate: 'February 19 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #10b981, #047857)',
        icon: 'redeem',
      },
      {
        id: 8,
        season: 1,
        ep: 8,
        titleTh: 'คดีฆาตกรรมเจ้าของหอศิลป์',
        titleEn: 'Art Museum Owner Murder Case',
        airDate: 'February 26 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #6366f1, #4338ca)',
        icon: 'palette',
      },
      {
        id: 9,
        season: 1,
        ep: 9,
        titleTh: 'คดีฆาตกรรมอำพราง',
        titleEn: 'Tenkaichi Night Festival Murder Case',
        airDate: 'March 4 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #1e293b, #0f172a)',
        icon: 'photo_camera',
      },
      {
        id: 10,
        season: 1,
        ep: 10,
        titleTh: 'คดีข่มขู่นักฟุตบอลอาชีพ',
        titleEn: 'Pro Soccer Player Blackmail Case',
        airDate: 'March 11 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #84cc16, #166534)',
        icon: 'sports_soccer',
      },
      {
        id: 11,
        season: 1,
        ep: 11,
        titleTh: 'คดีฆาตกรรมเปียโนโซนาต้า (แสงจันทร์)',
        titleEn: 'Moonlight Sonata Murder Case',
        airDate: 'April 8 1996',
        type: 'Manga-Adapted',
        gradient: 'linear-gradient(135deg, #0f172a, #581c87)',
        icon: 'music_note',
      },
    ],
  },
];
