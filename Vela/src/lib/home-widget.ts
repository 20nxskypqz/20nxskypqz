import { DEFAULT_BRAND_COLOR, FIREBASE_CONFIG } from '@/lib/config';
import type {
  PublicTimetableWidgetPayload,
  TimetableSlot,
  UserProfile,
  WidgetSize
} from '@/types/vela';

export const VELA_PRODUCTION_URL = 'https://20nxskypqz.pages.dev/App/Vela/';

export function generateWidgetToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getWidgetRestUrl(token: string): string {
  return `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/publicWidgets/${encodeURIComponent(token)}`;
}

export function getAndroidDeepLinkUrl(token: string): string {
  return `vela://widget?token=${encodeURIComponent(token)}`;
}

export function buildWidgetPayload(
  uid: string,
  profile: UserProfile,
  timetable: TimetableSlot[]
): PublicTimetableWidgetPayload {
  const sortedSlots = [...timetable]
    .sort((a, b) => {
      if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
      return (a.startTime || '').localeCompare(b.startTime || '');
    })
    .map((slot) => ({
      dayOfWeek: Number(slot.dayOfWeek),
      slotType: slot.slotType || 'class',
      subject: slot.subject || '',
      startTime: slot.startTime || '08:30',
      endTime: slot.endTime || '09:30',
      room: slot.room || '',
      color: slot.color || profile.brandColor || DEFAULT_BRAND_COLOR
    }));

  return {
    ownerUid: uid,
    updatedAt: Date.now(),
    theme: profile.theme === 'dark' ? 'dark' : 'light',
    brandColor: profile.brandColor || DEFAULT_BRAND_COLOR,
    timeFormat: profile.timeFormat === '12' ? '12' : '24',
    weekStart: profile.weekStart === 1 ? 1 : 0,
    defaultSize: profile.homeWidgetSize || 'medium',
    slots: sortedSlots
  };
}

