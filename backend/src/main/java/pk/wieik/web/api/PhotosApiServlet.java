package pk.wieik.web.api;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.Part;
import pk.wieik.db.Database;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@WebServlet("/api/photos/*")
@MultipartConfig(
        fileSizeThreshold = 1024 * 1024,
        maxFileSize = 8 * 1024 * 1024,
        maxRequestSize = 9 * 1024 * 1024
)
public class PhotosApiServlet extends ApiServlet {
    private static final int MAX_PHOTO_BYTES = 8 * 1024 * 1024;

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        if (!requireLogin(request, response)) return;

        try {
            int reviewId = parseReviewId(request);
            Part file = request.getPart("file");

            if (file == null || file.getSize() < 1 || file.getSize() > MAX_PHOTO_BYTES) {
                error(response, 400, "Wybierz zdjęcie o rozmiarze do 8 MB");
                return;
            }

            byte[] data;
            try (InputStream input = file.getInputStream()) {
                data = input.readNBytes(MAX_PHOTO_BYTES + 1);
            }

            if (data.length == 0 || data.length > MAX_PHOTO_BYTES) {
                error(response, 400, "Wybierz zdjęcie o rozmiarze do 8 MB");
                return;
            }

            String mimeType = detectImageType(data);
            String sql = """
                    INSERT INTO zdjecia (recenzja_id, klucz_pliku, typ_mime, dane)
                    SELECT id, ?, ?, ?
                    FROM recenzje
                    WHERE id = ? AND widoczna = 1
                      AND (uzytkownik_id = ? OR ? = 1)
                    RETURNING id
                    """;

            Integer photoId = null;
            try (Connection connection = Database.getConnection();
                 PreparedStatement statement = connection.prepareStatement(sql)) {
                statement.setString(1, UUID.randomUUID().toString());
                statement.setString(2, mimeType);
                statement.setBytes(3, data);
                statement.setInt(4, reviewId);
                statement.setInt(5, userId(request));
                statement.setInt(6, admin(request) ? 1 : 0);

                try (ResultSet result = statement.executeQuery()) {
                    if (result.next()) photoId = result.getInt("id");
                }
            }

            if (photoId == null) {
                error(response, 404, "Nie znaleziono recenzji dostępnej do dodania zdjęcia");
                return;
            }

            json(response, 201, photoLink(photoId));
        } catch (IllegalArgumentException e) {
            error(response, 400, e.getMessage());
        } catch (IllegalStateException | ServletException e) {
            error(response, 400, "Nie udało się odczytać pliku. Limit zdjęcia to 8 MB.");
        } catch (SQLException e) {
            serverError(response, e, "Upload photo", "Nie udało się zapisać zdjęcia");
        }
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        try {
            String path = request.getPathInfo();
            if (path == null || "/".equals(path)) {
                listPhotos(parseReviewId(request), response);
            } else {
                sendPhoto(pathId(request), response);
            }
        } catch (IllegalArgumentException e) {
            error(response, 400, e.getMessage());
        } catch (SQLException e) {
            serverError(response, e, "GET photos", "Nie udało się pobrać zdjęć");
        }
    }

    private void listPhotos(int reviewId, HttpServletResponse response)
            throws SQLException, IOException {
        String sql = """
                SELECT z.id
                FROM zdjecia z
                JOIN recenzje r ON r.id = z.recenzja_id
                WHERE z.recenzja_id = ? AND z.widoczne = 1 AND r.widoczna = 1
                ORDER BY z.id
                """;

        List<Map<String, Object>> photos = new ArrayList<>();
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, reviewId);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    photos.add(photoLink(result.getInt("id")));
                }
            }
        }

        json(response, 200, photos);
    }

    private void sendPhoto(int photoId, HttpServletResponse response)
            throws SQLException, IOException {
        String sql = """
                SELECT z.klucz_pliku, z.typ_mime, z.dane
                FROM zdjecia z
                JOIN recenzje r ON r.id = z.recenzja_id
                WHERE z.id = ? AND z.widoczne = 1 AND r.widoczna = 1
                """;

        String key;
        String mimeType;
        byte[] data;

        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, photoId);

            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    error(response, 404, "Nie znaleziono zdjęcia");
                    return;
                }

                key = result.getString("klucz_pliku");
                mimeType = result.getString("typ_mime");
                data = result.getBytes("dane");
            }
        }

        response.setHeader("X-Content-Type-Options", "nosniff");

        if (data != null) {
            response.setContentType(mimeType);
            response.setContentLength(data.length);
            response.getOutputStream().write(data);
            return;
        }

        // Zdjęcia dodane przed migracją są nadal w katalogu uploads.
        Path path = legacyPhotoPath(key);
        if (path == null || !Files.isRegularFile(path)) {
            error(response, 404, "Nie znaleziono pliku zdjęcia");
            return;
        }

        String legacyMimeType = key.endsWith(".png") ? "image/png"
                : key.endsWith(".webp") ? "image/webp" : "image/jpeg";
        response.setContentType(legacyMimeType);
        response.setContentLengthLong(Files.size(path));
        Files.copy(path, response.getOutputStream());
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        if (!requireLogin(request, response)) return;

        try {
            int photoId = pathId(request);
            String sql = """
                    DELETE FROM zdjecia
                    WHERE id = ?
                      AND (? = 1 OR recenzja_id IN (
                          SELECT id FROM recenzje WHERE uzytkownik_id = ?
                      ))
                    RETURNING klucz_pliku, dane IS NULL AS plik_na_dysku
                    """;

            String key = null;
            boolean legacyFile = false;

            try (Connection connection = Database.getConnection();
                 PreparedStatement statement = connection.prepareStatement(sql)) {
                statement.setInt(1, photoId);
                statement.setInt(2, admin(request) ? 1 : 0);
                statement.setInt(3, userId(request));

                try (ResultSet result = statement.executeQuery()) {
                    if (result.next()) {
                        key = result.getString("klucz_pliku");
                        legacyFile = result.getInt("plik_na_dysku") == 1;
                    }
                }
            }

            if (key == null) {
                error(response, 404, "Nie znaleziono zdjęcia dostępnego do usunięcia");
                return;
            }

            if (legacyFile) {
                Path path = legacyPhotoPath(key);
                if (path != null) {
                    try {
                        Files.deleteIfExists(path);
                    } catch (IOException e) {
                        getServletContext().log("Nie udało się usunąć starego pliku zdjęcia", e);
                    }
                }
            }

            json(response, 200, Map.of("message", "Usunięto zdjęcie"));
        } catch (IllegalArgumentException e) {
            error(response, 400, e.getMessage());
        } catch (SQLException e) {
            serverError(response, e, "DELETE photo", "Nie udało się usunąć zdjęcia");
        }
    }

    private int parseReviewId(HttpServletRequest request) {
        try {
            int reviewId = Integer.parseInt(request.getParameter("recenzjaId"));
            if (reviewId > 0) return reviewId;
        } catch (NumberFormatException ignored) {
            // Obsługuje również brak parametru.
        }
        throw new IllegalArgumentException("Podaj poprawne recenzjaId");
    }

    private Map<String, Object> photoLink(int photoId) {
        return Map.of("id", photoId, "url", "/api/photos/" + photoId);
    }

    private Path legacyPhotoPath(String key) {
        Path directory = Path.of(
                System.getProperty("catalina.base", System.getProperty("user.home")),
                "data", "juverate", "uploads"
        ).toAbsolutePath().normalize();

        Path file = directory.resolve(key).normalize();
        return directory.equals(file.getParent()) ? file : null;
    }

    static String detectImageType(byte[] data) {
        if (matchesBytes(data, 0, 0xff, 0xd8, 0xff)) {
            return "image/jpeg";
        }

        if (matchesBytes(data, 0, 0x89, 'P', 'N', 'G', 0x0d, 0x0a, 0x1a, 0x0a)) {
            return "image/png";
        }

        if (matchesBytes(data, 0, 'R', 'I', 'F', 'F')
                && matchesBytes(data, 8, 'W', 'E', 'B', 'P')) {
            return "image/webp";
        }

        throw new IllegalArgumentException("Obsługiwane formaty zdjęć to JPG, PNG i WEBP");
    }

    private static boolean matchesBytes(byte[] data, int offset, int... signature) {
        if (data.length < offset + signature.length) return false;

        for (int i = 0; i < signature.length; i++) {
            if ((data[offset + i] & 0xff) != signature[i]) return false;
        }

        return true;
    }
}