package pk.wieik.web.api;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import pk.wieik.repository.ConcertRepository;

import java.io.*;
import java.sql.*;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.regex.Pattern;

@WebServlet("/api/concerts/*")
public class ConcertsApiServlet extends ApiServlet {
    private final ConcertRepository repo = new ConcertRepository();

    protected void doGet(HttpServletRequest q, HttpServletResponse r) throws IOException {
        try {
            String p = q.getPathInfo();
            if (p == null || p.equals("/")) {
                Integer f = parseOptional(q.getParameter("festivalId"));
                json(r, 200, repo.findAll(q.getParameter("q"), q.getParameter("city"), f));
                return;
            }
            int id = pathId(q);
            var x = repo.findById(id);
            if (x.isEmpty()) error(r, 404, "Nie znaleziono koncertu");
            else json(r, 200, x.get());
        } catch (IllegalArgumentException e) {
            error(r, 400, e.getMessage());
        } catch (SQLException e) {
            serverError(r, e, "GET concerts", "Błąd bazy danych");
        }
    }

    protected void doPost(HttpServletRequest q, HttpServletResponse r) throws IOException {
        if (!requireAdmin(q, r)) return;
        try {
            JsonObject b = body(q);
            int a = integer(b, "artystaId"), s = integer(b, "scenaId");
            String d = str(b, "dataKoncertu", true), h = str(b, "godzina", true), o = str(b, "opis", false);
            validate(a, s, d, h, o);
            int id = repo.create(a, s, d, h, o);
            json(r, 201, Map.of("id", id, "message", "Dodano koncert"));
        } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
            error(r, 400, "Nieprawidłowe dane JSON koncertu");
        } catch (SQLException e) {
            dbError(r, e);
        }
    }

    protected void doPut(HttpServletRequest q, HttpServletResponse r) throws IOException {
        if (!requireAdmin(q, r)) return;
        try {
            int id = pathId(q);
            JsonObject b = body(q);
            int a = integer(b, "artystaId"), s = integer(b, "scenaId");
            String d = str(b, "dataKoncertu", true), h = str(b, "godzina", true), o = str(b, "opis", false);
            validate(a, s, d, h, o);
            if (!repo.update(id, a, s, d, h, o)) {
                error(r, 404, "Nie znaleziono koncertu");
                return;
            }
            json(r, 200, Map.of("message", "Zaktualizowano koncert"));
        } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
            error(r, 400, "Nieprawidłowe dane JSON koncertu");
        } catch (SQLException e) {
            dbError(r, e);
        }
    }

    protected void doDelete(HttpServletRequest q, HttpServletResponse r) throws IOException {
        if (!requireAdmin(q, r)) return;
        try {
            int id = pathId(q);
            if (!repo.delete(id)) {
                error(r, 404, "Nie znaleziono koncertu");
                return;
            }
            json(r, 200, Map.of("message", "Usunięto koncert"));
        } catch (IllegalArgumentException e) {
            error(r, 400, e.getMessage());
        } catch (SQLException e) {
            dbError(r, e);
        }
    }

    private Integer parseOptional(String v) {
        if (v == null || v.isBlank()) return null;
        try {
            int n = Integer.parseInt(v);
            if (n < 1) throw new NumberFormatException();
            return n;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Nieprawidłowy festivalId");
        }
    }

    private void validate(int a, int s, String d, String h, String o) {
        try {
            if (a < 1 || s < 1 || !LocalDate.parse(d).toString().equals(d) || !Pattern.matches("([01][0-9]|2[0-3]):[0-5][0-9]", h) || o.length() > 2000)
                throw new IllegalArgumentException();
        } catch (DateTimeParseException | NullPointerException e) {
            throw new IllegalArgumentException();
        }
    }

    private void dbError(HttpServletResponse r, SQLException e) throws IOException {
        String m = String.valueOf(e.getMessage()).toLowerCase(Locale.ROOT);
        if (m.contains("constraint") || m.contains("foreign key") || m.contains("unique"))
            error(r, 409, "Konflikt danych: sprawdź identyfikatory i unikalność koncertu");
        else serverError(r, e, "Concert write", "Błąd bazy danych");
    }
}
