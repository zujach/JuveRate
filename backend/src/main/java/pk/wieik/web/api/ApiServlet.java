package pk.wieik.web.api;

import com.google.gson.*;
import jakarta.servlet.http.*;

import java.io.*;
import java.util.Map;

public abstract class ApiServlet extends HttpServlet {
    protected final Gson gson = new Gson();

    protected void json(HttpServletResponse r, int status, Object body) throws IOException {
        r.setStatus(status);
        r.setCharacterEncoding("UTF-8");
        r.setContentType("application/json;charset=UTF-8");
        if (body != null) gson.toJson(body, r.getWriter());
    }

    protected void error(HttpServletResponse r, int status, String message) throws IOException {
        json(r, status, Map.of("error", message));
    }

    protected JsonObject body(HttpServletRequest req) throws IOException {
        JsonElement e = JsonParser.parseReader(req.getReader());
        if (e == null || !e.isJsonObject()) throw new IllegalArgumentException("Oczekiwano obiektu JSON");
        return e.getAsJsonObject();
    }

    protected String str(JsonObject o, String key, boolean required) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) {
            if (required) throw new IllegalArgumentException("Brak pola: " + key);
            return "";
        }
        if (!e.isJsonPrimitive() || !e.getAsJsonPrimitive().isString())
            throw new IllegalArgumentException("Pole musi być tekstem: " + key);
        return e.getAsString().trim();
    }

    protected String rawString(JsonObject o, String key, boolean required) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) {
            if (required) throw new IllegalArgumentException("Brak pola: " + key);
            return "";
        }
        if (!e.isJsonPrimitive() || !e.getAsJsonPrimitive().isString())
            throw new IllegalArgumentException("Pole musi być tekstem: " + key);
        return e.getAsString();
    }

    protected int integer(JsonObject o, String key) {
        JsonElement e = o.get(key);
        if (e == null || !e.isJsonPrimitive() || !e.getAsJsonPrimitive().isNumber())
            throw new IllegalArgumentException("Nieprawidłowe pole: " + key);
        try {
            return e.getAsInt();
        } catch (RuntimeException ex) {
            throw new IllegalArgumentException("Nieprawidłowe pole: " + key);
        }
    }

    protected int pathId(HttpServletRequest req) {
        String p = req.getPathInfo();
        if (p == null || !p.matches("/[1-9][0-9]{0,8}")) throw new IllegalArgumentException("Nieprawidłowe ID");
        try {
            return Integer.parseInt(p.substring(1));
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Nieprawidłowe ID");
        }
    }

    protected Integer userId(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        Object id = s == null ? null : s.getAttribute("userId");
        return id instanceof Integer ? (Integer) id : null;
    }

    protected boolean admin(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        return s != null && "administrator".equals(s.getAttribute("rola"));
    }

    protected boolean requireLogin(HttpServletRequest req, HttpServletResponse res) throws IOException {
        Integer id = userId(req);
        if (id == null) {
            error(res, 401, "Wymagane logowanie");
            return false;
        }
        try (java.sql.Connection c = pk.wieik.db.Database.getConnection();
             java.sql.PreparedStatement p = c.prepareStatement("SELECT zablokowany FROM uzytkownicy WHERE id=?")) {
            p.setInt(1, id);
            try (java.sql.ResultSet rs = p.executeQuery()) {
                if (!rs.next() || rs.getInt(1) == 1) {
                    jakarta.servlet.http.HttpSession session = req.getSession(false);
                    if (session != null) session.invalidate();
                    error(res, 401, "Konto jest nieaktywne lub zostało zablokowane");
                    return false;
                }
            }
            return true;
        } catch (java.sql.SQLException e) {
            serverError(res, e, "Check API session", "Błąd bazy danych");
            return false;
        }
    }

    protected boolean requireAdmin(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (!requireLogin(req, res)) return false;
        if (!admin(req)) {
            error(res, 403, "Brak uprawnień administratora");
            return false;
        }
        return true;
    }

    protected void serverError(HttpServletResponse res, Exception e, String log, String message) throws IOException {
        getServletContext().log(log, e);
        error(res, 500, message);
    }
}
