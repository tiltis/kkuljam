package kr.kkuljam;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.health.connect.*;
import android.health.connect.datatypes.DataOrigin;
import android.health.connect.datatypes.SleepSessionRecord;
import android.os.OutcomeReceiver;
import android.os.Process;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.Executor;
import java.util.function.Consumer;
import org.json.*;

final class DeviceRecords {
    static final String READ_SLEEP = "android.permission.health.READ_SLEEP";
    private static final String SAMSUNG = "com.sec.android.app.shealth";
    private static final DateTimeFormatter CLOCK = DateTimeFormatter.ofPattern("HH:mm", Locale.ROOT);
    private final Context context;
    private final Executor worker;
    DeviceRecords(Context context, Executor worker) { this.context = context; this.worker = worker; }

    boolean usageAllowed() {
        AppOpsManager ops = context.getSystemService(AppOpsManager.class);
        return ops != null && ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(), context.getPackageName()) == AppOpsManager.MODE_ALLOWED;
    }

    void load(Consumer<JSONObject> finished) {
        final Instant end = Instant.now(), start = end.minus(5, ChronoUnit.DAYS);
        JSONObject data = new JSONObject();
        put(data, "now", end.toEpochMilli());
        put(data, "usage", "denied");
        put(data, "sessions", new JSONArray());
        put(data, "screens", new JSONArray());
        try {
            if (usageAllowed()) readUsage(start, end, data);
        } catch (RuntimeException e) { put(data, "usage", "unavailable"); }
        readSleep(start, end, data, finished);
    }

    void loadRoomSleep(Consumer<JSONObject> finished) {
        Instant end = Instant.now();
        readSleep(end.minus(30, ChronoUnit.DAYS), end, new JSONObject(), data ->
                finished.accept(roomNights(data.optJSONArray("sleeps"), ZoneId.systemDefault())));
    }

    // Match the report: choose the longest actual session ending on each local date.
    static JSONObject roomNights(JSONArray sessions, ZoneId zone) {
        TreeMap<LocalDate,long[]> byDate = new TreeMap<>();
        for (int i = 0; i < sessions.length(); i++) {
            JSONArray pair = sessions.optJSONArray(i);
            if (pair == null || pair.length() < 2) continue;
            long start = pair.optLong(0), end = pair.optLong(1);
            if (end <= start) continue;
            LocalDate date = Instant.ofEpochMilli(end).atZone(zone).toLocalDate();
            long[] previous = byDate.get(date);
            if (previous == null || end - start > previous[1] - previous[0])
                byDate.put(date, new long[]{start,end,pair.optLong(2,-1)});
        }
        if (byDate.isEmpty()) return null;
        JSONArray nights = new JSONArray();
        JSONObject result = new JSONObject();
        for (Map.Entry<LocalDate,long[]> entry : byDate.entrySet()) {
            LocalDate date = entry.getKey();
            long[] pair = entry.getValue();
            ZonedDateTime start = Instant.ofEpochMilli(pair[0]).atZone(zone);
            ZonedDateTime end = Instant.ofEpochMilli(pair[1]).atZone(zone);
            JSONObject night = new JSONObject();
            put(night, "date", date.toString());
            put(night, "onset", 1440L * ChronoUnit.DAYS.between(date, start.toLocalDate())
                    + start.getHour() * 60 + start.getMinute());
            put(night, "wake", end.getHour() * 60 + end.getMinute());
            if (pair[2] >= 0) put(night, "asleepMinutes", pair[2]);
            nights.put(night);
            if (date.equals(byDate.lastKey())) {
                put(result, "date", date.toString());
                put(result, "start", CLOCK.format(start));
                put(result, "end", CLOCK.format(end));
            }
        }
        put(result, "nights", nights);
        return result;
    }

    private void readSleep(Instant start, Instant end, JSONObject data, Consumer<JSONObject> finished) {
        put(data, "sleeps", new JSONArray());
        if (context.checkSelfPermission(READ_SLEEP) != PackageManager.PERMISSION_GRANTED) {
            put(data, "sleep", "denied"); finished.accept(data); return;
        }
        HealthConnectManager manager = context.getSystemService(HealthConnectManager.class);
        if (manager == null) { put(data, "sleep", "unavailable"); finished.accept(data); return; }
        readSleepPage(manager, start, end, -1, data, finished);
    }

    private void readSleepPage(HealthConnectManager manager, Instant start, Instant end, long token,
                               JSONObject data, Consumer<JSONObject> finished) {
        ReadRecordsRequestUsingFilters.Builder<SleepSessionRecord> request =
                new ReadRecordsRequestUsingFilters.Builder<>(SleepSessionRecord.class)
                .addDataOrigins(new DataOrigin.Builder().setPackageName(SAMSUNG).build())
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build());
        if (token != -1) request.setPageToken(token);
        try {
            manager.readRecords(request.build(), worker, new OutcomeReceiver<ReadRecordsResponse<SleepSessionRecord>, HealthConnectException>() {
                public void onResult(ReadRecordsResponse<SleepSessionRecord> page) {
                    for (SleepSessionRecord s : page.getRecords()) {
                        if (s.getEndTime().isAfter(end) || !s.getEndTime().isAfter(s.getStartTime())) continue;
                        long first = s.getStartTime().toEpochMilli(), last = s.getEndTime().toEpochMilli();
                        JSONArray row = new JSONArray().put(first).put(last);
                        ArrayList<long[]> stages = new ArrayList<>();
                        for (SleepSessionRecord.Stage stage : s.getStages())
                            stages.add(new long[]{stage.getStartTime().toEpochMilli(), stage.getEndTime().toEpochMilli(), stage.getType()});
                        long asleep = asleepMinutes(first, last, stages);
                        if (asleep >= 0) row.put(asleep);
                        data.optJSONArray("sleeps").put(row);
                    }
                    if (page.getNextPageToken() != -1) { readSleepPage(manager, start, end, page.getNextPageToken(), data, finished); return; }
                    put(data, "sleep", "ok"); finished.accept(data);
                }
                public void onError(HealthConnectException e) { sleepFailure(data, finished); }
            });
        } catch (RuntimeException e) { sleepFailure(data, finished); }
    }

    // Missing, unknown or partial stage coverage does not establish total time asleep.
    static long asleepMinutes(long start, long end, List<long[]> stages) {
        long cursor = start, asleep = 0;
        stages.sort(Comparator.comparingLong(stage -> stage[0]));
        for (long[] stage : stages) {
            if (stage[0] != cursor || stage[1] <= cursor || stage[1] > end) return -1;
            switch ((int) stage[2]) {
                case SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING:
                case SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_LIGHT:
                case SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_DEEP:
                case SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_REM:
                    asleep += stage[1] - cursor;
                    break;
                case SleepSessionRecord.StageType.STAGE_TYPE_AWAKE:
                case SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_IN_BED:
                case SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_OUT_OF_BED:
                    break;
                default:
                    return -1;
            }
            cursor = stage[1];
        }
        return cursor == end && end > start ? Math.round(asleep / 60000.0) : -1;
    }

    private static void sleepFailure(JSONObject data, Consumer<JSONObject> finished) {
        put(data, "sleeps", new JSONArray()); put(data, "sleep", "unavailable"); finished.accept(data);
    }

    private void readUsage(Instant start, Instant end, JSONObject data) {
        UsageStatsManager manager = context.getSystemService(UsageStatsManager.class);
        UsageEvents events = manager == null ? null : manager.queryEvents(start.toEpochMilli(), end.toEpochMilli());
        if (events == null) { put(data, "usage", "unavailable"); return; }
        Map<String, String> labels = new HashMap<>();
        JSONArray sessions = new JSONArray();
        JSONArray screens = new JSONArray();
        AppIntervals intervals = new AppIntervals((pkg, from, to) -> {
            String name = label(pkg, labels);
            sessions.put(new JSONArray().put(from).put(to).put(pkg).put(name));
        });
        UsageEvents.Event event = new UsageEvents.Event();
        long screenStart = -1;
        while (events.getNextEvent(event)) {
            int kind = event.getEventType();
            long time = event.getTimeStamp();
            intervals.event(kind, event.getPackageName(), event.getClassName(), time);
            if (kind == UsageEvents.Event.SCREEN_INTERACTIVE && screenStart < 0) screenStart = time;
            if (kind == UsageEvents.Event.SCREEN_NON_INTERACTIVE) {
                if (screenStart >= 0 && time > screenStart) screens.put(new JSONArray().put(screenStart).put(time));
                screenStart = -1;
            }
            if (kind == UsageEvents.Event.DEVICE_SHUTDOWN || kind == UsageEvents.Event.DEVICE_STARTUP) screenStart = -1;
        }
        put(data, "screens", screens);
        put(data, "usage", "ok"); put(data, "sessions", sessions);
    }
    private String label(String pkg, Map<String,String> labels) {
        String name = labels.get(pkg);
        if (name == null) {
            PackageManager pm = context.getPackageManager();
            try { name = pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString(); }
            catch (PackageManager.NameNotFoundException e) { name = pkg; }
            labels.put(pkg, name);
        }
        return name;
    }
    private static void put(JSONObject obj, String key, Object value) {
        try { obj.put(key, value); } catch (JSONException e) { throw new IllegalStateException(e); }
    }
}
