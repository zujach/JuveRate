PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS uzytkownicy (
 id INTEGER PRIMARY KEY, email TEXT NOT NULL COLLATE NOCASE UNIQUE,
 haslo_hash TEXT NOT NULL, rola TEXT NOT NULL DEFAULT 'uzytkownik' CHECK (rola IN ('uzytkownik','administrator')),
 zablokowany INTEGER NOT NULL DEFAULT 0 CHECK (zablokowany IN (0,1)), utworzono TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS festiwale (
 id INTEGER PRIMARY KEY, nazwa TEXT NOT NULL COLLATE NOCASE,
 rok INTEGER NOT NULL CHECK (typeof(rok)='integer' AND rok BETWEEN 1900 AND 9999),
 miasto TEXT NOT NULL COLLATE NOCASE, UNIQUE(nazwa,rok,miasto)
);
CREATE TABLE IF NOT EXISTS sceny (
 id INTEGER PRIMARY KEY, festiwal_id INTEGER NOT NULL REFERENCES festiwale(id) ON DELETE CASCADE,
 nazwa TEXT NOT NULL, miejsce TEXT NOT NULL, UNIQUE(festiwal_id,nazwa)
);
CREATE TABLE IF NOT EXISTS artysci (id INTEGER PRIMARY KEY, nazwa TEXT NOT NULL COLLATE NOCASE UNIQUE);

CREATE TABLE IF NOT EXISTS koncerty (
    id INTEGER PRIMARY KEY,
    artysta_id INTEGER NOT NULL REFERENCES artysci(id),
    scena_id INTEGER NOT NULL REFERENCES sceny(id),
    data_koncertu TEXT NOT NULL CHECK (date(data_koncertu, '+0 days') IS data_koncertu),
    godzina TEXT NOT NULL CHECK (godzina GLOB '[0-2][0-9]:[0-5][0-9]' AND godzina < '24:00'),
    opis TEXT NOT NULL DEFAULT '',
    okladka_dane BLOB CHECK ( okladka_dane IS NULL OR (typeof(okladka_dane) = 'blob'AND length(okladka_dane) BETWEEN 1 AND 8388608)),
    okladka_typ_mime TEXT CHECK (okladka_typ_mime IN ('image/jpeg', 'image/png', 'image/webp')),

    CHECK ((okladka_dane IS NULL) = (okladka_typ_mime IS NULL)),
    UNIQUE (artysta_id, scena_id, data_koncertu, godzina)
    );

CREATE TABLE IF NOT EXISTS recenzje (
 id INTEGER PRIMARY KEY, koncert_id INTEGER NOT NULL REFERENCES koncerty(id) ON DELETE CASCADE,
 uzytkownik_id INTEGER NOT NULL REFERENCES uzytkownicy(id), tresc TEXT NOT NULL CHECK(length(trim(tresc))>0),
 ocena_wystepu INTEGER NOT NULL CHECK(ocena_wystepu BETWEEN 1 AND 5),
 ocena_naglosnienia INTEGER NOT NULL CHECK(ocena_naglosnienia BETWEEN 1 AND 5),
 ocena_atmosfery INTEGER NOT NULL CHECK(ocena_atmosfery BETWEEN 1 AND 5),
 widoczna INTEGER NOT NULL DEFAULT 1 CHECK(widoczna IN (0,1)), utworzono TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(koncert_id,uzytkownik_id)
);
CREATE TABLE IF NOT EXISTS zdjecia (
    id INTEGER PRIMARY KEY,
    recenzja_id INTEGER NOT NULL REFERENCES recenzje(id) ON DELETE CASCADE,
    klucz_pliku TEXT NOT NULL UNIQUE,
    widoczne INTEGER NOT NULL DEFAULT 1 CHECK (widoczne IN (0, 1)),
    utworzono TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    typ_mime TEXT CHECK (typ_mime IN ('image/jpeg', 'image/png', 'image/webp')),
    dane BLOB CHECK (length(dane) BETWEEN 1 AND 8388608)
);
CREATE TABLE IF NOT EXISTS zgloszenia (
 id INTEGER PRIMARY KEY, zglaszajacy_id INTEGER NOT NULL REFERENCES uzytkownicy(id),
 recenzja_id INTEGER REFERENCES recenzje(id) ON DELETE CASCADE,
 zdjecie_id INTEGER REFERENCES zdjecia(id) ON DELETE CASCADE, powod TEXT NOT NULL CHECK(length(trim(powod))>0),
 status TEXT NOT NULL DEFAULT 'otwarte' CHECK(status IN ('otwarte','pozostawiono','ukryto','usunieto')),
 utworzono TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, CHECK((recenzja_id IS NULL)<>(zdjecie_id IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_koncerty_scena ON koncerty(scena_id);
CREATE INDEX IF NOT EXISTS idx_koncerty_data ON koncerty(data_koncertu,godzina);
CREATE INDEX IF NOT EXISTS idx_recenzje_uzytkownik ON recenzje(uzytkownik_id);
CREATE INDEX IF NOT EXISTS idx_recenzje_koncert ON recenzje(koncert_id);
CREATE INDEX IF NOT EXISTS idx_recenzje_widoczna ON recenzje(widoczna,koncert_id);
CREATE INDEX IF NOT EXISTS idx_zdjecia_recenzja ON zdjecia(recenzja_id);
CREATE INDEX IF NOT EXISTS idx_zgloszenia_status ON zgloszenia(status,utworzono);
CREATE VIEW IF NOT EXISTS katalog_koncertow AS
SELECT k.id,a.nazwa AS artysta,s.nazwa AS scena,s.miejsce,f.rok,f.nazwa AS festiwal,f.miasto,
 k.data_koncertu,k.godzina,k.opis,COALESCE(o.liczba_recenzji,0) AS liczba_recenzji,o.srednia_ocena
FROM koncerty k JOIN artysci a ON a.id=k.artysta_id JOIN sceny s ON s.id=k.scena_id
JOIN festiwale f ON f.id=s.festiwal_id LEFT JOIN (
 SELECT koncert_id,COUNT(*) AS liczba_recenzji,
 AVG((ocena_wystepu+ocena_naglosnienia+ocena_atmosfery)/3.0) AS srednia_ocena
 FROM recenzje WHERE widoczna=1 GROUP BY koncert_id
) o ON o.koncert_id=k.id;
CREATE VIEW IF NOT EXISTS ranking_artystow AS
SELECT a.id,a.nazwa,COUNT(DISTINCT k.id) AS liczba_koncertow,COUNT(r.id) AS liczba_recenzji,
 ROUND(AVG((r.ocena_wystepu+r.ocena_naglosnienia+r.ocena_atmosfery)/3.0),2) AS srednia_ocena
FROM artysci a LEFT JOIN koncerty k ON k.artysta_id=a.id
LEFT JOIN recenzje r ON r.koncert_id=k.id AND r.widoczna=1 GROUP BY a.id,a.nazwa;
CREATE VIEW IF NOT EXISTS statystyki_serwisu AS
SELECT (SELECT COUNT(*) FROM uzytkownicy WHERE zablokowany=0) AS aktywni_uzytkownicy,
 (SELECT COUNT(*) FROM koncerty) AS liczba_koncertow,
 (SELECT COUNT(*) FROM recenzje WHERE widoczna=1) AS liczba_recenzji,
 (SELECT COUNT(*) FROM zgloszenia WHERE status='otwarte') AS oczekujace_zgloszenia,
 (SELECT COUNT(*) FROM zdjecia WHERE widoczne=1) AS liczba_zdjec;
