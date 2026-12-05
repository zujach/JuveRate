package pk.wieik.web.api;

import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import pk.wieik.db.Database;

import java.io.*;
import java.nio.file.*;
import java.sql.*;
import java.util.UUID;

@WebServlet("/api/photos/*")
@MultipartConfig(fileSizeThreshold = 1024 * 1024, maxFileSize = 8 * 1024 * 1024, maxRequestSize = 9 * 1024 * 1024)
public class PhotosApiServlet extends ApiServlet {
    private Path uploadDir() {
        return Path.of(System.getProperty("catalina.base", System.getProperty("user.home")), "data", "juverate", "uploads").toAbsolutePath().normalize();
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (!requireLogin(req, res)) return;
        String stored = null;
        try {
            int reviewId = Integer.parseInt(req.getParameter("recenzjaId"));
            Part file = req.getPart("file");
            if (file == null || file.getSize() < 1 || file.getSize() > 8L * 1024 * 1024)
                throw new IllegalArgumentException();
            String ext;
            try (InputStream probe = file.getInputStream()) {
                byte[] header = probe.readNBytes(12);
                boolean jpeg = header.length >= 3 && (header[0] & 0xff) == 0xff && (header[1] & 0xff) == 0xd8 && (header[2] & 0xff) == 0xff;
                boolean png = header.length >= 8 && (header[0] & 0xff) == 0x89 && header[1] == 0x50 && header[2] == 0x4e && header[3] == 0x47 && header[4] == 0x0d && header[5] == 0x0a && header[6] == 0x1a && header[7] == 0x0a;
                boolean webp = header.length >= 12 && header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F' && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P';
                ext = jpeg ? "jpg" : png ? "png" : webp ? "webp" : null;
            }
            if (ext == null) throw new IllegalArgumentException("Nieobsługiwany format obrazu");
            try (Connection c = Database.getConnection(); PreparedStatement check = c.prepareStatement("SELECT uzytkownik_id FROM recenzje WHERE id=? AND widoczna=1")) {
                check.setInt(1, reviewId);
                try (ResultSet rs = check.executeQuery()) {
                    if (!rs.next()) {
                        error(res, 404, "Nie znaleziono recenzji");
                        return;
                    }
                    if (rs.getInt(1) != userId(req) && !admin(req)) {
                        error(res, 403, "Możesz dodawać zdjęcia tylko do własnej recenzji");
                        return;
                    }
                }
                Files.createDirectories(uploadDir());
                stored = UUID.randomUUID() + "." + ext;
                Path dest = uploadDir().resolve(stored).normalize();
                if (!dest.getParent().equals(uploadDir())) throw new IllegalArgumentException();
                try (InputStream in = file.getInputStream()) {
                    Files.copy(in, dest, StandardCopyOption.REPLACE_EXISTING);
                }
                try (PreparedStatement insert = c.prepareStatement("INSERT INTO zdjecia(recenzja_id,klucz_pliku) VALUES(?,?)")) {
                    insert.setInt(1, reviewId);
                    insert.setString(2, stored);
                    insert.executeUpdate();
                    try (Statement s = c.createStatement(); ResultSet id = s.executeQuery("SELECT last_insert_rowid()")) {
                        id.next();
                        json(res, 201, java.util.Map.of("id", id.getInt(1), "url", "/api/photos/" + id.getInt(1)));
                    }
                }
            }
        } catch (IllegalArgumentException e) {
            if (stored != null) Files.deleteIfExists(uploadDir().resolve(stored));
            error(res, 400, "Dozwolone są prawidłowe pliki JPG/JPEG, PNG lub WEBP do 8 MB oraz poprawne recenzjaId");
        } catch (Exception e) {
            if (stored != null) Files.deleteIfExists(uploadDir().resolve(stored));
            if (e instanceof SQLException) serverError(res, (SQLException) e, "Upload photo", "Błąd bazy danych");
            else if (e instanceof jakarta.servlet.ServletException) error(res, 400, "Nieprawidłowe przesłanie pliku");
            else throw new IOException(e);
        }
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        String route = req.getPathInfo();
        if (route == null || route.equals("/")) {
            try {
                int reviewId = Integer.parseInt(req.getParameter("recenzjaId"));
                try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("SELECT id FROM zdjecia WHERE recenzja_id=? AND widoczne=1 ORDER BY id")) {
                    p.setInt(1, reviewId);
                    try (ResultSet rs = p.executeQuery()) {
                        java.util.List<java.util.Map<String, Object>> rows = new java.util.ArrayList<>();
                        while (rs.next())
                            rows.add(java.util.Map.of("id", rs.getInt(1), "url", "/api/photos/" + rs.getInt(1)));
                        json(res, 200, rows);
                    }
                }
            } catch (NumberFormatException e) {
                error(res, 400, "Podaj poprawne recenzjaId");
            } catch (SQLException e) {
                serverError(res, e, "List review photos", "Błąd bazy danych");
            }
            return;
        }
        try {
            int id = pathId(req);
            String key;
            try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("SELECT z.klucz_pliku FROM zdjecia z JOIN recenzje r ON r.id=z.recenzja_id WHERE z.id=? AND z.widoczne=1 AND r.widoczna=1")) {
                p.setInt(1, id);
                try (ResultSet rs = p.executeQuery()) {
                    if (!rs.next()) {
                        error(res, 404, "Nie znaleziono zdjęcia");
                        return;
                    }
                    key = rs.getString(1);
                }
            }
            Path path = uploadDir().resolve(key).normalize();
            if (!path.getParent().equals(uploadDir()) || !Files.isRegularFile(path)) {
                error(res, 404, "Nie znaleziono pliku");
                return;
            }
            String type = key.endsWith(".png") ? "image/png" : key.endsWith(".webp") ? "image/webp" : "image/jpeg";
            res.setContentType(type);
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.setContentLengthLong(Files.size(path));
            try (InputStream in = Files.newInputStream(path); OutputStream out = res.getOutputStream()) {
                in.transferTo(out);
            }
        } catch (IllegalArgumentException e) {
            error(res, 400, e.getMessage());
        } catch (SQLException e) {
            serverError(res, e, "GET photo", "Błąd bazy danych");
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (!requireAdmin(req, res)) return;
        try {
            int id = pathId(req);
            String key = null;
            try (Connection c = Database.getConnection(); PreparedStatement q = c.prepareStatement("SELECT klucz_pliku FROM zdjecia WHERE id=?")) {
                q.setInt(1, id);
                try (ResultSet rs = q.executeQuery()) {
                    if (rs.next()) key = rs.getString(1);
                }
            }
            if (key == null) {
                error(res, 404, "Nie znaleziono zdjęcia");
                return;
            }
            try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("DELETE FROM zdjecia WHERE id=?")) {
                p.setInt(1, id);
                p.executeUpdate();
            }
            Files.deleteIfExists(uploadDir().resolve(key));
            json(res, 200, java.util.Map.of("message", "Usunięto zdjęcie"));
        } catch (IllegalArgumentException e) {
            error(res, 400, e.getMessage());
        } catch (SQLException e) {
            serverError(res, e, "DELETE photo", "Błąd bazy danych");
        }
    }
}
