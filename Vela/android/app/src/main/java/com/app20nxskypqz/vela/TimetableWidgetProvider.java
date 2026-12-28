package com.app20nxskypqz.vela;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

public class TimetableWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_REFRESH = "com.app20nxskypqz.vela.ACTION_REFRESH_WIDGET";
    private static final String[] THAI_DAYS = {
        "อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"
    };

    private static class Slot {
        int dayOfWeek;
        String slotType;
        String subject;
        String startTime;
        String endTime;
        String room;
        String color;
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, TimetableWidgetProvider.class));
        for (int id : ids) {
            renderWidget(context, manager, id);
        }
    }

    public static void renderWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_timetable);
        SharedPreferences prefs = context.getSharedPreferences(
            VelaWidgetPlugin.PREFS_NAME, Context.MODE_PRIVATE
        );
        String rawJson = prefs.getString(VelaWidgetPlugin.KEY_TIMETABLE_PAYLOAD, null);

        Bundle options = manager.getAppWidgetOptions(appWidgetId);
        int minWidth = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
        int minHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 130);

        String sizeMode;
        if (minWidth < 190 || minHeight < 115) {
            sizeMode = "small";
        } else if (minHeight >= 220) {
            sizeMode = "large";
        } else {
            sizeMode = "medium";
        }

        boolean isDark = false;
        String brandHex = "#FF6411";
        String timeFormat = "24";
        List<Slot> allSlots = new ArrayList<>();
        boolean hasPayload = false;

        if (rawJson != null && !rawJson.trim().isEmpty()) {
            try {
                JSONObject obj = new JSONObject(rawJson);
                isDark = "dark".equals(obj.optString("theme", "light"));
                brandHex = obj.optString("brandColor", "#FF6411");
                timeFormat = obj.optString("timeFormat", "24");
                JSONArray arr = obj.optJSONArray("slots");
                if (arr != null) {
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject item = arr.optJSONObject(i);
                        if (item == null) continue;
                        Slot s = new Slot();
                        s.dayOfWeek = item.optInt("dayOfWeek", 0);
                        s.slotType = item.optString("slotType", "class");
                        s.subject = item.optString("subject", "คาบเรียน");
                        s.startTime = item.optString("startTime", "08:30");
                        s.endTime = item.optString("endTime", "09:30");
                        s.room = item.optString("room", "");
                        s.color = item.optString("color", brandHex);
                        allSlots.add(s);
                    }
                }
                hasPayload = true;
            } catch (Exception ignored) {
                hasPayload = false;
            }
        }

        int brandColorInt = parseColorSafe(brandHex, "#FF6411");
        int textPrimary = Color.parseColor(isDark ? "#F5F5F7" : "#171717");
        int textMuted = Color.parseColor(isDark ? "#9CA3AF" : "#737373");

        views.setInt(
            R.id.widgetRoot,
            "setBackgroundResource",
            isDark ? R.drawable.widget_bg_dark : R.drawable.widget_bg_light
        );
        views.setInt(R.id.widgetDot, "setColorFilter", brandColorInt);
        views.setTextColor(R.id.widgetTitle, textPrimary);
        views.setTextColor(R.id.widgetSubtitle, textMuted);
        views.setTextColor(R.id.widgetEmpty, textMuted);
        views.setTextColor(R.id.widgetFooter, textMuted);
        views.setTextColor(R.id.widgetTomorrowHeader, textMuted);

        // Refresh button PendingIntent
        Intent refreshIntent = new Intent(context, TimetableWidgetProvider.class);
        refreshIntent.setAction(ACTION_REFRESH);
        refreshIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId);
        PendingIntent refreshPi = PendingIntent.getBroadcast(
            context,
            appWidgetId,
            refreshIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widgetRefresh, refreshPi);

        // Tap widget -> open Vela Android app directly
        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent launchPi = PendingIntent.getActivity(
            context,
            appWidgetId + 1000,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widgetRoot, launchPi);

        views.removeAllViews(R.id.widgetRowsContainer);
        views.removeAllViews(R.id.widgetTomorrowContainer);
        views.setViewVisibility(R.id.widgetFooter, View.GONE);
        views.setViewVisibility(R.id.widgetTomorrowSection, View.GONE);

        if (!hasPayload) {
            views.setTextViewText(R.id.widgetTitle, "Vela ตารางเรียน");
            views.setTextViewText(R.id.widgetSubtitle, "");
            views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
            views.setTextViewText(R.id.widgetEmpty, "แตะเพื่อเปิด Vela และเข้าสู่ระบบ");
            manager.updateAppWidget(appWidgetId, views);
            return;
        }

        Calendar cal = Calendar.getInstance();
        int todayIdx = cal.get(Calendar.DAY_OF_WEEK) - 1;
        int tomorrowIdx = (todayIdx + 1) % 7;
        int nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);

        List<Slot> todaySlots = filterAndSortByDay(allSlots, todayIdx);
        List<Slot> tomorrowSlots = filterAndSortByDay(allSlots, tomorrowIdx);

        Slot currentSlot = null;
        Slot nextSlot = null;
        for (Slot s : todaySlots) {
            int start = toMinutes(s.startTime);
            int end = toMinutes(s.endTime);
            if (currentSlot == null && nowMin >= start && nowMin < end) {
                currentSlot = s;
            }
            if (nextSlot == null && start > nowMin) {
                nextSlot = s;
            }
        }

        String dayName = THAI_DAYS[todayIdx >= 0 && todayIdx < 7 ? todayIdx : 0];
        views.setTextViewText(
            R.id.widgetTitle,
            "small".equals(sizeMode) ? ("วัน" + dayName) : ("Vela • วัน" + dayName)
        );
        views.setTextViewText(R.id.widgetSubtitle, todaySlots.size() + " คาบ");

        if ("small".equals(sizeMode)) {
            Slot focus = currentSlot != null ? currentSlot : nextSlot;
            if (focus == null) {
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
                views.setTextViewText(
                    R.id.widgetEmpty,
                    todaySlots.isEmpty() ? "วันนี้ไม่มีคาบเรียน" : "เรียนครบทุกคาบแล้ววันนี้"
                );
                if (!tomorrowSlots.isEmpty()) {
                    Slot tm = tomorrowSlots.get(0);
                    views.setViewVisibility(R.id.widgetFooter, View.VISIBLE);
                    views.setTextViewText(
                        R.id.widgetFooter,
                        "พรุ่งนี้: " + tm.subject + " (" + formatTime(tm.startTime, timeFormat) + ")"
                    );
                }
            } else {
                views.setViewVisibility(R.id.widgetEmpty, View.GONE);
                views.addView(
                    R.id.widgetRowsContainer,
                    buildRowView(
                        context,
                        focus,
                        currentSlot != null && focus == currentSlot,
                        isDark,
                        brandColorInt,
                        textPrimary,
                        textMuted,
                        timeFormat,
                        true,
                        currentSlot != null ? "กำลังเรียน" : "คาบถัดไป"
                    )
                );
                if (currentSlot != null && nextSlot != null) {
                    views.setViewVisibility(R.id.widgetFooter, View.VISIBLE);
                    views.setTextViewText(
                        R.id.widgetFooter,
                        "ถัดไป: " + nextSlot.subject + " (" + formatTime(nextSlot.startTime, timeFormat) + ")"
                    );
                }
            }
        } else if ("medium".equals(sizeMode)) {
            if (todaySlots.isEmpty()) {
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
                views.setTextViewText(R.id.widgetEmpty, "วันนี้ไม่มีคาบเรียน");
            } else {
                views.setViewVisibility(R.id.widgetEmpty, View.GONE);
                List<Slot> upcoming = new ArrayList<>();
                for (Slot s : todaySlots) {
                    if (toMinutes(s.endTime) > nowMin) {
                        upcoming.add(s);
                    }
                }
                List<Slot> source = upcoming.isEmpty() ? todaySlots : upcoming;
                int maxRows = 3;
                int limit = Math.min(source.size(), maxRows);
                for (int i = 0; i < limit; i++) {
                    Slot s = source.get(i);
                    views.addView(
                        R.id.widgetRowsContainer,
                        buildRowView(
                            context,
                            s,
                            currentSlot != null && s == currentSlot,
                            isDark,
                            brandColorInt,
                            textPrimary,
                            textMuted,
                            timeFormat,
                            false,
                            null
                        )
                    );
                }
                if (source.size() > maxRows) {
                    views.setViewVisibility(R.id.widgetFooter, View.VISIBLE);
                    views.setTextViewText(R.id.widgetFooter, "+ อีก " + (source.size() - maxRows) + " คาบ");
                }
            }
        } else {
            // Large mode: today's classes + tomorrow preview
            if (todaySlots.isEmpty()) {
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
                views.setTextViewText(R.id.widgetEmpty, "วันนี้ไม่มีคาบเรียน");
            } else {
                views.setViewVisibility(R.id.widgetEmpty, View.GONE);
                int maxToday = tomorrowSlots.isEmpty() ? 7 : 5;
                int limit = Math.min(todaySlots.size(), maxToday);
                for (int i = 0; i < limit; i++) {
                    Slot s = todaySlots.get(i);
                    views.addView(
                        R.id.widgetRowsContainer,
                        buildRowView(
                            context,
                            s,
                            currentSlot != null && s == currentSlot,
                            isDark,
                            brandColorInt,
                            textPrimary,
                            textMuted,
                            timeFormat,
                            true,
                            null
                        )
                    );
                }
                if (todaySlots.size() > maxToday) {
                    views.setViewVisibility(R.id.widgetFooter, View.VISIBLE);
                    views.setTextViewText(
                        R.id.widgetFooter,
                        "+ อีก " + (todaySlots.size() - maxToday) + " คาบในวันนี้"
                    );
                }
            }

            views.setViewVisibility(R.id.widgetTomorrowSection, View.VISIBLE);
            String tmDayName = THAI_DAYS[tomorrowIdx >= 0 && tomorrowIdx < 7 ? tomorrowIdx : 0];
            if (tomorrowSlots.isEmpty()) {
                views.setTextViewText(
                    R.id.widgetTomorrowHeader,
                    "พรุ่งนี้ • วัน" + tmDayName + " (ไม่มีคาบเรียน)"
                );
            } else {
                views.setTextViewText(R.id.widgetTomorrowHeader, "พรุ่งนี้ • วัน" + tmDayName);
                int tmLimit = Math.min(tomorrowSlots.size(), 2);
                for (int i = 0; i < tmLimit; i++) {
                    views.addView(
                        R.id.widgetTomorrowContainer,
                        buildRowView(
                            context,
                            tomorrowSlots.get(i),
                            false,
                            isDark,
                            brandColorInt,
                            textPrimary,
                            textMuted,
                            timeFormat,
                            false,
                            null
                        )
                    );
                }
            }
        }

        manager.updateAppWidget(appWidgetId, views);
    }

    private static RemoteViews buildRowView(
        Context context,
        Slot slot,
        boolean isNow,
        boolean isDark,
        int brandColorInt,
        int textPrimary,
        int textMuted,
        String timeFormat,
        boolean showMeta,
        String statusPrefix
    ) {
        RemoteViews row = new RemoteViews(context.getPackageName(), R.layout.widget_timetable_row);
        int rowBg = isNow
            ? R.drawable.widget_row_active
            : (isDark ? R.drawable.widget_row_dark : R.drawable.widget_row_light);
        row.setInt(R.id.rowRoot, "setBackgroundResource", rowBg);

        int barColor = "free".equals(slot.slotType)
            ? Color.parseColor("#A3A3A3")
            : parseColorSafe(slot.color, "#FF6411");
        row.setInt(R.id.rowBar, "setBackgroundColor", barColor);

        String subjectLabel = isNow ? (slot.subject + " • กำลังเรียน") : slot.subject;
        row.setTextViewText(R.id.rowSubject, subjectLabel);
        row.setTextColor(R.id.rowSubject, textPrimary);

        StringBuilder meta = new StringBuilder();
        if (statusPrefix != null && !statusPrefix.isEmpty()) {
            meta.append(statusPrefix);
        }
        if (slot.room != null && !slot.room.trim().isEmpty()) {
            if (meta.length() > 0) meta.append(" • ");
            meta.append(slot.room.trim());
        }

        if (showMeta && meta.length() > 0) {
            row.setViewVisibility(R.id.rowMeta, View.VISIBLE);
            row.setTextViewText(R.id.rowMeta, meta.toString());
            row.setTextColor(R.id.rowMeta, statusPrefix != null ? brandColorInt : textMuted);
        } else {
            row.setViewVisibility(R.id.rowMeta, View.GONE);
        }

        String timeLabel = formatTime(slot.startTime, timeFormat) + "–" + formatTime(slot.endTime, timeFormat);
        row.setTextViewText(R.id.rowTime, timeLabel);
        row.setTextColor(R.id.rowTime, isNow ? brandColorInt : textMuted);
        return row;
    }

    private static List<Slot> filterAndSortByDay(List<Slot> all, int dayIdx) {
        List<Slot> list = new ArrayList<>();
        for (Slot s : all) {
            if (s.dayOfWeek == dayIdx) {
                list.add(s);
            }
        }
        Collections.sort(list, new Comparator<Slot>() {
            @Override
            public int compare(Slot a, Slot b) {
                return Integer.compare(toMinutes(a.startTime), toMinutes(b.startTime));
            }
        });
        return list;
    }

    private static int toMinutes(String hhmm) {
        if (hhmm == null) return 0;
        String[] parts = hhmm.split(":");
        int h = 0;
        int m = 0;
        try {
            if (parts.length > 0) h = Integer.parseInt(parts[0].trim());
            if (parts.length > 1) m = Integer.parseInt(parts[1].trim());
        } catch (NumberFormatException ignored) {
        }
        return h * 60 + m;
    }

    private static String formatTime(String hhmm, String timeFormat) {
        int mins = toMinutes(hhmm);
        int h = mins / 60;
        int m = mins % 60;
        String mm = (m < 10 ? "0" : "") + m;
        if ("12".equals(timeFormat)) {
            String suffix = h >= 12 ? "PM" : "AM";
            int h12 = h % 12 == 0 ? 12 : (h % 12);
            return h12 + ":" + mm + " " + suffix;
        }
        return (h < 10 ? "0" : "") + h + ":" + mm;
    }

    private static int parseColorSafe(String hex, String fallbackHex) {
        try {
            return Color.parseColor(hex);
        } catch (Exception e) {
            return Color.parseColor(fallbackHex);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            renderWidget(context, appWidgetManager, id);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(
        Context context,
        AppWidgetManager appWidgetManager,
        int appWidgetId,
        Bundle newOptions
    ) {
        renderWidget(context, appWidgetManager, appWidgetId);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            updateAllWidgets(context);
        }
    }
}
