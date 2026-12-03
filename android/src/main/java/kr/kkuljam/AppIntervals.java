package kr.kkuljam;

import android.app.usage.UsageEvents.Event;
import java.util.HashMap;
import java.util.Map;

/** Reconstructs observed, unlocked foreground intervals. Boundaries are epoch milliseconds. */
final class AppIntervals {
    interface Sink { void accept(String pkg, long start, long end); }
    private static final class Active {
        final String pkg;
        long start;
        Active(String pkg, long start) { this.pkg = pkg; this.start = start; }
    }
    private final Map<String, Active> open = new HashMap<>();
    private final Sink sink;
    private boolean screenOff, locked;
    AppIntervals(Sink sink) { this.sink = sink; }

    void event(int kind, String pkg, String activity, long time) {
        String key = pkg + "/" + activity;
        switch (kind) {
            case Event.DEVICE_SHUTDOWN:
            case Event.DEVICE_STARTUP:
                open.clear(); screenOff = false; locked = false; break;
            case Event.KEYGUARD_SHOWN:
            case Event.SCREEN_NON_INTERACTIVE:
            case Event.KEYGUARD_HIDDEN:
            case Event.SCREEN_INTERACTIVE:
                boolean wasVisible = !screenOff && !locked;
                if (kind == Event.KEYGUARD_SHOWN || kind == Event.KEYGUARD_HIDDEN)
                    locked = kind == Event.KEYGUARD_SHOWN;
                else screenOff = kind == Event.SCREEN_NON_INTERACTIVE;
                boolean visible = !screenOff && !locked;
                if (wasVisible != visible) for (Active active : open.values()) {
                    if (!visible) finish(active, time);
                    active.start = visible ? time : -1;
                }
                break;
            case Event.ACTIVITY_RESUMED:
                if (pkg != null) open.putIfAbsent(key, new Active(pkg, locked || screenOff ? -1 : time));
                break;
            case Event.ACTIVITY_PAUSED:
            case Event.ACTIVITY_STOPPED:
                Active active = open.remove(key);
                if (active != null) finish(active, time);
                break;
            default: break;
        }
    }
    private void finish(Active active, long end) {
        if (active.start >= 0 && end > active.start) sink.accept(active.pkg, active.start, end);
    }
}
