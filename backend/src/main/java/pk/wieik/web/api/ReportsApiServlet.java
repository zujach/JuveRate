package pk.wieik.web.api;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import pk.wieik.db.Database;

import java.io.*;
import java.nio.file.*;
import java.sql.*;
import java.util.*;

@WebServlet("/api/reports/*")
public class ReportsApiServlet extends ApiServlet {
    private Path uploadDir() {
        return Path.of(System.getProperty("catalina.base", System.getProperty("user.home")), "data", "juverate", "uploads").toAbsolutePath().normalize();
    }

    @Override
    protected void doPost(HttpServletRequest q, HttpServletResponse r) throws IOException {
        if (!requireLogin(q, r)) return;

        try {
            JsonObject body = body(q);
            String reason = str(body, "powod", true);
            boolean hasReview = body.has("recenzjaId") && !body.get("recenzjaId").isJsonNull();
            boolean hasPhoto = body.has("zdjecieId") && !body.get("zdjecieId").isJsonNull();

            if (reason.isBlank() || reason.length() > 1000 || hasReview == hasPhoto) {
                throw new IllegalArgumentException();
            }

            int targetId = integer(body, hasReview ? "recenzjaId" : "zdjecieId");
            int reporterId = userId(q);

            String ownerSql = hasReview
                    ? "SELECT uzytkownik_id FROM recenzje WHERE id = ?"
                    : """
                  SELECT r.uzytkownik_id
                  FROM zdjecia z
                  JOIN recenzje r ON r.id = z.recenzja_id
                  WHERE z.id = ?
                  """;

            String insertSql = """
                INSERT INTO zgloszenia
                    (zglaszajacy_id, recenzja_id, zdjecie_id, powod)
                VALUES (?, ?, ?, ?)
                """;

            try (Connection c = Database.getConnection()) {
                try (PreparedStatement owner = c.prepareStatement(ownerSql)) {
                    owner.setInt(1, targetId);

                    try (ResultSet rs = owner.executeQuery()) {
                        if (!rs.next()) {
                            error(r, 404, "Nie znaleziono zgłaszanego elementu");
                            return;
                        }
                        if (rs.getInt("uzytkownik_id") == reporterId) {
                            error(r, 403, "Nie możesz zgłosić własnej treści");
                            return;
                        }
                    }
                }

                try (PreparedStatement insert = c.prepareStatement(insertSql)) {
                    insert.setInt(1, reporterId);
                    if (hasReview) {
                        insert.setInt(2, targetId);
                        insert.setNull(3, Types.INTEGER);
                    } else {
                        insert.setNull(2, Types.INTEGER);
                        insert.setInt(3, targetId);
                    }
                    insert.setString(4, reason);
                    insert.executeUpdate();
                }
            }

            json(r, 201, Map.of("message", "Wysłano zgłoszenie"));
        } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
            error(r, 400, "Podaj poprawny powód i dokładnie jedno ID recenzji lub zdjęcia");
        } catch (SQLException e) {
            String message = String.valueOf(e.getMessage()).toLowerCase(Locale.ROOT);
            if (message.contains("constraint") || message.contains("foreign key")) {
                error(r, 400, "Nie znaleziono zgłaszanego elementu");
            } else {
                serverError(r, e, "POST report", "Błąd bazy danych");
            }
        }
    }

    protected void doGet(HttpServletRequest q, HttpServletResponse r) throws IOException {
        if (!requireAdmin(q, r)) return;
        if (q.getPathInfo() != null && !q.getPathInfo().equals("/")) { error(r, 400, "Użyj GET /api/reports"); return; }
        String sql = "SELECT z.id,z.zglaszajacy_id,u.email,z.recenzja_id,z.zdjecie_id,z.powod,z.status,z.utworzono, " +
                "r.tresc AS tresc_recenzji, ru.email AS autor_recenzji, p.id AS photo_id,p.klucz_pliku " +
                "FROM zgloszenia z JOIN uzytkownicy u ON u.id=z.zglaszajacy_id " +
                "LEFT JOIN recenzje r ON r.id=z.recenzja_id LEFT JOIN uzytkownicy ru ON ru.id=r.uzytkownik_id " +
                "LEFT JOIN zdjecia p ON p.id=z.zdjecie_id ORDER BY CASE z.status WHEN 'otwarte' THEN 0 ELSE 1 END,z.utworzono DESC";
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement(sql); ResultSet x = p.executeQuery()) {
            List<Map<String, Object>> rows = new ArrayList<>();
            while (x.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", x.getInt("id")); m.put("zglaszajacyId", x.getInt("zglaszajacy_id")); m.put("email", x.getString("email"));
                int ri=x.getInt("recenzja_id"); m.put("recenzjaId",x.wasNull()?null:ri);
                int zi=x.getInt("zdjecie_id"); m.put("zdjecieId",x.wasNull()?null:zi);
                m.put("powod",x.getString("powod")); m.put("status",x.getString("status")); m.put("utworzono",x.getString("utworzono"));
                m.put("trescRecenzji",x.getString("tresc_recenzji")); m.put("autorRecenzji",x.getString("autor_recenzji"));
                int pi=x.getInt("photo_id"); m.put("photoUrl",x.wasNull()?null:"/api/photos/"+pi);
                rows.add(m);
            }
            json(r,200,rows);
        } catch(SQLException e) { serverError(r,e,"GET reports","Błąd bazy danych"); }
    }

    // PUT /api/reports/{id} {action: dismiss|hide|delete|reopen}
    protected void doPut(HttpServletRequest q, HttpServletResponse r) throws IOException {
        if (!requireAdmin(q, r)) return;
        List<String> storedPhotos = new ArrayList<>();
        try {
            int id = pathId(q);
            String action = str(body(q), "action", true);
            if (!List.of("dismiss", "hide", "delete", "reopen", "restore").contains(action)) { error(r,400,"Nieprawidłowa czynność moderacji"); return; }
            try (Connection c = Database.getConnection()) {
                c.setAutoCommit(false);
                try {
                    Integer reviewId=null, photoId=null;
                    try (PreparedStatement p=c.prepareStatement("SELECT recenzja_id,zdjecie_id FROM zgloszenia WHERE id=?")) {
                        p.setInt(1,id); try(ResultSet x=p.executeQuery()) { if(!x.next()){ c.rollback(); error(r,404,"Nie znaleziono zgłoszenia"); return; }
                            int v=x.getInt(1); if(!x.wasNull()) reviewId=v; v=x.getInt(2); if(!x.wasNull()) photoId=v; }
                    }
                    if (action.equals("dismiss") || action.equals("reopen")) {
                        try(PreparedStatement p=c.prepareStatement("UPDATE zgloszenia SET status=? WHERE id=?")) { p.setString(1,action.equals("dismiss")?"pozostawiono":"otwarte"); p.setInt(2,id); p.executeUpdate(); }
                    } else if (action.equals("restore")) {
                        String sql=reviewId!=null?"UPDATE recenzje SET widoczna=1 WHERE id=?":"UPDATE zdjecia SET widoczne=1 WHERE id=?";
                        try(PreparedStatement p=c.prepareStatement(sql)) { p.setInt(1,reviewId!=null?reviewId:photoId); if(p.executeUpdate()==0) throw new SQLException("Target not found"); }
                        try(PreparedStatement p=c.prepareStatement("UPDATE zgloszenia SET status='otwarte' WHERE id=?")) { p.setInt(1,id); p.executeUpdate(); }
                    } else if (action.equals("hide")) {
                        String sql=reviewId!=null?"UPDATE recenzje SET widoczna=0 WHERE id=?":"UPDATE zdjecia SET widoczne=0 WHERE id=?";
                        try(PreparedStatement p=c.prepareStatement(sql)) { p.setInt(1,reviewId!=null?reviewId:photoId); if(p.executeUpdate()==0) throw new SQLException("Target not found"); }
                        try(PreparedStatement p=c.prepareStatement("UPDATE zgloszenia SET status='ukryto' WHERE id=?")) { p.setInt(1,id); p.executeUpdate(); }
                    } else {
                        String photoSql=reviewId!=null?"SELECT klucz_pliku FROM zdjecia WHERE recenzja_id=?":"SELECT klucz_pliku FROM zdjecia WHERE id=?";
                        try(PreparedStatement p=c.prepareStatement(photoSql)) { p.setInt(1,reviewId!=null?reviewId:photoId); try(ResultSet x=p.executeQuery()){ while(x.next()) storedPhotos.add(x.getString(1)); } }
                        String sql=reviewId!=null?"DELETE FROM recenzje WHERE id=?":"DELETE FROM zdjecia WHERE id=?";
                        try(PreparedStatement p=c.prepareStatement(sql)) { p.setInt(1,reviewId!=null?reviewId:photoId); if(p.executeUpdate()==0) throw new SQLException("Target not found"); }
                        // FK ON DELETE CASCADE removes the report(s) associated with the deleted content.
                    }
                    c.commit();
                } catch(SQLException | RuntimeException e) { c.rollback(); throw e; }
            }
            for(String key:storedPhotos) { Path file=uploadDir().resolve(key).normalize(); if(file.getParent().equals(uploadDir())) Files.deleteIfExists(file); }
            json(r,200,Map.of("message", switch(action){case "dismiss"->"Zgłoszenie pozostawiono bez zmian";case "reopen"->"Zgłoszenie ponownie otwarte";case "hide"->"Treść ukryto, można ją przywrócić w moderacji";case "restore"->"Treść przywrócono i zgłoszenie ponownie otwarto";default->"Treść usunięto trwale";}));
        } catch(IllegalArgumentException | com.google.gson.JsonParseException e) { error(r,400,"Nieprawidłowe dane moderacji"); }
        catch(SQLException | IOException e) { serverError(r,e instanceof SQLException?(SQLException)e:new SQLException(e),"Moderate report","Nie udało się wykonać moderacji"); }
    }
}
