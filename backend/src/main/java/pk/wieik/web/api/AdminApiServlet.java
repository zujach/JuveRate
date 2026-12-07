package pk.wieik.web.api;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import pk.wieik.db.Database;
import pk.wieik.repository.UserRepository;

import java.io.IOException;
import java.sql.*;
import java.util.*;

@WebServlet("/api/admin/*")
public class AdminApiServlet extends ApiServlet {
    private final UserRepository users = new UserRepository();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (!requireAdmin(req, res)) return;
        String path = req.getPathInfo() == null ? "/" : req.getPathInfo();
        String sql;
        if ("/users".equals(path))
            sql = "SELECT id,email,rola,zablokowany,utworzono FROM uzytkownicy ORDER BY utworzono DESC";
        else if ("/stats".equals(path)) sql = "SELECT * FROM statystyki_serwisu";
        else if ("/ranking".equals(path))
            sql = "SELECT * FROM ranking_artystow WHERE liczba_recenzji>0 ORDER BY srednia_ocena DESC,liczba_recenzji DESC,nazwa";
        else {
            error(res, 404, "Nieznany zasób panelu administratora");
            return;
        }
        try (Connection c = Database.getConnection(); Statement s = c.createStatement(); ResultSet rs = s.executeQuery(sql)) {
            List<Map<String, Object>> rows = new ArrayList<>();
            ResultSetMetaData md = rs.getMetaData();
            int n = md.getColumnCount();
            while (rs.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                for (int i = 1; i <= n; i++) row.put(md.getColumnLabel(i), rs.getObject(i));
                rows.add(row);
            }
            json(res, 200, "/stats".equals(path) && !rows.isEmpty() ? rows.get(0) : rows);
        } catch (SQLException e) {
            serverError(res, e, "Admin GET " + path, "Błąd bazy danych");
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (!requireAdmin(req, res)) return;
        String path = req.getPathInfo() == null ? "/" : req.getPathInfo();
        try {
            JsonObject b = body(req);
            if ("/users".equals(path)) {
                String email = str(b, "email", true), password = rawString(b, "haslo", true);
                users.createUser(email, password, "uzytkownik");
                json(res, 201, Map.of("message", "Utworzono konto użytkownika"));
                return;
            }
            if ("/festivals".equals(path)) {
                String name = str(b, "nazwa", true), city = str(b, "miasto", true);
                int year = integer(b, "rok");
                if (name.isBlank() || name.length() > 150 || city.isBlank() || city.length() > 100 || year < 1900 || year > 9999)
                    throw new IllegalArgumentException();
                try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("INSERT INTO festiwale(nazwa,rok,miasto) VALUES(?,?,?)", Statement.RETURN_GENERATED_KEYS)) {
                    p.setString(1, name);
                    p.setInt(2, year);
                    p.setString(3, city);
                    p.executeUpdate();
                    json(res, 201, Map.of("id", lastId(c), "message", "Dodano festiwal"));
                }
                return;
            }
            if ("/scenes".equals(path)) {
                int festival = integer(b, "festiwalId");
                String name = str(b, "nazwa", true), place = str(b, "miejsce", true);
                if (name.isBlank() || place.isBlank() || name.length() > 150 || place.length() > 300)
                    throw new IllegalArgumentException();
                try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("INSERT INTO sceny(festiwal_id,nazwa,miejsce) VALUES(?,?,?)")) {
                    p.setInt(1, festival);
                    p.setString(2, name);
                    p.setString(3, place);
                    p.executeUpdate();
                    json(res, 201, Map.of("id", lastId(c), "message", "Dodano scenę"));
                }
                return;
            }
            if ("/artists".equals(path)) {
                String name = str(b, "nazwa", true);
                if (name.isBlank() || name.length() > 150) throw new IllegalArgumentException();
                try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("INSERT INTO artysci(nazwa) VALUES(?)")) {
                    p.setString(1, name);
                    p.executeUpdate();
                    json(res, 201, Map.of("id", lastId(c), "message", "Dodano artystę"));
                }
                return;
            }
            error(res, 404, "Nieznany zasób panelu administratora");
        } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
            error(res, 400, "Nieprawidłowe dane wejściowe");
        } catch (SQLException e) {
            String m = String.valueOf(e.getMessage()).toLowerCase(Locale.ROOT);
            if (m.contains("unique")) error(res, 409, "Taki rekord już istnieje");
            else if (m.contains("constraint") || m.contains("foreign key"))
                error(res, 400, "Nieprawidłowe powiązanie lub dane");
            else serverError(res, e, "Admin POST " + path, "Błąd bazy danych");
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (!requireAdmin(req, res)) return;
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();
        try {
            if (path.matches("/users/[1-9][0-9]{0,8}/block")) {
                int id = Integer.parseInt(path.split("/")[2]);
                JsonObject b = body(req);
                if (!b.has("zablokowany") || !b.get("zablokowany").isJsonPrimitive() || !b.getAsJsonPrimitive("zablokowany").isBoolean())
                    throw new IllegalArgumentException();
                boolean blocked = b.get("zablokowany").getAsBoolean();
                if (id == userId(req) && blocked) {
                    error(res, 400, "Nie możesz zablokować własnego konta");
                    return;
                }
                try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("UPDATE uzytkownicy SET zablokowany=? WHERE id=? AND rola='uzytkownik'")) {
                    p.setInt(1, blocked ? 1 : 0);
                    p.setInt(2, id);
                    if (p.executeUpdate() == 0) {
                        error(res, 404, "Nie znaleziono użytkownika");
                        return;
                    }
                }
                json(res, 200, Map.of("message", blocked ? "Użytkownik zablokowany" : "Użytkownik odblokowany"));
                return;
            }

            String[] parts = path.split("/");
            if (parts.length != 3 || !parts[2].matches("[1-9][0-9]{0,8}"))
                throw new IllegalArgumentException();
            String resource = parts[1];
            int id = Integer.parseInt(parts[2]);
            JsonObject b = body(req);
            String sql;
            if ("artists".equals(resource)) {
                String name = str(b, "nazwa", true);
                if (name.isBlank() || name.length() > 150) throw new IllegalArgumentException();
                sql = "UPDATE artysci SET nazwa=? WHERE id=?";
                try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement(sql)) {
                    p.setString(1, name);
                    p.setInt(2, id);
                    if (p.executeUpdate() == 0) {
                        error(res, 404, "Nie znaleziono artysty");
                        return;
                    }
                }
            } else if ("festivals".equals(resource)) {
                String name = str(b, "nazwa", true), city = str(b, "miasto", true);
                int year = integer(b, "rok");
                if (name.isBlank() || name.length() > 150 || city.isBlank() || city.length() > 100 || year < 1900 || year > 9999)
                    throw new IllegalArgumentException();
                try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("UPDATE festiwale SET nazwa=?,rok=?,miasto=? WHERE id=?")) {
                    p.setString(1, name);
                    p.setInt(2, year);
                    p.setString(3, city);
                    p.setInt(4, id);
                    if (p.executeUpdate() == 0) {
                        error(res, 404, "Nie znaleziono festiwalu");
                        return;
                    }
                }
            } else if ("scenes".equals(resource)) {
                int festival = integer(b, "festiwalId");
                String name = str(b, "nazwa", true), place = str(b, "miejsce", true);
                if (name.isBlank() || place.isBlank() || name.length() > 150 || place.length() > 300)
                    throw new IllegalArgumentException();
                try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("UPDATE sceny SET festiwal_id=?,nazwa=?,miejsce=? WHERE id=?")) {
                    p.setInt(1, festival);
                    p.setString(2, name);
                    p.setString(3, place);
                    p.setInt(4, id);
                    if (p.executeUpdate() == 0) {
                        error(res, 404, "Nie znaleziono sceny");
                        return;
                    }
                }
            } else {
                error(res, 404, "Nieznany zasób panelu administratora");
                return;
            }
            json(res, 200, Map.of("message", "Zapisano zmiany"));
        } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
            error(res, 400, "Nieprawidłowe dane");
        } catch (SQLException e) {
            String m = String.valueOf(e.getMessage()).toLowerCase(Locale.ROOT);
            if (m.contains("unique")) error(res, 409, "Taki rekord już istnieje");
            else if (m.contains("constraint") || m.contains("foreign key"))
                error(res, 409, "Nie można zmienić rekordu z powodu powiązanych danych");
            else serverError(res, e, "Admin PUT " + path, "Błąd bazy danych");
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (!requireAdmin(req, res)) return;
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();
        if (!path.matches("/(artists|festivals|scenes)/[1-9][0-9]{0,8}")) {
            error(res, 404, "Nieznany zasób panelu administratora");
            return;
        }
        String[] parts = path.split("/");
        String table = switch (parts[1]) {
            case "artists" -> "artysci";
            case "festivals" -> "festiwale";
            case "scenes" -> "sceny";
            default -> throw new IllegalStateException();
        };
        try (Connection c = Database.getConnection();
             PreparedStatement p = c.prepareStatement("DELETE FROM " + table + " WHERE id=?")) {
            p.setInt(1, Integer.parseInt(parts[2]));
            if (p.executeUpdate() == 0) {
                error(res, 404, "Nie znaleziono rekordu");
                return;
            }
            json(res, 200, Map.of("message", "Usunięto rekord"));
        } catch (SQLException e) {
            String m = String.valueOf(e.getMessage()).toLowerCase(Locale.ROOT);
            if (m.contains("constraint") || m.contains("foreign key"))
                error(res, 409, "Nie można usunąć tego elementu, ponieważ jest używany przez koncerty lub inne dane.");
            else serverError(res, e, "Admin DELETE " + path, "Błąd bazy danych");
        }
    }

    private int lastId(Connection c) throws SQLException {
        try (Statement s = c.createStatement(); ResultSet r = s.executeQuery("SELECT last_insert_rowid()")) {
            r.next();
            return r.getInt(1);
        }
    }
}
