package pk.wieik.repository;

import pk.wieik.db.Database;

import java.sql.*;
import java.util.*;

public class ConcertRepository {
    public record ConcertRow(int id, String artysta, String festiwal, String scena, String miasto, String dataKoncertu,
                             String godzina, String miejsce, int rok, String opis, int liczbaRecenzji,
                             Double sredniaOcena, String image) {
    }

    private static final String SELECT_CONCERT = """
        SELECT id, artysta, festiwal, scena, miasto, data_koncertu, godzina,
               miejsce, rok, opis, liczba_recenzji, srednia_ocena,
               CASE WHEN EXISTS (
                   SELECT 1
                   FROM koncerty k
                   WHERE k.id = katalog_koncertow.id
                     AND k.okladka_dane IS NOT NULL
               ) THEN '/api/concerts/' || id || '/cover' END AS image
        FROM katalog_koncertow
        """;

    public List<ConcertRow> findAll(String search, String city, Integer festivalId) throws SQLException {
        String sql = SELECT_CONCERT + """
        WHERE (? IS NULL OR artysta LIKE ? OR festiwal LIKE ?)
          AND (? IS NULL OR miasto LIKE ?)
          AND (? IS NULL OR id IN (
              SELECT k.id
              FROM koncerty k
              JOIN sceny s ON s.id = k.scena_id
              WHERE s.festiwal_id = ?
          ))
        ORDER BY data_koncertu, godzina, id
        """;
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement(sql)) {
            String q = search == null || search.isBlank() ? null : "%" + search.trim() + "%";
            p.setString(1, q);
            p.setString(2, q);
            p.setString(3, q);
            String m = city == null || city.isBlank() ? null : "%" + city.trim() + "%";
            p.setString(4, m);
            p.setString(5, m);
            if (festivalId == null) {
                p.setNull(6, Types.INTEGER);
                p.setNull(7, Types.INTEGER);
            } else {
                p.setInt(6, festivalId);
                p.setInt(7, festivalId);
            }
            List<ConcertRow> out = new ArrayList<>();
            try (ResultSet r = p.executeQuery()) {
                while (r.next()) out.add(row(r));
            }
            return out;
        }
    }

    public List<ConcertRow> findAll() throws SQLException {
        return findAll(null, null, null);
    }

    public Optional<ConcertRow> findById(int id) throws SQLException {
        String sql = SELECT_CONCERT + " WHERE id = ?";

        try (Connection c = Database.getConnection();
             PreparedStatement p = c.prepareStatement(sql)) {
            p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                return r.next() ? Optional.of(row(r)) : Optional.empty();
            }
        }
    }

    private ConcertRow row(ResultSet r) throws SQLException {
        double avg = r.getDouble("srednia_ocena");
        Double srednia = r.wasNull() ? null : avg;
        return new ConcertRow(r.getInt("id"), r.getString("artysta"), r.getString("festiwal"), r.getString("scena"), r.getString("miasto"), r.getString("data_koncertu"), r.getString("godzina"), r.getString("miejsce"), r.getInt("rok"), r.getString("opis"), r.getInt("liczba_recenzji"), srednia, r.getString("image"));
    }

    public int create(int a, int s, String d, String h, String opis) throws SQLException {
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("INSERT INTO koncerty(artysta_id,scena_id,data_koncertu,godzina,opis) VALUES(?,?,?,?,?)")) {
            p.setInt(1, a);
            p.setInt(2, s);
            p.setString(3, d);
            p.setString(4, h);
            p.setString(5, opis);
            p.executeUpdate();
            try (Statement st = c.createStatement(); ResultSet r = st.executeQuery("SELECT last_insert_rowid()")) {
                r.next();
                return r.getInt(1);
            }
        }
    }

    public boolean update(int id, int a, int s, String d, String h, String opis) throws SQLException {
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("UPDATE koncerty SET artysta_id=?,scena_id=?,data_koncertu=?,godzina=?,opis=? WHERE id=?")) {
            p.setInt(1, a);
            p.setInt(2, s);
            p.setString(3, d);
            p.setString(4, h);
            p.setString(5, opis);
            p.setInt(6, id);
            return p.executeUpdate() > 0;
        }
    }

    public boolean delete(int id) throws SQLException {
        try (Connection c = Database.getConnection(); PreparedStatement p = c.prepareStatement("DELETE FROM koncerty WHERE id=?")) {
            p.setInt(1, id);
            return p.executeUpdate() > 0;
        }
    }
}
