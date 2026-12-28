package dev.pages.nxskypqz.vela

import android.content.Context
import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

data class TimetableSlotData(
    val dayOfWeek: Int,
    val slotType: String,
    val subject: String,
    val startTime: String,
    val endTime: String,
    val room: String,
    val color: String
)

data class WidgetPayload(
    val theme: String,
    val brandColor: String,
    val timeFormat: String,
    val defaultSize: String,
    val slots: List<TimetableSlotData>
)

object WidgetStore {
    const val VELA_WEB_URL = "https://20nxskypqz.pages.dev/App/Vela/"
    private const val PREFS_NAME = "vela_widget_prefs"
    private const val KEY_TOKEN = "widget_token"
    private const val KEY_CACHE_JSON = "widget_cache_json"
    private const val FIRESTORE_BASE =
        "https://firestore.googleapis.com/v1/projects/vela-20nxskypqz/databases/(default)/documents/publicWidgets/"

    val THAI_DAYS = arrayOf("อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์")

    fun extractToken(rawInput: String): String {
        val trimmed = rawInput.trim()
        if (trimmed.isEmpty()) return ""
        val marker = "/publicWidgets/"
        val idx = trimmed.indexOf(marker)
        if (idx >= 0) {
            return trimmed.substring(idx + marker.length)
                .substringBefore("?")
                .substringBefore("/")
                .trim()
        }
        val queryIdx = trimmed.indexOf("token=")
        if (queryIdx >= 0) {
            return trimmed.substring(queryIdx + "token=".length)
                .substringBefore("&")
                .trim()
        }
        return trimmed
    }

    fun getSavedToken(context: Context): String {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getString(KEY_TOKEN, "") ?: ""
    }

    fun saveToken(context: Context, token: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_TOKEN, token).apply()
    }

    fun getCachedPayload(context: Context): WidgetPayload? {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_CACHE_JSON, null) ?: return null
        return runCatching { parseFirestoreDoc(JSONObject(raw)) }.getOrNull()
    }

    fun fetchAndCache(context: Context, token: String): Result<WidgetPayload> {
        if (token.isBlank()) {
            return Result.failure(IllegalArgumentException("กรุณากรอกลิงก์หรือ Token จาก Vela"))
        }
        return runCatching {
            val encoded = URLEncoder.encode(token, "UTF-8")
            val conn = (URL(FIRESTORE_BASE + encoded).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 10000
                readTimeout = 10000
            }
            val code = conn.responseCode
            val body = (if (code in 200..299) conn.inputStream else conn.errorStream)
                ?.bufferedReader()
                ?.use { it.readText() }
                .orEmpty()
            conn.disconnect()

            if (code !in 200..299) {
                throw IllegalStateException("โหลดข้อมูลไม่สำเร็จ (HTTP $code)")
            }
            val json = JSONObject(body)
            val payload = parseFirestoreDoc(json)
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_CACHE_JSON, body)
                .apply()
            payload
        }
    }

    private fun parseFirestoreDoc(doc: JSONObject): WidgetPayload {
        val fields = doc.optJSONObject("fields") ?: JSONObject()
        val theme = readString(fields, "theme", "light")
        val brandColor = readString(fields, "brandColor", "#FF6411")
        val timeFormat = readString(fields, "timeFormat", "24")
        val defaultSize = readString(fields, "defaultSize", "medium")

        val slots = mutableListOf<TimetableSlotData>()
        val values: JSONArray? = fields
            .optJSONObject("slots")
            ?.optJSONObject("arrayValue")
            ?.optJSONArray("values")

        if (values != null) {
            for (i in 0 until values.length()) {
                val mapFields = values.optJSONObject(i)
                    ?.optJSONObject("mapValue")
                    ?.optJSONObject("fields")
                    ?: continue
                slots.add(
                    TimetableSlotData(
                        dayOfWeek = readInt(mapFields, "dayOfWeek", 0),
                        slotType = readString(mapFields, "slotType", "class"),
                        subject = readString(mapFields, "subject", "คาบเรียน"),
                        startTime = readString(mapFields, "startTime", "08:30"),
                        endTime = readString(mapFields, "endTime", "09:30"),
                        room = readString(mapFields, "room", ""),
                        color = readString(mapFields, "color", brandColor)
                    )
                )
            }
        }

        return WidgetPayload(
            theme = theme,
            brandColor = brandColor,
            timeFormat = timeFormat,
            defaultSize = defaultSize,
            slots = slots
        )
    }

    private fun readString(fields: JSONObject, key: String, fallback: String): String {
        val obj = fields.optJSONObject(key) ?: return fallback
        return obj.optString("stringValue", fallback)
    }

    private fun readInt(fields: JSONObject, key: String, fallback: Int): Int {
        val obj = fields.optJSONObject(key) ?: return fallback
        if (obj.has("integerValue")) {
            return obj.optString("integerValue").toIntOrNull() ?: fallback
        }
        if (obj.has("doubleValue")) {
            return obj.optDouble("doubleValue", fallback.toDouble()).toInt()
        }
        return fallback
    }

    fun toMinutes(hhmm: String): Int {
        val parts = hhmm.split(":")
        val h = parts.getOrNull(0)?.toIntOrNull() ?: 0
        val m = parts.getOrNull(1)?.toIntOrNull() ?: 0
        return h * 60 + m
    }

    fun formatTime(hhmm: String, timeFormat: String): String {
        val parts = hhmm.split(":")
        val h = parts.getOrNull(0)?.toIntOrNull() ?: 0
        val m = parts.getOrNull(1)?.toIntOrNull() ?: 0
        val mm = m.toString().padStart(2, '0')
        if (timeFormat == "12") {
            val suffix = if (h >= 12) "PM" else "AM"
            val h12 = if (h % 12 == 0) 12 else h % 12
            return "$h12:$mm $suffix"
        }
        return "${h.toString().padStart(2, '0')}:$mm"
    }

    fun parseColorSafe(hex: String, fallbackHex: String = "#FF6411"): Int {
        return runCatching { Color.parseColor(hex) }
            .getOrElse { Color.parseColor(fallbackHex) }
    }
}
