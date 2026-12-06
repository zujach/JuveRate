package pk.wieik.web.api;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import pk.wieik.repository.ReviewRepository;

import java.io.*;
import java.nio.file.*;
import java.sql.*;
import java.util.*;

@WebServlet("/api/reviews/*")
public class ReviewsApiServlet extends ApiServlet {
    private final ReviewRepository repo = new ReviewRepository();

    @Override
    protected void doGet(HttpServletRequest q, HttpServletResponse r) throws IOException {
        try {
            boolean includeHidden = admin(q) && "true".equals(q.getParameter("includeHidden"));
            String path = q.getPathInfo();

            if (path == null || "/".equals(path)) {
                String value = q.getParameter("concertId");
                Integer concertId = value == null ? null : positive(value);

                boolean includeOwn = "true".equals(q.getParameter("includeOwn"));
                if (includeOwn && !requireLogin(q, r)) return;
                if (includeOwn) r.setHeader("Cache-Control", "private, no-store");

                Integer viewerId = includeOwn ? userId(q) : null;
                json(r, 200, repo.findAll(concertId, includeHidden, viewerId));
                return;
            }

            var review = repo.findById(pathId(q), includeHidden);
            if (review.isEmpty()) error(r, 404, "Nie znaleziono recenzji");
            else json(r, 200, review.get());
        } catch (IllegalArgumentException e) {
            error(r, 400, e.getMessage());
        } catch (SQLException e) {
            serverError(r, e, "GET reviews", "Błąd bazy danych");
        }
    }

    protected void doPost(HttpServletRequest q, HttpServletResponse r) throws IOException {
        String path = q.getPathInfo();
        if (path != null && path.matches("/[1-9][0-9]{0,8}/visibility")) {
            if (!requireAdmin(q, r)) return;
            try {
                int id = Integer.parseInt(path.split("/")[1]);
                JsonObject b = body(q);
                if (!b.has("widoczna") || !b.get("widoczna").isJsonPrimitive() || !b.getAsJsonPrimitive("widoczna").isBoolean())
                    throw new IllegalArgumentException();
                if (!repo.setVisible(id, b.get("widoczna").getAsBoolean())) {
                    error(r, 404, "Nie znaleziono recenzji");
                    return;
                }
                json(r, 200, Map.of("message", "Zmieniono widoczność recenzji"));
            } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
                error(r, 400, "Nieprawidłowe dane moderacji");
            } catch (SQLException e) {
                serverError(r, e, "Moderate review", "Błąd bazy danych");
            }
            return;
        }
        if (!requireLogin(q, r)) return;
        try {
            JsonObject b = body(q);
            int cid = integer(b, "koncertId"), p = integer(b, "ocenaWystepu"), s = integer(b, "ocenaNaglosnienia"), a = integer(b, "ocenaAtmosfery");
            String t = str(b, "tresc", true);
            validate(cid, t, p, s, a);
            int id = repo.create(cid, userId(q), t, p, s, a);
            json(r, 201, Map.of("id", id, "message", "Dodano recenzję"));
        } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
            error(r, 400, "Nieprawidłowe dane recenzji");
        } catch (SQLException e) {
            String m = String.valueOf(e.getMessage()).toLowerCase(Locale.ROOT);
            if (m.contains("unique")) error(r, 409, "Możesz dodać tylko jedną recenzję do danego koncertu");
            else if (m.contains("constraint") || m.contains("foreign key"))
                error(r, 400, "Nieprawidłowy koncert lub dane recenzji");
            else serverError(r, e, "POST review", "Błąd bazy danych");
        }
    }

    protected void doPut(HttpServletRequest q, HttpServletResponse r) throws IOException {
        if (!requireLogin(q, r)) return;
        try {
            int id = pathId(q);
            JsonObject b = body(q);
            String t = str(b, "tresc", true);
            int p = integer(b, "ocenaWystepu"), s = integer(b, "ocenaNaglosnienia"), a = integer(b, "ocenaAtmosfery");
            validate(1, t, p, s, a);
            if (!repo.update(id, userId(q), admin(q), t, p, s, a)) {
                error(r, 404, "Nie znaleziono recenzji lub brak prawa do edycji");
                return;
            }
            json(r, 200, Map.of("message", "Zaktualizowano recenzję"));
        } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
            error(r, 400, "Nieprawidłowe dane recenzji");
        } catch (SQLException e) {
            serverError(r, e, "PUT review", "Błąd bazy danych");
        }
    }

    protected void doDelete(HttpServletRequest q, HttpServletResponse r) throws IOException {
        if (!requireLogin(q, r)) return;
        try {
            int id = pathId(q);
            List<String> photoKeys = new ArrayList<>();
            try (Connection c = pk.wieik.db.Database.getConnection(); PreparedStatement p = c.prepareStatement("SELECT z.klucz_pliku FROM zdjecia z JOIN recenzje r ON r.id=z.recenzja_id WHERE r.id=? AND (r.uzytkownik_id=? OR ?=1)")) {
                p.setInt(1, id); p.setInt(2, userId(q)); p.setInt(3, admin(q) ? 1 : 0);
                try (ResultSet rs = p.executeQuery()) { while (rs.next()) photoKeys.add(rs.getString(1)); }
            }
            if (!repo.delete(id, userId(q), admin(q))) {
                error(r, 404, "Nie znaleziono recenzji lub brak prawa do usunięcia");
                return;
            }
            Path dir = Path.of(System.getProperty("catalina.base", System.getProperty("user.home")), "data", "juverate", "uploads").toAbsolutePath().normalize();
            for (String key : photoKeys) {
                Path file = dir.resolve(key).normalize();
                if (file.getParent().equals(dir)) Files.deleteIfExists(file);
            }
            json(r, 200, Map.of("message", "Usunięto recenzję i powiązane zdjęcia"));
        } catch (IllegalArgumentException e) {
            error(r, 400, e.getMessage());
        } catch (SQLException e) {
            serverError(r, e, "DELETE review", "Błąd bazy danych");
        }
    }

    private int positive(String s) {
        try {
            int n = Integer.parseInt(s);
            if (n < 1) throw new NumberFormatException();
            return n;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Nieprawidłowy concertId");
        }
    }

    private void validate(int c, String t, int p, int s, int a) {
        if (c < 1 || t.isBlank() || t.length() > 5000 || p < 1 || p > 5 || s < 1 || s > 5 || a < 1 || a > 5)
            throw new IllegalArgumentException();
    }
}
