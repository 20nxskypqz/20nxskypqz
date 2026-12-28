package com.app20nxskypqz.vela;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "VelaWidget")
public class VelaWidgetPlugin extends Plugin {
    public static final String PREFS_NAME = "vela_native_widget_prefs";
    public static final String KEY_TIMETABLE_PAYLOAD = "timetable_payload_json";

    @PluginMethod
    public void syncTimetable(PluginCall call) {
        String payload = call.getString("payload", "");
        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_TIMETABLE_PAYLOAD, payload).apply();
        TimetableWidgetProvider.updateAllWidgets(context);
        call.resolve();
    }

    @PluginMethod
    public void clearTimetable(PluginCall call) {
        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().remove(KEY_TIMETABLE_PAYLOAD).apply();
        TimetableWidgetProvider.updateAllWidgets(context);
        call.resolve();
    }
}