export function generateScriptableCode(token: string, defaultSize: WidgetSize = 'medium'): string {
  const widgetUrl = getWidgetRestUrl(token);

  return `// Vela Timetable Home Screen Widget (iOS / iPadOS - Scriptable)
// รองรับขนาด Small, Medium และ Large อัตโนมัติตามขนาดที่วางบนหน้าจอโฮม

const WIDGET_URL = ${JSON.stringify(widgetUrl)};
const VELA_APP_URL = ${JSON.stringify(VELA_PRODUCTION_URL)};
const FALLBACK_SIZE = ${JSON.stringify(defaultSize)};
const CACHE_FILENAME = "vela_timetable_widget_cache.json";

const DAY_NAMES = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];

function decodeFirestoreValue(val) {
  if (!val || typeof val !== "object") return null;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    const values = val.arrayValue && val.arrayValue.values ? val.arrayValue.values : [];
    return values.map(decodeFirestoreValue);
  }
  if ("mapValue" in val) {
    const fields = val.mapValue && val.mapValue.fields ? val.mapValue.fields : {};
    const out = {};
    for (const k of Object.keys(fields)) {
      out[k] = decodeFirestoreValue(fields[k]);
    }
    return out;
  }
  return null;
}

function decodeFirestoreDoc(docJson) {
  const fields = docJson && docJson.fields ? docJson.fields : {};
  const out = {};
  for (const k of Object.keys(fields)) {
    out[k] = decodeFirestoreValue(fields[k]);
  }
  return out;
}

function toMinutes(hhmm) {
  const parts = String(hhmm || "00:00").split(":").map(Number);
  return (parts[0] || 0) * 60 + (parts[1] || 0);
}

function formatTime(hhmm, timeFormat) {
  const parts = String(hhmm || "00:00").split(":").map(Number);
  const h = parts[0] || 0;
  const m = parts[1] || 0;
  const mm = String(m).padStart(2, "0");
  if (timeFormat === "12") {
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return h12 + ":" + mm + " " + suffix;
  }
  return String(h).padStart(2, "0") + ":" + mm;
}

async function loadData() {
  const fm = FileManager.local();
  const cachePath = fm.joinPath(fm.documentsDirectory(), CACHE_FILENAME);

  try {
    const req = new Request(WIDGET_URL);
    req.timeoutInterval = 10;
    const raw = await req.loadJSON();
    if (raw && raw.fields) {
      const parsed = decodeFirestoreDoc(raw);
      fm.writeString(cachePath, JSON.stringify(parsed));
      return { data: parsed, offline: false };
    }
  } catch (e) {
    // Fallback to cached data when offline
  }

  if (fm.fileExists(cachePath)) {
    try {
      return { data: JSON.parse(fm.readString(cachePath)), offline: true };
    } catch (e) {
      // Ignore corrupt cache
    }
  }
  return { data: null, offline: true };
}

function getSlotAccent(slot, brandHex) {
  if (slot.slotType === "free") return new Color("#A3A3A3");
  return new Color(slot.color || brandHex || "#FF6411");
}

function addSlotRow(parent, slot, isNow, themeColors, timeFormat, brandHex, compact) {
  const row = parent.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();
  row.spacing = 8;
  row.cornerRadius = 10;
  row.setPadding(compact ? 5 : 6, 8, compact ? 5 : 6, 8);
  row.backgroundColor = isNow ? themeColors.activeRowBg : themeColors.rowBg;

  const bar = row.addStack();
  bar.size = new Size(4, compact ? 22 : 28);
  bar.cornerRadius = 2;
  bar.backgroundColor = getSlotAccent(slot, brandHex);

  const info = row.addStack();
  info.layoutVertically();
  info.spacing = 1;

  const titleRow = info.addStack();
  titleRow.layoutHorizontally();
  titleRow.centerAlignContent();
  titleRow.spacing = 4;

  const subj = titleRow.addText(slot.subject || "คาบเรียน");
  subj.font = Font.semiboldSystemFont(compact ? 12 : 13);
  subj.textColor = themeColors.text;
  subj.lineLimit = 1;

  if (isNow) {
    const badge = titleRow.addText("• กำลังเรียน");
    badge.font = Font.boldSystemFont(10);
    badge.textColor = new Color(brandHex);
    badge.lineLimit = 1;
  }

  if (!compact && slot.room) {
    const roomTxt = info.addText(slot.room);
    roomTxt.font = Font.regularSystemFont(10);
    roomTxt.textColor = themeColors.muted;
    roomTxt.lineLimit = 1;
  }

  row.addSpacer();

  const timeTxt = row.addText(
    formatTime(slot.startTime, timeFormat) + "–" + formatTime(slot.endTime, timeFormat)
  );
  timeTxt.font = Font.mediumMonospacedSystemFont(compact ? 10 : 11);
  timeTxt.textColor = isNow ? new Color(brandHex) : themeColors.muted;
  timeTxt.lineLimit = 1;
}

async function buildWidget() {
  const { data, offline } = await loadData();
  const widget = new ListWidget();
  widget.url = VELA_APP_URL;

  const refreshDate = new Date();
  refreshDate.setMinutes(refreshDate.getMinutes() + 15);
  widget.refreshAfterDate = refreshDate;

  const isDark = data ? data.theme === "dark" : Device.isUsingDarkAppearance();
  const brandHex = (data && data.brandColor) || "#FF6411";
  const timeFormat = (data && data.timeFormat) || "24";
  const family = config.widgetFamily || (data && data.defaultSize) || FALLBACK_SIZE;

  const themeColors = isDark
    ? {
        bg: new Color("#111216"),
        rowBg: new Color("#1C1E24"),
        activeRowBg: new Color(brandHex, 0.2),
        text: new Color("#F5F5F7"),
        muted: new Color("#9CA3AF"),
        divider: new Color("#FFFFFF", 0.1)
      }
    : {
        bg: new Color("#F8F9FB"),
        rowBg: new Color("#FFFFFF"),
        activeRowBg: new Color(brandHex, 0.14),
        text: new Color("#171717"),
        muted: new Color("#737373"),
        divider: new Color("#000000", 0.08)
      };

  widget.backgroundColor = themeColors.bg;
  widget.setPadding(14, 14, 14, 14);

  if (!data) {
    const title = widget.addText("Vela ตารางเรียน");
    title.font = Font.boldSystemFont(14);
    title.textColor = new Color(brandHex);
    widget.addSpacer(6);
    const msg = widget.addText("ไม่สามารถโหลดข้อมูลได้ กรุณาเปิด Vela และซิงก์วิดเจ็ตอีกครั้ง");
    msg.font = Font.regularSystemFont(12);
    msg.textColor = themeColors.muted;
    return widget;
  }

  const now = new Date();
  const todayIdx = now.getDay();
  const tomorrowIdx = (todayIdx + 1) % 7;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const allSlots = Array.isArray(data.slots) ? data.slots : [];
  const todaySlots = allSlots
    .filter((s) => Number(s.dayOfWeek) === todayIdx)
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  const tomorrowSlots = allSlots
    .filter((s) => Number(s.dayOfWeek) === tomorrowIdx)
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

  const currentSlot = todaySlots.find(
    (s) => nowMin >= toMinutes(s.startTime) && nowMin < toMinutes(s.endTime)
  );
  const nextSlot = todaySlots.find((s) => toMinutes(s.startTime) > nowMin);

  // Header
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();

  const dot = header.addStack();
  dot.size = new Size(8, 8);
  dot.cornerRadius = 4;
  dot.backgroundColor = new Color(brandHex);
  header.addSpacer(6);

  const headerTitle = header.addText(
    family === "small" ? "วัน" + DAY_NAMES[todayIdx] : "Vela • วัน" + DAY_NAMES[todayIdx]
  );
  headerTitle.font = Font.boldSystemFont(family === "small" ? 13 : 14);
  headerTitle.textColor = themeColors.text;
  headerTitle.lineLimit = 1;

  header.addSpacer();

  const countText = header.addText(
    offline ? "ออฟไลน์" : todaySlots.length + " คาบ"
  );
  countText.font = Font.mediumSystemFont(11);
  countText.textColor = themeColors.muted;

  widget.addSpacer(8);

  if (family === "small") {
    const focus = currentSlot || nextSlot;
    if (!focus) {
      const empty = widget.addText(
        todaySlots.length === 0 ? "วันนี้ไม่มีคาบเรียน" : "เรียนครบทุกคาบแล้ววันนี้"
      );
      empty.font = Font.mediumSystemFont(13);
      empty.textColor = themeColors.muted;
      widget.addSpacer();
      if (tomorrowSlots.length > 0) {
        const tm = widget.addText(
          "พรุ่งนี้: " + tomorrowSlots[0].subject + " (" + formatTime(tomorrowSlots[0].startTime, timeFormat) + ")"
        );
        tm.font = Font.regularSystemFont(10);
        tm.textColor = themeColors.muted;
        tm.lineLimit = 2;
      }
      return widget;
    }

    const status = widget.addText(currentSlot ? "กำลังเรียนตอนนี้" : "คาบถัดไป");
    status.font = Font.boldSystemFont(11);
    status.textColor = new Color(brandHex);
    widget.addSpacer(4);

    const card = widget.addStack();
    card.layoutHorizontally();
    card.spacing = 7;

    const bar = card.addStack();
    bar.size = new Size(4, 46);
    bar.cornerRadius = 2;
    bar.backgroundColor = getSlotAccent(focus, brandHex);

    const col = card.addStack();
    col.layoutVertically();
    col.spacing = 2;

    const subj = col.addText(focus.subject || "คาบเรียน");
    subj.font = Font.boldSystemFont(15);
    subj.textColor = themeColors.text;
    subj.lineLimit = 2;

    const tm = col.addText(
      formatTime(focus.startTime, timeFormat) + "–" + formatTime(focus.endTime, timeFormat)
    );
    tm.font = Font.mediumMonospacedSystemFont(11);
    tm.textColor = themeColors.muted;

    if (focus.room) {
      const rm = col.addText(focus.room);
      rm.font = Font.regularSystemFont(10);
      rm.textColor = themeColors.muted;
      rm.lineLimit = 1;
    }

    widget.addSpacer();

    if (currentSlot && nextSlot) {
      const upNext = widget.addText(
        "ถัดไป: " + nextSlot.subject + " (" + formatTime(nextSlot.startTime, timeFormat) + ")"
      );
      upNext.font = Font.regularSystemFont(10);
      upNext.textColor = themeColors.muted;
      upNext.lineLimit = 1;
    }

    return widget;
  }

  if (family === "medium") {
    if (todaySlots.length === 0) {
      widget.addSpacer();
      const empty = widget.addText("วันนี้ไม่มีคาบเรียน");
      empty.font = Font.mediumSystemFont(14);
      empty.textColor = themeColors.muted;
      empty.centerAlignText();
      widget.addSpacer();
      return widget;
    }

    const upcoming = todaySlots.filter((s) => toMinutes(s.endTime) > nowMin);
    const displayList = (upcoming.length > 0 ? upcoming : todaySlots).slice(0, 3);

    const listStack = widget.addStack();
    listStack.layoutVertically();
    listStack.spacing = 5;

    for (const slot of displayList) {
      const isNow = Boolean(currentSlot && slot === currentSlot);
      addSlotRow(listStack, slot, isNow, themeColors, timeFormat, brandHex, true);
    }

    const hiddenCount = (upcoming.length > 0 ? upcoming.length : todaySlots.length) - displayList.length;
    if (hiddenCount > 0) {
      widget.addSpacer(4);
      const more = widget.addText("+ อีก " + hiddenCount + " คาบ");
      more.font = Font.regularSystemFont(10);
      more.textColor = themeColors.muted;
    } else {
      widget.addSpacer();
    }

    return widget;
  }

  // Large / ExtraLarge
  if (todaySlots.length === 0) {
    const empty = widget.addText("วันนี้ไม่มีคาบเรียน");
    empty.font = Font.mediumSystemFont(13);
    empty.textColor = themeColors.muted;
  } else {
    const listStack = widget.addStack();
    listStack.layoutVertically();
    listStack.spacing = 6;
    const maxToday = tomorrowSlots.length > 0 ? 5 : 7;
    for (const slot of todaySlots.slice(0, maxToday)) {
      const isNow = Boolean(currentSlot && slot === currentSlot);
      addSlotRow(listStack, slot, isNow, themeColors, timeFormat, brandHex, false);
    }
    if (todaySlots.length > maxToday) {
      const more = listStack.addText("+ อีก " + (todaySlots.length - maxToday) + " คาบในวันนี้");
      more.font = Font.regularSystemFont(10);
      more.textColor = themeColors.muted;
    }
  }

  widget.addSpacer(10);

  const div = widget.addStack();
  div.size = new Size(0, 1);
  div.backgroundColor = themeColors.divider;

  widget.addSpacer(8);

  const tmHeader = widget.addText("พรุ่งนี้ • วัน" + DAY_NAMES[tomorrowIdx]);
  tmHeader.font = Font.boldSystemFont(12);
  tmHeader.textColor = themeColors.muted;
  widget.addSpacer(5);

  if (tomorrowSlots.length === 0) {
    const tmEmpty = widget.addText("ไม่มีคาบเรียนในวันพรุ่งนี้");
    tmEmpty.font = Font.regularSystemFont(11);
    tmEmpty.textColor = themeColors.muted;
  } else {
    const tmStack = widget.addStack();
    tmStack.layoutVertically();
    tmStack.spacing = 4;
    for (const slot of tomorrowSlots.slice(0, 2)) {
      addSlotRow(tmStack, slot, false, themeColors, timeFormat, brandHex, true);
    }
  }

  widget.addSpacer();
  return widget;
}

const widget = await buildWidget();
if (config.runsInWidget) {
  Script.setWidget(widget);
} else if (FALLBACK_SIZE === "small") {
  await widget.presentSmall();
} else if (FALLBACK_SIZE === "large") {
  await widget.presentLarge();
} else {
  await widget.presentMedium();
}
Script.complete();
`;
}

export function getKwgtFormulaExample(token: string): string {
  const url = getWidgetRestUrl(token);
  return `$wg("${url}", json, .fields.slots.arrayValue.values[0].mapValue.fields.subject.stringValue)$`;
}
