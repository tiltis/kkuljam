package kr.kkuljam;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

/** One bounded inference at a time. Conversations and prompts never touch disk. */
final class PhoneDialogue {
    private static final long MODEL_BYTES = 1_426_272_672L;
    private static final String MODEL_HASH = "31beb9a880b2d535579c1cbfa76e8f972e464ee9a6ae0e1094a42e0ace8755c3";
    private static final String MODEL_URL = "https://huggingface.co/DevQuasar/K-intelligence.Midm-2.0-Mini-Instruct-GGUF/resolve/3598e8185fa03b8e07f3a45caa48621908fd0081/K-intelligence.Midm-2.0-Mini-Instruct.Q4_K_M.gguf?download=true";
    private static final String MODEL_NAME = "midm-mini-q4.gguf";
    private static final String MODEL_LABEL = "믿음 2.0 Mini";
    private static final long OLD_BYTES = 1_107_409_472L;
    private static final String OLD_HASH = "b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897";


    interface Delivery { void send(String id, String answer); }
    private final File folder, model, legacy, runner;
    private final Delivery delivery;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService inference = Executors.newSingleThreadExecutor();
    private final ExecutorService installer = Executors.newSingleThreadExecutor();
    private volatile boolean foreground, closed;
    private static final AtomicBoolean installing = new AtomicBoolean();
    private static volatile int progress;
    private static volatile String installError = "";
    private Process child;
    private String current;
    private volatile long epoch;

    PhoneDialogue(Context context, Delivery delivery) {
        File storage = context.getExternalFilesDir(null);
        folder = new File(storage == null ? context.getFilesDir() : storage, "phone-languagepack");
        model = new File(folder, MODEL_NAME);
        legacy = new File(folder, "qwen-1.7b-q4.gguf");
        runner = new File(context.getApplicationInfo().nativeLibraryDir, "libkkul-inference.so");
        this.delivery = delivery;
    }

