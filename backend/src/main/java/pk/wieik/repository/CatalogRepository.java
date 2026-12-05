package pk.wieik.repository;

import pk.wieik.db.Database;

import java.sql.*;
import java.util.*;

public class CatalogRepository {
    public record Artist(int id, String nazwa) {
    }

    public record Festival(int id, String nazwa, int rok, String miasto) {
    }

    public record Scene(int id, int festiwalId, String nazwa, String miejsce) {
    }

    public List<Artist> artists(String q) throws SQLException {
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("SELECT id,nazwa FROM artysci WHERE (? IS NULL OR nazwa LIKE ?) ORDER BY nazwa")) {
            String s = q == null || q.isBlank() ? null : "%" + q.trim() + "%";
            p.setString(1, s);
            p.setString(2, s);
            List<Artist> a = new ArrayList<>();
            try (ResultSet r = p.executeQuery()) {
                while (r.next()) a.add(new Artist(r.getInt(1), r.getString(2)));
            }
            return a;
        }
    }

    public List<Festival> festivals(String city, Integer year) throws SQLException {
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("SELECT id,nazwa,rok,miasto FROM festiwale WHERE (? IS NULL OR miasto LIKE ?) AND (? IS NULL OR rok=?) ORDER BY rok DESC,nazwa")) {
            String s = city == null || city.isBlank() ? null : "%" + city.trim() + "%";
            p.setString(1, s);
            p.setString(2, s);
            if (year == null) {
                p.setNull(3, Types.INTEGER);
                p.setNull(4, Types.INTEGER);
            } else {
                p.setInt(3, year);
                p.setInt(4, year);
            }
            List<Festival> a = new ArrayList<>();
            try (ResultSet r = p.executeQuery()) {
                while (r.next()) a.add(new Festival(r.getInt(1), r.getString(2), r.getInt(3), r.getString(4)));
            }
            return a;
        }
    }

    public List<Scene> scenes(Integer festival) throws SQLException {
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("SELECT id,festiwal_id,nazwa,miejsce FROM sceny WHERE (? IS NULL OR festiwal_id=?) ORDER BY nazwa")) {
            if (festival == null) {
                p.setNull(1, Types.INTEGER);
                p.setNull(2, Types.INTEGER);
            } else {
                p.setInt(1, festival);
                p.setInt(2, festival);
            }
            List<Scene> a = new ArrayList<>();
            try (ResultSet r = p.executeQuery()) {
                while (r.next()) a.add(new Scene(r.getInt(1), r.getInt(2), r.getString(3), r.getString(4)));
            }
            return a;
        }
    }
}
