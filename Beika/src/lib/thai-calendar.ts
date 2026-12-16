export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม'
];

export const DAY_NAMES_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
export const DAY_NAMES_FULL = [
  'วันอาทิตย์',
  'วันจันทร์',
  'วันอังคาร',
  'วันพุธ',
  'วันพฤหัสบดี',
  'วันศุกร์',
  'วันเสาร์'
];

const FIXED_HOLIDAYS: Record<string, string> = {
  '01-01': 'วันขึ้นปีใหม่',
  '04-06': 'วันจักรี',
  '04-13': 'วันสงกรานต์',
  '04-14': 'วันสงกรานต์',
  '04-15': 'วันสงกรานต์',
  '05-01': 'วันแรงงานแห่งชาติ',
  '05-04': 'วันฉัตรมงคล',
  '06-03': 'วันเฉลิมพระชนมพรรษาพระราชินี',
  '07-28': 'วันเฉลิมพระชนมพรรษา ร.10',
  '08-12': 'วันแม่แห่งชาติ',
  '10-13': 'วันนวมินทรมหาราช',
  '10-23': 'วันปิยมหาราช',
  '12-05': 'วันพ่อแห่งชาติ',
  '12-10': 'วันรัฐธรรมนูญ',
  '12-31': 'วันสิ้นปี'
};

const MOVABLE_HOLIDAYS: Record<string, string> = {
  '2025-02-12': 'วันมาฆบูชา',
  '2025-05-11': 'วันวิสาขบูชา',
  '2025-07-10': 'วันอาสาฬหบูชา',
  '2025-07-11': 'วันเข้าพรรษา',
  '2026-03-03': 'วันมาฆบูชา',
  '2026-05-31': 'วันวิสาขบูชา',
  '2026-07-29': 'วันอาสาฬหบูชา',
  '2026-07-30': 'วันเข้าพรรษา',
  '2027-02-21': 'วันมาฆบูชา',
  '2027-05-20': 'วันวิสาขบูชา',
  '2027-07-18': 'วันอาสาฬหบูชา',
  '2027-07-19': 'วันเข้าพรรษา'
};

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDateKey(key: string, diffDays: number): string {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + diffDays);
  return formatDateKey(dt);
}

export function formatYear(year: number, yearFormat: 'be' | 'ad'): string {
  return yearFormat === 'ad' ? String(year) : String(year + 543);
}

export function formatTimeDisplay(timeStr: string, timeFormat: '24' | '12'): string {
  if (!timeStr) return '';
  if (timeFormat !== '12') return timeStr;
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

export function getThaiHoliday(date: Date): string | null {
  const fullKey = formatDateKey(date);
  if (MOVABLE_HOLIDAYS[fullKey]) return MOVABLE_HOLIDAYS[fullKey];
  const mdKey = fullKey.slice(5);
  return FIXED_HOLIDAYS[mdKey] || null;
}

export function getLunarInfo(date: Date): { isWanPhra: boolean; label: string } {
  const refUtc = Date.UTC(2024, 0, 11);
  const targetUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const synodic = 29.53058867;
  const diffDays = (targetUtc - refUtc) / 86400000;
  const age = ((diffDays % synodic) + synodic) % synodic;
  const lunarDay = Math.floor(age) + 1;

  if (lunarDay <= 15) {
    return {
      isWanPhra: lunarDay === 8 || lunarDay === 15,
      label: `ขึ้น ${lunarDay} ค่ำ`
    };
  }
  const waning = lunarDay - 15;
  const isLastWaning = Math.floor((age + 1) % synodic) === 0;
  return {
    isWanPhra: waning === 8 || waning === 15 || isLastWaning,
    label: `แรม ${waning} ค่ำ`
  };
}
