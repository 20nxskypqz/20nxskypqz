const FIXED_HOLIDAYS = {
  '01-01': 'วันขึ้นปีใหม่',
  '04-06': 'วันจักรี',
  '04-13': 'วันสงกรานต์',
  '04-14': 'วันสงกรานต์',
  '04-15': 'วันสงกรานต์',
  '05-01': 'วันแรงงาน',
  '05-04': 'วันฉัตรมงคล',
  '06-03': 'วันเฉลิมฯ พระราชินี',
  '07-28': 'วันเฉลิมฯ ร.10',
  '08-12': 'วันแม่แห่งชาติ',
  '10-13': 'วันนวมินทรมหาราช',
  '10-23': 'วันปิยมหาราช',
  '12-05': 'วันพ่อแห่งชาติ',
  '12-10': 'วันรัฐธรรมนูญ',
  '12-31': 'วันสิ้นปี'
};

const VARIABLE_HOLIDAYS = {
  '2026-03-03': 'วันมาฆบูชา',
  '2026-05-31': 'วันวิสาขบูชา',
  '2026-07-29': 'วันอาสาฬหบูชา',
  '2026-07-30': 'วันเข้าพรรษา',
  '2027-02-21': 'วันมาฆบูชา',
  '2027-05-20': 'วันวิสาขบูชา',
  '2027-07-18': 'วันอาสาฬหบูชา',
  '2027-07-19': 'วันเข้าพรรษา'
};

export const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

export function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getThaiHoliday(date) {
  const fullKey = formatDateKey(date);
  if (VARIABLE_HOLIDAYS[fullKey]) return VARIABLE_HOLIDAYS[fullKey];
  const shortKey = fullKey.slice(5);
  return FIXED_HOLIDAYS[shortKey] || null;
}

function getLunarDayIndex(date) {
  const synodicMonth = 29.53058867;
  const knownNewMoon = Date.UTC(2026, 0, 18, 19, 52, 0);
  const currentUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  const diffDays = (currentUtc - knownNewMoon) / 86400000;
  const phase = ((diffDays % synodicMonth) + synodicMonth) % synodicMonth;
  return Math.floor(phase) + 1;
}

export function getLunarInfo(date) {
  const day = getLunarDayIndex(date);
  const tomorrow = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  const tomorrowDay = getLunarDayIndex(tomorrow);

  let label = '';
  let isWanPhra = false;

  if (day <= 15) {
    label = `ขึ้น ${day} ค่ำ`;
    if (day === 8 || day === 15) isWanPhra = true;
  } else {
    const waning = day - 15;
    label = `แรม ${waning} ค่ำ`;
    if (waning === 8 || tomorrowDay === 1) isWanPhra = true;
  }

  return { label, isWanPhra };
}
