package pk.wieik.db;

import pk.wieik.repository.UserRepository;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.sql.*;

public final class Database {
    private static final Path DB_FILE=Path.of(System.getProperty("juverate.db",Path.of(System.getProperty("catalina.base",System.getProperty("user.home")),"data","juverate","juverate.db").toString())).toAbsolutePath().normalize();
    private Database(){}
    public static Path getDatabaseFile(){return DB_FILE;}
    public static Connection getConnection() throws SQLException {
        try{Class.forName("org.sqlite.JDBC");}catch(ClassNotFoundException e){throw new SQLException("Brakuje sterownika SQLite JDBC",e);}
        Connection c=DriverManager.getConnection("jdbc:sqlite:"+DB_FILE);
        try(Statement s=c.createStatement()){s.execute("PRAGMA foreign_keys=ON");s.execute("PRAGMA busy_timeout=5000");}catch(SQLException e){c.close();throw e;}
        return c;
    }
    public static void initialize() throws IOException,SQLException {
        Files.createDirectories(DB_FILE.getParent());
        executeResource("/schemat.sql",false);
        migratePhotoColumns();
        migrateConcertCoverColumns();
        migrateReportStatuses();
        executeResource("/juverate-juwenalia-2026.sql",true);
        seedLocalAccounts();
    }
    private static void executeResource(String resource,boolean transactional)throws IOException,SQLException{
        String sql;try(InputStream in=Database.class.getResourceAsStream(resource)){if(in==null)throw new IOException("Brak zasobu "+resource);sql=new String(in.readAllBytes(),StandardCharsets.UTF_8);}
        try(Connection c=getConnection();Statement st=c.createStatement()){
            boolean old=c.getAutoCommit();if(transactional)c.setAutoCommit(true);
            try{for(String command:sql.split(";")){String q=command.trim();if(!q.isEmpty())st.execute(q);}}
            catch(SQLException e){throw e;}finally{if(transactional)c.setAutoCommit(old);}
        }
    }

