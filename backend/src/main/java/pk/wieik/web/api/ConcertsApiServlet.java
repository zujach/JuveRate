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
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;

import pk.wieik.db.Database;

@WebServlet("/api/concerts/*")
@MultipartConfig(
        fileSizeThreshold = 1024 * 1024,
        maxFileSize = 8 * 1024 * 1024,
        maxRequestSize = 9 * 1024 * 1024
)
public class ConcertsApiServlet extends ApiServlet {
    private final ConcertRepository repo = new ConcertRepository();

    protected void doGet(HttpServletRequest q, HttpServletResponse r) throws IOException {
        try {
            String p = q.getPathInfo();
            if (p != null && p.matches("/[1-9][0-9]{0,8}/cover")) {
                int concertId = Integer.parseInt(p.split("/")[1]);
                sendCover(r, concertId);
                return;
            }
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

    private void sendCover(HttpServletResponse response, int concertId)
            throws SQLException, IOException {
        String sql = """
            SELECT okladka_dane, okladka_typ_mime
            FROM koncerty
            WHERE id = ? AND okladka_dane IS NOT NULL
            """;

        byte[] data;
        String mimeType;

        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, concertId);

            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    error(response, 404, "Ten koncert nie ma okładki");
                    return;
                }

                data = result.getBytes("okladka_dane");
                mimeType = result.getString("okladka_typ_mime");
            }
        }

        response.setContentType(mimeType);
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setContentLength(data.length);
        response.getOutputStream().write(data);
    }

    protected void doPost(HttpServletRequest q, HttpServletResponse r) throws IOException {
        if (!requireAdmin(q, r)) return;
        String path = q.getPathInfo();

        if (path != null && path.matches("/[1-9][0-9]{0,8}/cover")) {
            int concertId = Integer.parseInt(path.split("/")[1]);
            saveCover(q, r, concertId);
            return;
        }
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

    private void saveCover(HttpServletRequest request, HttpServletResponse response, int concertId)
            throws IOException {
        int maxBytes = 8 * 1024 * 1024;

        try {
            Part file = request.getPart("file");

            if (file == null || file.getSize() < 1 || file.getSize() > maxBytes) {
                error(response, 400, "Wybierz zdjęcie o rozmiarze do 8 MB");
                return;
            }

            byte[] data;
            try (InputStream input = file.getInputStream()) {
                data = input.readNBytes(maxBytes + 1);
            }

            if (data.length == 0 || data.length > maxBytes) {
                error(response, 400, "Wybierz zdjęcie o rozmiarze do 8 MB");
                return;
            }

            String mimeType = PhotosApiServlet.detectImageType(data);

            String sql = """
                UPDATE koncerty
                SET okladka_dane = ?, okladka_typ_mime = ?
                WHERE id = ?
                """;

            int updated;
            try (Connection connection = Database.getConnection();
                 PreparedStatement statement = connection.prepareStatement(sql)) {
                statement.setBytes(1, data);
                statement.setString(2, mimeType);
                statement.setInt(3, concertId);
                updated = statement.executeUpdate();
            }

            if (updated == 0) {
                error(response, 404, "Nie znaleziono koncertu");
                return;
            }

            json(response, 200, Map.of(
                    "image", "/api/concerts/" + concertId + "/cover"
            ));
        } catch (IllegalArgumentException e) {
            error(response, 400, e.getMessage());
        } catch (IllegalStateException | ServletException e) {
            error(response, 400, "Nie udało się odczytać pliku. Limit okładki to 8 MB.");
        } catch (SQLException e) {
            serverError(response, e, "POST concert cover", "Nie udało się zapisać okładki");
        }
    }
}