    synchronized void setForeground(boolean active) {
        foreground = active;
        if (!active) cancelActive();
    }
    synchronized void close() {
        closed = true;
        setForeground(false);
        inference.shutdownNow();
        installer.shutdownNow();
    }
    private File installedModel() {
        if (model.isFile() && model.length() == MODEL_BYTES) return model;
        if (legacy.isFile() && legacy.length() == OLD_BYTES) return legacy;
        return null;
    }
    private boolean ready() { return !closed && foreground && runner.canExecute(); }
    @JavascriptInterface public String modelName() {
        File file = installedModel();
        return file == null ? "" : model.equals(file) ? MODEL_LABEL : "Qwen3 1.7B";
    }
    @JavascriptInterface public String packageStatus() {
        if (!ready()) return "unavailable";
        if (model.equals(installedModel())) return "ready";
        if (installing.get()) return "downloading";
        return legacy.equals(installedModel()) ? "upgrade" : "downloadable";
    }
    @JavascriptInterface public String status() {
        if (!ready()) return "unavailable";
        return installedModel() == null ? packageStatus() : "available";
    }
    @JavascriptInterface public String progress() {
        return installing.get() ? Integer.toString(progress) : installError;
    }
    @JavascriptInterface public synchronized void prepare() {
        String state = packageStatus();
        if (!("downloadable".equals(state) || "upgrade".equals(state)) || !installing.compareAndSet(false, true)) return;
        progress = 0; installError = "";
        installer.execute(() -> {
            try { downloadModel(); }
            catch (Exception e) { installError = "모델 준비가 멈췄어요. 저장 공간과 네트워크를 확인하고 다시 눌러 주세요."; }
            finally { installing.set(false); }
        });
    }
    private HttpURLConnection connectAt(long offset) throws IOException {
        URL url = new URL(MODEL_URL);
        for (int i = 0; i < 6; i++) {
            String host = url.getHost();
            if (!url.getProtocol().equals("https") || !(host.equals("huggingface.co") ||
                host.endsWith(".huggingface.co") || host.endsWith(".hf.co"))) throw new IOException("Model host");
            HttpURLConnection c = (HttpURLConnection) url.openConnection();
            c.setConnectTimeout(20000); c.setReadTimeout(30000); c.setUseCaches(false);
            c.setInstanceFollowRedirects(false); c.setRequestProperty("Accept-Encoding", "identity");
            if (offset > 0) c.setRequestProperty("Range", "bytes=" + offset + "-");
            int code = c.getResponseCode();
            if (code == 200 || code == 206) return c;
            String next = c.getHeaderField("Location"); c.disconnect();
            if (code < 300 || code >= 400 || next == null) throw new IOException("Model download");
            url = new URL(url, next);
        }
        throw new IOException("Model redirects");
    }
    private void downloadModel() throws Exception {
        if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("Model folder");
        File partial = new File(folder, MODEL_NAME + ".partial");
        long offset = partial.length();
        if (offset > MODEL_BYTES) { Files.delete(partial.toPath()); offset = 0; }
        if (folder.getUsableSpace() < MODEL_BYTES - offset + 256L * 1024 * 1024) throw new IOException("Storage");
        if (offset < MODEL_BYTES) {
            HttpURLConnection c = connectAt(offset);
            try {
                boolean resumed = c.getResponseCode() == 206;
                if (resumed && !("bytes " + offset + "-" + (MODEL_BYTES - 1) + "/" + MODEL_BYTES)
                        .equals(c.getHeaderField("Content-Range"))) throw new IOException("Model range");
                if (!resumed) offset = 0;
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(partial, resumed)) {
                    byte[] chunk = new byte[65536]; int read;
                    while ((read = in.read(chunk)) != -1) {
                        if (closed || offset + read > MODEL_BYTES) throw new IOException("Download interrupted");
                        out.write(chunk, 0, read); offset += read;
                        progress = (int)(offset * 100 / MODEL_BYTES);
                    }
                }
            } finally { c.disconnect(); }
        }
        if (partial.length() != MODEL_BYTES) throw new IOException("Incomplete model");
        if (!matches(partial, MODEL_HASH)) {
            Files.delete(partial.toPath()); throw new IOException("Model checksum");
        }
        Files.move(partial.toPath(), model.toPath(), StandardCopyOption.ATOMIC_MOVE);
        // Only the previous verified language pack can be retired. Other app files are never enumerated.
        if (legacy.length() == OLD_BYTES && matches(legacy, OLD_HASH)) Files.deleteIfExists(legacy.toPath());
    }
    private static boolean matches(File file, String expected) throws Exception {
        MessageDigest hash = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(file)) {
            byte[] chunk = new byte[262144]; int read;
            while ((read = in.read(chunk)) != -1) hash.update(chunk, 0, read);
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : hash.digest()) hex.append(String.format(java.util.Locale.ROOT, "%02x", b));
        return expected.contentEquals(hex);
    }

    @JavascriptInterface public synchronized void reply(String id, String raw) {
        if (id == null || !id.matches("turn-[0-9]{1,12}")) return;
        if (!"available".equals(status()) || current != null || raw == null || raw.length() > 12000) {
            ui.post(() -> delivery.send(id, "")); return;
        }
        current = id;
        long ticket = ++epoch;
        inference.execute(() -> infer(id, raw, ticket));
    }
    @JavascriptInterface public synchronized void cancel(String id) { if (id != null && id.equals(current)) cancelActive(); }
    private void cancelActive() {
        epoch++;
        current = null;
        if (child != null) { child.destroyForcibly(); child = null; }
    }
    private static String clean(String s, int max) {
        return s.substring(0, Math.min(max, s.length())).replace("<", "〈").replace(">", "〉").replace('\u0000',' ');
    }
    private static void turn(StringBuilder text, String role, String message, boolean oldPack) {
        if (oldPack) text.append("<|im_start|>").append(role).append('\n').append(message).append("<|im_end|>\n");
        else text.append("<|start_header_id|>").append(role).append("<|end_header_id|>\n\n").append(message).append("<|eot_id|>");
    }
    private static String prompt(JSONObject scene, boolean oldPack) throws JSONException {
        String name = clean(scene.getString("resident"), 16);
        StringBuilder text = new StringBuilder();
        JSONObject state = scene.optJSONObject("world");
        String now = state == null ? "" : " 네가 있는 곳은 " + clean(state.optString("place"), 35)
                + ". " + clean(state.optString("activity"), 60) + ".";
        String room = clean(scene.optString("channel"), 16);
        String relation = clean(scene.optString("relationship"), 22);
        String guide = "너는 " + name + ". " + clean(scene.optString("voice"), 60)
                + " 친구와 " + room + "에서 얘기 중이야. " + relation + "." + now
                + " 친구의 마지막 말에 한국어 반말로 짧게 답해. 친구의 일을 네 일로 바꾸거나 행동과 선물을 지어내지 마.";
        if (state != null) {
            String using = clean(state.optString("using"), 32), partner = clean(state.optString("partner"), 16);
            if (!using.isEmpty()) guide += " 지금 쓰는 물건: " + using + ".";
            if (!partner.isEmpty()) guide += " 곁에 있는 주민: " + partner + ".";
            JSONArray events = state.optJSONArray("recentActivity");
            if (events != null) for (int i = Math.max(0, events.length() - 2); i < events.length(); i++) {
                JSONObject event = events.optJSONObject(i);
                if (event != null && !event.optString("activity").isEmpty())
                    guide += " 최근 네 일: " + clean(event.optString("place"), 16) + " "
                            + clean(event.optString("activity"), 36) + ".";
            }
        }
        String style = clean(scene.optString("style"), 130);
        if (!style.isEmpty()) guide += " 반응하는 방식: " + style;
        int budget = scene.optInt("budget", 0);
        if (budget >= 10 && budget <= 80) guide += " 답은 공백 포함 " + budget + "자 안쪽으로.";
        if (scene.optBoolean("listen") || scene.optBoolean("noAdvice"))
            guide += " 지금은 친구가 하는 말만 들어 줘. 농담이나 해결책은 거둬.";
        turn(text, "system", guide + (oldPack ? " /no_think" : ""), oldPack);
        JSONArray history = scene.optJSONArray("history");
        int first = history == null ? 0 : history.length();
        int chars = 0;
        while (history != null && first > 0 && history.length() - first < 12) {
            JSONObject entry = history.optJSONObject(first - 1);
            chars += entry == null ? 0 : Math.min(140, entry.optString("text").length());
            if (chars > 620) break;
            first--;
        }
        if (history != null) for (int i = first; i < history.length(); i++) {
            JSONObject msg = history.getJSONObject(i);
            String speaker = clean(msg.optString("speaker"), 16), words = clean(msg.optString("text"), 140);
            if (!words.isEmpty()) turn(text, speaker.equals(name) ? "assistant" : "user",
                    speaker.equals(name) || speaker.equals("나") ? words : speaker + ": " + words, oldPack);
        }
        String words = clean(scene.getString("player"), 300);
        JSONObject fix = scene.optJSONObject("fix");
        if (fix != null && !fix.optString("right").isEmpty())
            words += "\n(이번에 바로잡은 말: " + clean(fix.optString("right"), 32) + ")";
        String reminder = clean(scene.optString("reminder"), 100);
        if (!reminder.isEmpty()) words += "\n(이 방에서 내가 앞서 한 말: " + reminder + ")";
        turn(text, "user", words, oldPack);
        return text.append(oldPack ? "<|im_start|>assistant\n<think>\n\n</think>\n\n\n" : "<|start_header_id|>assistant<|end_header_id|>\n\n\n").toString();
    }
    private void infer(String id, String raw, long ticket) {
        Process process = null;
        Runnable kill = () -> { synchronized (this) { if (epoch == ticket) cancel(id); } };
        String answer = "";
        try {
            File file = installedModel();
            if (file == null) return;
            byte[] input = prompt(new JSONObject(raw), legacy.equals(file)).getBytes(StandardCharsets.UTF_8);
            File libs = runner.getParentFile();
            ProcessBuilder builder = new ProcessBuilder(runner.getAbsolutePath(), "-m", file.getAbsolutePath(),
                    "-t", "4", "-c", "1536", "-b", "192", "-ub", "128", "-n", "60",
                    "--temp", "0.68", "--top-p", "0.9", "--no-warmup", "--no-conversation",
                    "--no-display-prompt", "--simple-io", "-f", "/proc/self/fd/0");
            builder.directory(libs);
            builder.environment().put("LD_LIBRARY_PATH", libs.getAbsolutePath());
            builder.redirectError(new File("/dev/null"));
            synchronized (this) {
                if (!foreground || epoch != ticket || !id.equals(current)) return;
                child = process = builder.start();
            }
            ui.postDelayed(kill, 44000);
            try (OutputStream pipe = process.getOutputStream()) { pipe.write(input); }
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            try (InputStream pipe = process.getInputStream()) {
                byte[] chunk = new byte[512]; int n;
                while ((n = pipe.read(chunk)) != -1) {
                    if (output.size() + n > 4096) break;
                    output.write(chunk, 0, n);
                }
            }
            if (process.waitFor(1, TimeUnit.SECONDS) && process.exitValue() == 0) {
                String text = output.toString("UTF-8");
                int thought = text.lastIndexOf("</think>");
                if (thought >= 0) text = text.substring(thought + 8);
                if (!text.contains("<think>")) {
                    text = text.replace("[end of text]", "").trim();
                    if (text.length() <= 240) answer = text;
                }
            }
        } catch (IOException | JSONException | InterruptedException ignored) {
            // The village can answer locally when a generation is interrupted.
        } finally {
            ui.removeCallbacks(kill);
            if (process != null) process.destroyForcibly();
            synchronized (this) {
                if (epoch == ticket && id.equals(current)) {
                    current = null; child = null;
                    String result = answer;
                    ui.post(() -> { if (epoch == ticket && foreground && !closed) delivery.send(id, result); });
                }
            }
        }
    }
}