    // Existing installations used a CHECK constraint without the separate "ukryto" state.
    private static void migrateReportStatuses() throws SQLException {
        try (Connection c = getConnection(); Statement s = c.createStatement()) {
            String definition = null;
            try (ResultSet rs = s.executeQuery("SELECT sql FROM sqlite_master WHERE type='table' AND name='zgloszenia'")) {
                if (rs.next()) definition = rs.getString(1);
            }
            if (definition == null || definition.contains("'ukryto'")) return;
            String statsView = null;
            try (ResultSet rs = s.executeQuery("SELECT sql FROM sqlite_master WHERE type='view' AND name='statystyki_serwisu'")) {
                if (rs.next()) statsView = rs.getString(1);
            }
            s.execute("PRAGMA foreign_keys=OFF");
            c.setAutoCommit(false);
            try {
                s.execute("DROP VIEW IF EXISTS statystyki_serwisu");
                s.execute("CREATE TABLE zgloszenia_new (id INTEGER PRIMARY KEY, zglaszajacy_id INTEGER NOT NULL REFERENCES uzytkownicy(id), recenzja_id INTEGER REFERENCES recenzje(id) ON DELETE CASCADE, zdjecie_id INTEGER REFERENCES zdjecia(id) ON DELETE CASCADE, powod TEXT NOT NULL CHECK(length(trim(powod))>0), status TEXT NOT NULL DEFAULT 'otwarte' CHECK(status IN ('otwarte','pozostawiono','ukryto','usunieto')), utworzono TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, CHECK((recenzja_id IS NULL)<>(zdjecie_id IS NULL)))");
                s.execute("INSERT INTO zgloszenia_new(id,zglaszajacy_id,recenzja_id,zdjecie_id,powod,status,utworzono) SELECT id,zglaszajacy_id,recenzja_id,zdjecie_id,powod,status,utworzono FROM zgloszenia");
                s.execute("DROP TABLE zgloszenia");
                s.execute("ALTER TABLE zgloszenia_new RENAME TO zgloszenia");
                s.execute("CREATE INDEX IF NOT EXISTS idx_zgloszenia_status ON zgloszenia(status,utworzono)");
                if (statsView != null) s.execute(statsView);
                c.commit();
            } catch (SQLException e) { c.rollback(); throw e; }
            finally { c.setAutoCommit(true); s.execute("PRAGMA foreign_keys=ON"); }
        }
    }
    private static void seedLocalAccounts() throws SQLException {
        if("false".equalsIgnoreCase(System.getenv("JUVERATE_DEMO_ACCOUNTS")))return;
        UserRepository users=new UserRepository();
        try {
            if(!users.existsByEmail("admin@juverate.local"))users.createUser("admin@juverate.local","JuveRateAdmin2026!","administrator");
            if(!users.existsByEmail("uzytkownik@juverate.local"))users.createUser("uzytkownik@juverate.local","JuveRateUser2026!","uzytkownik");
            try(Connection c=getConnection();PreparedStatement find=c.prepareStatement("SELECT id FROM uzytkownicy WHERE email=?")) {
                find.setString(1,"uzytkownik@juverate.local"); int uid; try(ResultSet rs=find.executeQuery()){rs.next();uid=rs.getInt(1);}
                String[][] samples={{"Świetna energia pod sceną, bardzo dobry kontakt z publicznością.","5","4","5"},{"Nagłośnienie momentami nierówne, ale sam występ zdecydowanie na plus.","4","3","5"},{"Bardzo dobry koncert i atmosfera, chętnie wrócę na kolejny.","5","5","5"}};
                for(int i=0;i<samples.length;i++)try(PreparedStatement p=c.prepareStatement("INSERT OR IGNORE INTO recenzje(koncert_id,uzytkownik_id,tresc,ocena_wystepu,ocena_naglosnienia,ocena_atmosfery) SELECT id,?,?,?,?,? FROM koncerty ORDER BY data_koncertu,godzina LIMIT 1 OFFSET ?")) {
                    p.setInt(1,uid);p.setString(2,samples[i][0]);p.setInt(3,Integer.parseInt(samples[i][1]));p.setInt(4,Integer.parseInt(samples[i][2]));p.setInt(5,Integer.parseInt(samples[i][3]));p.setInt(6,i);p.executeUpdate();
                }
            }
        } catch(IllegalArgumentException e){throw new SQLException("Nie udało się utworzyć kont demonstracyjnych",e);}
    }
    private static void migratePhotoColumns() throws SQLException {
        try (Connection connection = getConnection();
             Statement statement = connection.createStatement()) {

            boolean hasMime = false;
            boolean hasData = false;

            try (ResultSet columns = statement.executeQuery("PRAGMA table_info(zdjecia)")) {
                while (columns.next()) {
                    String name = columns.getString("name");
                    if ("typ_mime".equals(name)) hasMime = true;
                    if ("dane".equals(name)) hasData = true;
                }
            }

            if (!hasMime) {
                statement.executeUpdate("""
                ALTER TABLE zdjecia ADD COLUMN typ_mime TEXT
                CHECK (typ_mime IN ('image/jpeg', 'image/png', 'image/webp'))
                """);
            }

            if (!hasData) {
                statement.executeUpdate("""
                ALTER TABLE zdjecia ADD COLUMN dane BLOB
                CHECK (length(dane) BETWEEN 1 AND 8388608)
                """);
            }
        }
    }
    private static void migrateConcertCoverColumns() throws SQLException {
        try (Connection connection = getConnection();
             Statement statement = connection.createStatement()) {

            boolean hasCoverData = false;
            boolean hasCoverMimeType = false;

            try (ResultSet columns = statement.executeQuery(
                    "PRAGMA table_info(koncerty)")) {
                while (columns.next()) {
                    String name = columns.getString("name");

                    if ("okladka_dane".equals(name)) {
                        hasCoverData = true;
                    }
                    if ("okladka_typ_mime".equals(name)) {
                        hasCoverMimeType = true;
                    }
                }
            }

            if (!hasCoverData) {
                statement.executeUpdate("""
                ALTER TABLE koncerty
                ADD COLUMN okladka_dane BLOB
                CHECK (
                    okladka_dane IS NULL
                    OR (typeof(okladka_dane) = 'blob'
                        AND length(okladka_dane) BETWEEN 1 AND 8388608)
                )
                """);
            }

            if (!hasCoverMimeType) {
                statement.executeUpdate("""
                ALTER TABLE koncerty
                ADD COLUMN okladka_typ_mime TEXT
                CHECK (okladka_typ_mime IN ('image/jpeg', 'image/png', 'image/webp'))
                CHECK ((okladka_dane IS NULL) = (okladka_typ_mime IS NULL))
                """);
            }
        }
    }

}
