package com.banking.demo;

import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * CSRF teaching demo for Security Homework 8 (lecture deck sec_N4, slides 90-93).
 *
 * <p><b>Why this exists.</b> The production OpenBank API authenticates every
 * request with a JWT <i>Bearer</i> token sent in the {@code Authorization}
 * header (see {@code SecurityConfig} / {@code JwtAuthenticationFilter}).
 * Browsers do <i>not</i> attach that header automatically to cross-site
 * requests, so the real transfer endpoint is <b>not vulnerable to classic
 * CSRF</b> - which is exactly why {@code csrf().disable()} is safe there.
 *
 * <p>The homework, however, requires demonstrating a CSRF attack and then an
 * anti-CSRF-token defense. CSRF only applies to <i>cookie/session</i> based
 * authentication, so this controller provides a small, self-contained
 * cookie-authenticated "mini bank" purely for the demonstration. It keeps its
 * own in-memory balances and never touches real accounts or the database.
 *
 * <p><b>It is gated behind the Spring {@code demo} profile</b> and is therefore
 * absent from any normal/production run. Start it with:
 * {@code SPRING_PROFILES_ACTIVE=dev,demo ./mvnw spring-boot:run}
 *
 * <p>Flow:
 * <ol>
 *   <li>GET /api/demo/csrf/           - the OpenBank "mini bank" page.</li>
 *   <li>POST /api/demo/csrf/login     - logs the victim in (sets a session cookie).</li>
 *   <li>GET  /api/demo/csrf/transfer  - VULNERABLE: moves money with no token
 *       (this is what the attacker's clickable shortcut / img triggers).</li>
 *   <li>POST /api/demo/csrf/defense   - toggle the anti-CSRF-token defense on/off.</li>
 *   <li>GET  /api/demo/csrf/confirm   - "are you sure?" form carrying a one-time
 *       random anti-CSRF token (used when the defense is ON).</li>
 *   <li>POST /api/demo/csrf/transfer  - token-checked transfer (defense ON).</li>
 * </ol>
 */
@RestController
@Profile("demo")
@RequestMapping("/api/demo/csrf")
public class DemoCsrfController {

    private static final String SESSION_COOKIE = "DEMO_SESSION";
    private static final String VICTIM = "victim (you)";
    private static final String EVIL = "dr-evil-666";

    // --- in-memory "mini bank" (no DB, never touches real accounts) ---
    private long victimBalance = 10_000;
    private long evilBalance = 0;
    private final List<String> history = new ArrayList<>();
    private volatile boolean defenseOn = false;
    private final Set<String> validSession = ConcurrentHashMap.newKeySet();
    private final Set<String> csrfTokens = ConcurrentHashMap.newKeySet();

    private boolean loggedIn(String cookie) {
        return cookie != null && validSession.contains(cookie);
    }

    // ---------------------------------------------------------------- login
    @PostMapping("/login")
    public ResponseEntity<String> login() {
        String token = UUID.randomUUID().toString();
        validSession.add(token);
        // HttpOnly session cookie, like a classic cookie-authenticated bank.
        ResponseCookie cookie = ResponseCookie.from(SESSION_COOKIE, token)
                .path("/")
                .httpOnly(true)
                .sameSite("Lax") // Lax still rides along on top-level GET navigations -> CSRF possible
                .build();
        return ResponseEntity.status(303)
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .header(HttpHeaders.LOCATION, "/api/demo/csrf/")
                .build();
    }

    // -------------------------------------------------------------- defense
    @PostMapping("/defense")
    public ResponseEntity<String> defense(@RequestParam boolean on) {
        this.defenseOn = on;
        return ResponseEntity.status(303).header(HttpHeaders.LOCATION, "/api/demo/csrf/").build();
    }

    @PostMapping("/reset")
    public ResponseEntity<String> reset() {
        victimBalance = 10_000;
        evilBalance = 0;
        history.clear();
        return ResponseEntity.status(303).header(HttpHeaders.LOCATION, "/api/demo/csrf/").build();
    }

    // ------------------------------------------------------ vulnerable path
    /**
     * VULNERABLE: a plain GET that moves money, authenticated only by the
     * session cookie the browser attaches automatically. An attacker page can
     * fire this with an &lt;img&gt; tag or a drag-to-bookmark shortcut.
     * When the defense is ON, this GET is refused (transfers must be POSTed
     * with a valid one-time anti-CSRF token).
     */
    @GetMapping("/transfer")
    public ResponseEntity<String> transferGet(@RequestParam String to,
                                              @RequestParam long amount,
                                              @CookieValue(value = SESSION_COOKIE, required = false) String session) {
        if (!loggedIn(session)) {
            return html("<h2>Not logged in</h2>", 401);
        }
        if (defenseOn) {
            return html("<h2 style='color:#b00'>Transfer blocked</h2>"
                    + "<p>CSRF defense is ON: a transfer must be confirmed via POST with a "
                    + "one-time anti-CSRF token. This bare GET request was rejected.</p>"
                    + "<a href='/api/demo/csrf/'>Back to OpenBank</a>", 403);
        }
        String err = move(to, amount);
        if (err != null) return html("<h2>" + err + "</h2><a href='/api/demo/csrf/'>Back</a>", 400);
        return ResponseEntity.status(303).header(HttpHeaders.LOCATION, "/api/demo/csrf/").build();
    }

    // -------------------------------------------------------- defended path
    /** The "are you sure?" confirmation form, carrying a one-time CSRF token. */
    @GetMapping(value = "/confirm", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> confirm(@RequestParam String to,
                                         @RequestParam long amount,
                                         @CookieValue(value = SESSION_COOKIE, required = false) String session) {
        if (!loggedIn(session)) return html("<h2>Not logged in</h2>", 401);
        String token = UUID.randomUUID().toString();
        csrfTokens.add(token);
        return html(
                "<h2>Confirm transfer</h2>"
                + "<p>Send <b>$" + amount + "</b> to <b>" + escape(to) + "</b>?</p>"
                + "<form method='POST' action='/api/demo/csrf/transfer'>"
                + "  <input type='hidden' name='to' value='" + escape(to) + "'>"
                + "  <input type='hidden' name='amount' value='" + amount + "'>"
                + "  <input type='hidden' name='csrf' value='" + token + "'>"
                + "  <button type='submit'>Yes, transfer</button>"
                + "</form><a href='/api/demo/csrf/'>Cancel</a>", 200);
    }

    /** Token-checked transfer used by the confirmation form when the defense is ON. */
    @PostMapping("/transfer")
    public ResponseEntity<String> transferPost(@RequestParam String to,
                                              @RequestParam long amount,
                                              @RequestParam(required = false) String csrf,
                                              @CookieValue(value = SESSION_COOKIE, required = false) String session) {
        if (!loggedIn(session)) return html("<h2>Not logged in</h2>", 401);
        if (defenseOn) {
            if (csrf == null || !csrfTokens.remove(csrf)) {
                return html("<h2 style='color:#b00'>Bad or missing anti-CSRF token</h2>"
                        + "<a href='/api/demo/csrf/'>Back</a>", 403);
            }
        }
        String err = move(to, amount);
        if (err != null) return html("<h2>" + err + "</h2><a href='/api/demo/csrf/'>Back</a>", 400);
        return ResponseEntity.status(303).header(HttpHeaders.LOCATION, "/api/demo/csrf/").build();
    }

    private String move(String to, long amount) {
        if (amount <= 0) return "invalid amount";
        if (!EVIL.equals(to) && !VICTIM.equals(to)) return "unknown recipient: " + escape(to);
        if (victimBalance < amount) return "insufficient funds";
        victimBalance -= amount;
        evilBalance += amount;
        history.add("-$" + amount + "  ->  " + to);
        return null;
    }

    // ----------------------------------------------------------- bank page
    @GetMapping(value = {"", "/"}, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> page(@CookieValue(value = SESSION_COOKIE, required = false) String session) {
        boolean in = loggedIn(session);
        StringBuilder hist = new StringBuilder();
        for (String h : history) hist.append("<tr><td>").append(escape(h)).append("</td></tr>");
        if (history.isEmpty()) hist.append("<tr><td><i>No transfers yet.</i></td></tr>");

        String defenseBadge = defenseOn
                ? "<span style='color:#0a7d2c;font-weight:700'>ON</span>"
                : "<span style='color:#c0392b;font-weight:700'>OFF</span>";

        String body;
        if (!in) {
            body = "<div class='card'><h2>Welcome to OpenBank</h2>"
                    + "<p>(CSRF teaching demo &ndash; cookie-authenticated mini bank)</p>"
                    + "<form method='POST' action='/api/demo/csrf/login'>"
                    + "<button type='submit'>Sign in as the victim</button></form></div>";
        } else {
            String transferWidget = defenseOn
                    ? "<p class='tag'>CSRF defense ON &ndash; transfer needs confirmation + one-time token</p>"
                      + "<form method='GET' action='/api/demo/csrf/confirm'>"
                      + "<input name='to' value='" + EVIL + "'> "
                      + "<input name='amount' value='500'> "
                      + "<button type='submit'>Transfer (confirm)</button></form>"
                    : "<p class='tag'>CSRF defense OFF &ndash; GET transfer works with no token</p>"
                      + "<form method='GET' action='/api/demo/csrf/transfer'>"
                      + "<input name='to' value='" + EVIL + "'> "
                      + "<input name='amount' value='500'> "
                      + "<button type='submit'>Transfer</button></form>";
            body = "<div class='card'><div>Victim balance</div>"
                    + "<div class='bal'>$" + victimBalance + "</div>"
                    + "<div>Dr. Evil balance: $" + evilBalance + "</div>"
                    + "<h3>Transfer history</h3><table>" + hist + "</table>"
                    + "<h3>Send money</h3>" + transferWidget + "</div>";
        }

        String bar = "<div class='bar'><b>Demo control</b> &nbsp;|&nbsp; anti-CSRF-token defense: " + defenseBadge
                + " &nbsp; <form style='display:inline' method='POST' action='/api/demo/csrf/defense'>"
                + "<input type='hidden' name='on' value='" + (!defenseOn) + "'>"
                + "<button type='submit'>toggle</button></form>"
                + " &nbsp; <form style='display:inline' method='POST' action='/api/demo/csrf/reset'>"
                + "<button type='submit'>reset</button></form></div>";

        return html("<header><span class='logo'>OpenBank</span> &mdash; CSRF demo</header>"
                + bar + body
                + "<p style='color:#777'>Attacker page: <code>http://localhost:8666/evil.html</code></p>", 200);
    }

    // --------------------------------------------------------------- helpers
    private static final String CSS =
            "<style>body{font-family:system-ui,Arial,sans-serif;max-width:720px;margin:24px auto;"
            + "background:#f4f6fb;color:#1a2238;padding:0 16px}.logo{font-size:24px;font-weight:800;color:#1850c4}"
            + ".card{background:#fff;border:1px solid #e1e5ef;border-radius:12px;padding:16px;margin:14px 0}"
            + ".bar{background:#fff7d6;border:1px solid #e8d57a;border-radius:10px;padding:10px 14px;margin:12px 0}"
            + ".bal{font-size:28px;font-weight:800;color:#0a7d2c}"
            + "input,button{font-size:15px;padding:7px 9px;border-radius:8px;border:1px solid #c7cde0;margin:2px}"
            + "button{background:#1850c4;color:#fff;border:none;cursor:pointer}"
            + "table{width:100%;border-collapse:collapse}td{padding:5px 8px;border-bottom:1px solid #eef0f6}"
            + ".tag{font-size:12px;padding:2px 8px;border-radius:20px;background:#eef1fa;color:#1850c4}</style>";

    private ResponseEntity<String> html(String inner, int status) {
        return ResponseEntity.status(status)
                .contentType(MediaType.TEXT_HTML)
                .body("<!doctype html><html><head><meta charset='utf-8'>" + CSS + "</head><body>" + inner + "</body></html>");
    }

    private static String escape(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }
}
