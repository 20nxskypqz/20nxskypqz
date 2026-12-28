package dev.pages.nxskypqz.vela

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar
import java.util.concurrent.Executors

class TimetableWidgetProvider : AppWidgetProvider() {

    companion object {
        const val ACTION_REFRESH = "dev.pages.nxskypqz.vela.ACTION_REFRESH_WIDGET"
        private val executor = Executors.newSingleThreadExecutor()

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(
                ComponentName(context, TimetableWidgetProvider::class.java)
            )
            for (id in ids) {
                renderWidget(context, manager, id)
            }
        }

        fun renderWidget(context: Context, manager: AppWidgetManager, appWidgetId: Int) {
            val views = RemoteViews(context.packageName, R.layout.widget_timetable)
            val token = WidgetStore.getSavedToken(context)
            val payload = WidgetStore.getCachedPayload(context)
            val options = manager.getAppWidgetOptions(appWidgetId)
            val minWidth = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250)
            val minHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 130)

            // Determine size bucket dynamically from actual resized dimensions
            val sizeMode = when {
                minWidth < 190 || minHeight < 115 -> "small"
                minHeight >= 220 -> "large"
                else -> "medium"
            }

            val isDark = payload?.theme == "dark"
            val brandColorInt = WidgetStore.parseColorSafe(payload?.brandColor ?: "#FF6411")
            val textPrimary = if (isDark) Color.parseColor("#F5F5F7") else Color.parseColor("#171717")
            val textMuted = if (isDark) Color.parseColor("#9CA3AF") else Color.parseColor("#737373")

            views.setInt(
                R.id.widgetRoot,
                "setBackgroundResource",
                if (isDark) R.drawable.widget_bg_dark else R.drawable.widget_bg_light
            )
            views.setInt(R.id.widgetDot, "setColorFilter", brandColorInt)
            views.setTextColor(R.id.widgetTitle, textPrimary)
            views.setTextColor(R.id.widgetSubtitle, textMuted)
            views.setTextColor(R.id.widgetEmpty, textMuted)
            views.setTextColor(R.id.widgetFooter, textMuted)
            views.setTextColor(R.id.widgetTomorrowHeader, textMuted)

            // Refresh button PendingIntent
            val refreshIntent = Intent(context, TimetableWidgetProvider::class.java).apply {
                action = ACTION_REFRESH
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
            }
            val refreshPi = PendingIntent.getBroadcast(
                context,
                appWidgetId,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widgetRefresh, refreshPi)

            // Root click -> open Vela web if configured, else open setup activity
            val clickIntent = if (token.isNotBlank()) {
                Intent(Intent.ACTION_VIEW, Uri.parse(WidgetStore.VELA_WEB_URL))
            } else {
                Intent(context, MainActivity::class.java)
            }
            val clickPi = PendingIntent.getActivity(
                context,
                appWidgetId + 1000,
                clickIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widgetRoot, clickPi)

            views.removeAllViews(R.id.widgetRowsContainer)
            views.removeAllViews(R.id.widgetTomorrowContainer)
            views.setViewVisibility(R.id.widgetFooter, View.GONE)
            views.setViewVisibility(R.id.widgetTomorrowSection, View.GONE)

            if (token.isBlank() || payload == null) {
                views.setTextViewText(R.id.widgetTitle, "Vela ตารางเรียน")
                views.setTextViewText(R.id.widgetSubtitle, "")
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE)
                views.setTextViewText(
                    R.id.widgetEmpty,
                    if (token.isBlank()) "แตะเพื่อเชื่อมตารางเรียนจาก Vela" else "กำลังโหลดข้อมูล..."
                )
                manager.updateAppWidget(appWidgetId, views)
                return
            }

            val cal = Calendar.getInstance()
            val todayIdx = cal.get(Calendar.DAY_OF_WEEK) - 1 // 0=Sun..6=Sat
            val tomorrowIdx = (todayIdx + 1) % 7
            val nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
            val timeFormat = payload.timeFormat

            val todaySlots = payload.slots
                .filter { it.dayOfWeek == todayIdx }
                .sortedBy { WidgetStore.toMinutes(it.startTime) }
            val tomorrowSlots = payload.slots
                .filter { it.dayOfWeek == tomorrowIdx }
                .sortedBy { WidgetStore.toMinutes(it.startTime) }

            val currentSlot = todaySlots.firstOrNull {
                nowMin >= WidgetStore.toMinutes(it.startTime) && nowMin < WidgetStore.toMinutes(it.endTime)
            }
            val nextSlot = todaySlots.firstOrNull {
                WidgetStore.toMinutes(it.startTime) > nowMin
            }

            val dayName = WidgetStore.THAI_DAYS.getOrElse(todayIdx) { "" }
            views.setTextViewText(
                R.id.widgetTitle,
                if (sizeMode == "small") "วัน$dayName" else "Vela • วัน$dayName"
            )
            views.setTextViewText(R.id.widgetSubtitle, "${todaySlots.size} คาบ")

            if (sizeMode == "small") {
                val focus = currentSlot ?: nextSlot
                if (focus == null) {
                    views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE)
                    views.setTextViewText(
                        R.id.widgetEmpty,
                        if (todaySlots.isEmpty()) "วันนี้ไม่มีคาบเรียน" else "เรียนครบทุกคาบแล้ววันนี้"
                    )
                    if (tomorrowSlots.isNotEmpty()) {
                        val firstTm = tomorrowSlots.first()
                        views.setViewVisibility(R.id.widgetFooter, View.VISIBLE)
                        views.setTextViewText(
                            R.id.widgetFooter,
                            "พรุ่งนี้: ${firstTm.subject} (${WidgetStore.formatTime(firstTm.startTime, timeFormat)})"
                        )
                    }
                } else {
                    views.setViewVisibility(R.id.widgetEmpty, View.GONE)
                    views.addView(
                        R.id.widgetRowsContainer,
                        buildRowView(
                            context = context,
                            slot = focus,
                            isNow = currentSlot != null && focus == currentSlot,
                            isDark = isDark,
                            brandColorInt = brandColorInt,
                            textPrimary = textPrimary,
                            textMuted = textMuted,
                            timeFormat = timeFormat,
                            showMeta = true,
                            statusPrefix = if (currentSlot != null) "กำลังเรียน" else "คาบถัดไป"
                        )
                    )
                    if (currentSlot != null && nextSlot != null) {
                        views.setViewVisibility(R.id.widgetFooter, View.VISIBLE)
                        views.setTextViewText(
                            R.id.widgetFooter,
                            "ถัดไป: ${nextSlot.subject} (${WidgetStore.formatTime(nextSlot.startTime, timeFormat)})"
                        )
                    }
                }
            } else if (sizeMode == "medium") {
                if (todaySlots.isEmpty()) {
                    views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE)
                    views.setTextViewText(R.id.widgetEmpty, "วันนี้ไม่มีคาบเรียน")
                } else {
                    views.setViewVisibility(R.id.widgetEmpty, View.GONE)
                    val upcoming = todaySlots.filter { WidgetStore.toMinutes(it.endTime) > nowMin }
                    val source = if (upcoming.isNotEmpty()) upcoming else todaySlots
                    val maxRows = 3
                    for (slot in source.take(maxRows)) {
                        views.addView(
                            R.id.widgetRowsContainer,
                            buildRowView(
                                context = context,
                                slot = slot,
                                isNow = currentSlot != null && slot == currentSlot,
                                isDark = isDark,
                                brandColorInt = brandColorInt,
                                textPrimary = textPrimary,
                                textMuted = textMuted,
                                timeFormat = timeFormat,
                                showMeta = false,
                                statusPrefix = null
                            )
                        )
                    }
                    if (source.size > maxRows) {
                        views.setViewVisibility(R.id.widgetFooter, View.VISIBLE)
                        views.setTextViewText(R.id.widgetFooter, "+ อีก ${source.size - maxRows} คาบ")
                    }
                }
            } else {
                // Large mode: today's classes + tomorrow preview
                if (todaySlots.isEmpty()) {
                    views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE)
                    views.setTextViewText(R.id.widgetEmpty, "วันนี้ไม่มีคาบเรียน")
                } else {
                    views.setViewVisibility(R.id.widgetEmpty, View.GONE)
                    val maxToday = if (tomorrowSlots.isNotEmpty()) 5 else 7
                    for (slot in todaySlots.take(maxToday)) {
                        views.addView(
                            R.id.widgetRowsContainer,
                            buildRowView(
                                context = context,
                                slot = slot,
                                isNow = currentSlot != null && slot == currentSlot,
                                isDark = isDark,
                                brandColorInt = brandColorInt,
                                textPrimary = textPrimary,
                                textMuted = textMuted,
                                timeFormat = timeFormat,
                                showMeta = true,
                                statusPrefix = null
                            )
                        )
                    }
                    if (todaySlots.size > maxToday) {
                        views.setViewVisibility(R.id.widgetFooter, View.VISIBLE)
                        views.setTextViewText(
                            R.id.widgetFooter,
                            "+ อีก ${todaySlots.size - maxToday} คาบในวันนี้"
                        )
                    }
                }

                views.setViewVisibility(R.id.widgetTomorrowSection, View.VISIBLE)
                val tmDayName = WidgetStore.THAI_DAYS.getOrElse(tomorrowIdx) { "" }
                views.setTextViewText(R.id.widgetTomorrowHeader, "พรุ่งนี้ • วัน$tmDayName")
                if (tomorrowSlots.isEmpty()) {
                    views.setTextViewText(
                        R.id.widgetTomorrowHeader,
                        "พรุ่งนี้ • วัน$tmDayName (ไม่มีคาบเรียน)"
                    )
                } else {
                    for (slot in tomorrowSlots.take(2)) {
                        views.addView(
                            R.id.widgetTomorrowContainer,
                            buildRowView(
                                context = context,
                                slot = slot,
                                isNow = false,
                                isDark = isDark,
                                brandColorInt = brandColorInt,
                                textPrimary = textPrimary,
                                textMuted = textMuted,
                                timeFormat = timeFormat,
                                showMeta = false,
                                statusPrefix = null
                            )
                        )
                    }
                }
            }

            manager.updateAppWidget(appWidgetId, views)
        }

        private fun buildRowView(
            context: Context,
            slot: TimetableSlotData,
            isNow: Boolean,
            isDark: Boolean,
            brandColorInt: Int,
            textPrimary: Int,
            textMuted: Int,
            timeFormat: String,
            showMeta: Boolean,
            statusPrefix: String?
        ): RemoteViews {
            val row = RemoteViews(context.packageName, R.layout.widget_timetable_row)
            val rowBg = when {
                isNow -> R.drawable.widget_row_active
                isDark -> R.drawable.widget_row_dark
                else -> R.drawable.widget_row_light
            }
            row.setInt(R.id.rowRoot, "setBackgroundResource", rowBg)

            val barColor = if (slot.slotType == "free") {
                Color.parseColor("#A3A3A3")
            } else {
                WidgetStore.parseColorSafe(slot.color)
            }
            row.setInt(R.id.rowBar, "setBackgroundColor", barColor)

            val subjectLabel = if (isNow) "${slot.subject} • กำลังเรียน" else slot.subject
            row.setTextViewText(R.id.rowSubject, subjectLabel)
            row.setTextColor(R.id.rowSubject, textPrimary)

            val metaText = listOfNotNull(
                statusPrefix?.takeIf { it.isNotBlank() },
                slot.room.takeIf { it.isNotBlank() }
            ).joinToString(" • ")

            if (showMeta && metaText.isNotBlank()) {
                row.setViewVisibility(R.id.rowMeta, View.VISIBLE)
                row.setTextViewText(R.id.rowMeta, metaText)
                row.setTextColor(R.id.rowMeta, if (statusPrefix != null) brandColorInt else textMuted)
            } else {
                row.setViewVisibility(R.id.rowMeta, View.GONE)
            }

            val timeLabel =
                "${WidgetStore.formatTime(slot.startTime, timeFormat)}–${WidgetStore.formatTime(slot.endTime, timeFormat)}"
            row.setTextViewText(R.id.rowTime, timeLabel)
            row.setTextColor(R.id.rowTime, if (isNow) brandColorInt else textMuted)
            return row
        }
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (id in appWidgetIds) {
            renderWidget(context, appWidgetManager, id)
        }
        val token = WidgetStore.getSavedToken(context)
        if (token.isNotBlank()) {
            val pendingResult = goAsync()
            executor.execute {
                try {
                    WidgetStore.fetchAndCache(context.applicationContext, token)
                    for (id in appWidgetIds) {
                        renderWidget(context.applicationContext, appWidgetManager, id)
                    }
                } finally {
                    pendingResult.finish()
                }
            }
        }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        renderWidget(context, appWidgetManager, appWidgetId)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH) {
            val token = WidgetStore.getSavedToken(context)
            if (token.isBlank()) {
                updateAllWidgets(context)
                return
            }
            val pendingResult = goAsync()
            executor.execute {
                try {
                    WidgetStore.fetchAndCache(context.applicationContext, token)
                    updateAllWidgets(context.applicationContext)
                } finally {
                    pendingResult.finish()
                }
            }
        }
    }
}
