package pk.wieik.repository;

import pk.wieik.db.Database;

import java.sql.*;
import java.util.*;

public class ReviewRepository {
    public record ReviewRow(int id, int koncertId, int uzytkownikId, String email, String tresc, int ocenaWystepu,
                            int ocenaNaglosnienia, int ocenaAtmosfery, String utworzono, boolean widoczna) {
    }

    private ReviewRow row(ResultSet r) throws SQLException {
        return new ReviewRow(r.getInt("id"), r.getInt("koncert_id"), r.getInt("uzytkownik_id"), r.getString("email"), r.getString("tresc"), r.getInt("ocena_wystepu"), r.getInt("ocena_naglosnienia"), r.getInt("ocena_atmosfery"), r.getString("utworzono"), r.getInt("widoczna") == 1);
    }

    private static final String SELECT = "SELECT r.id,r.koncert_id,r.uzytkownik_id,u.email,r.tresc,r.ocena_wystepu,r.ocena_naglosnienia,r.ocena_atmosfery,r.utworzono,r.widoczna FROM recenzje r JOIN uzytkownicy u ON u.id=r.uzytkownik_id ";

    public List<ReviewRow> findAll(Integer concertId, boolean includeHidden, Integer viewerId)
            throws SQLException {
        String sql = SELECT + """
            WHERE (? = 1 OR r.widoczna = 1 OR r.uzytkownik_id = ?)
              AND (? IS NULL OR r.koncert_id = ?)
            ORDER BY r.utworzono DESC
            """;

        try (Connection c = Database.getConnection();
             PreparedStatement p = c.prepareStatement(sql)) {
            p.setInt(1, includeHidden ? 1 : 0);

            if (viewerId == null) p.setNull(2, Types.INTEGER);
            else p.setInt(2, viewerId);

            if (concertId == null) {
                p.setNull(3, Types.INTEGER);
                p.setNull(4, Types.INTEGER);
            } else {
                p.setInt(3, concertId);
                p.setInt(4, concertId);
            }

            List<ReviewRow> reviews = new ArrayList<>();
            try (ResultSet r = p.executeQuery()) {
                while (r.next()) reviews.add(row(r));
            }
            return reviews;
        }
    }

    public Optional<ReviewRow> findById(int id, boolean includeHidden) throws SQLException {
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement(SELECT + "WHERE r.id=? AND (?=1 OR r.widoczna=1)")) {
            p.setInt(1, id);
            p.setInt(2, includeHidden ? 1 : 0);
            try (ResultSet r = p.executeQuery()) {
                return r.next() ? Optional.of(row(r)) : Optional.empty();
            }
        }
    }

    public int create(int concert, int user, String text, int performance, int sound, int atmosphere) throws SQLException {
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("INSERT INTO recenzje(koncert_id,uzytkownik_id,tresc,ocena_wystepu,ocena_naglosnienia,ocena_atmosfery) VALUES(?,?,?,?,?,?)")) {
            p.setInt(1, concert);
            p.setInt(2, user);
            p.setString(3, text);
            p.setInt(4, performance);
            p.setInt(5, sound);
            p.setInt(6, atmosphere);
            p.executeUpdate();
            try (Statement s = c.createStatement(); ResultSet r = s.executeQuery("SELECT last_insert_rowid()")) {
                r.next();
                return r.getInt(1);
            }
        }
    }

    public boolean update(int id, int user, boolean admin, String text, int p, int s, int a) throws SQLException {
        String sql = admin ? "UPDATE recenzje SET tresc=?,ocena_wystepu=?,ocena_naglosnienia=?,ocena_atmosfery=? WHERE id=?" : "UPDATE recenzje SET tresc=?,ocena_wystepu=?,ocena_naglosnienia=?,ocena_atmosfery=? WHERE id=? AND uzytkownik_id=?";
        try (Connection c = Database.getConnection(); PreparedStatement q = c.prepareStatement(sql)) {
            q.setString(1, text);
            q.setInt(2, p);
            q.setInt(3, s);
            q.setInt(4, a);
            q.setInt(5, id);
            if (!admin) q.setInt(6, user);
            return q.executeUpdate() > 0;
        }
    }

    public boolean delete(int id, int user, boolean admin) throws SQLException {
        String sql = admin ? "DELETE FROM recenzje WHERE id=?" : "DELETE FROM recenzje WHERE id=? AND uzytkownik_id=?";
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement(sql)) {
            p.setInt(1, id);
            if (!admin) p.setInt(2, user);
            return p.executeUpdate() > 0;
        }
    }

    public boolean setVisible(int id, boolean visible) throws SQLException {
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("UPDATE recenzje SET widoczna=? WHERE id=?")) {
            p.setInt(1, visible ? 1 : 0);
            p.setInt(2, id);
            return p.executeUpdate() > 0;
        }
    }
}
