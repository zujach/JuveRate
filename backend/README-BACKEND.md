# JuveRate — backend Java + SQLite

Backend oparty na Java 17, Jakarta Servlet 6, Tomcat 10.1, Gson i SQLite.

## Co zostało przygotowane

- automatyczne tworzenie schematu SQLite przy starcie aplikacji;
- idempotentny import festiwali, scen, artystów i koncertów Juwenaliów 2026;
- demonstracyjne konto administratora i zwykłego użytkownika (hasła są przechowywane jako PBKDF2-HMAC-SHA256, nie tekst jawny);
- 3 przykładowe recenzje do demonstracji widoków i rankingu;
- role, sesje, blokowanie użytkowników i autoryzacja 401/403;
- endpointy administracyjne do użytkowników, festiwali, scen, artystów, statystyk i rankingu;
- upload zdjęć JPG/PNG/WEBP (maks. 8 MB), zapis plików poza katalogiem publicznym i obsługa metadanych w SQLite;
- kolejka zgłoszeń i moderacja recenzji.

## Konta demonstracyjne

| Rola | E-mail | Hasło |
|---|---|---|
| Administrator | `admin@juverate.local` | `JuveRateAdmin2026!` |
| Użytkownik | `uzytkownik@juverate.local` | `JuveRateUser2026!` |

To dane wyłącznie do lokalnego uruchomienia i prezentacji. Przed wdrożeniem publicznym zmień hasła i wyłącz automatyczne konta demo zmienną środowiskową `JUVERATE_DEMO_ACCOUNTS=false`.

## Baza danych

Przy pierwszym uruchomieniu `AppListener` tworzy bazę w:

`%CATALINA_BASE%/data/juverate/juverate.db` (Windows) lub `$CATALINA_BASE/data/juverate/juverate.db` (Linux/macOS).

Następnie uruchamia `schemat.sql`, import `juverate-juwenalia-2026.sql` oraz tworzy brakujące konta demonstracyjne. Import można uruchamiać wielokrotnie — używa kluczy unikalnych i `ON CONFLICT DO NOTHING`.

W katalogu `database/` znajduje się również gotowa baza `juverate-demo.db` z 2 kontami, 7 festiwalami, 12 scenami, 100 artystami, 129 koncertami i 3 recenzjami. Aby wskazać ją aplikacji, dodaj do opcji VM Tomcata:

`-Djuverate.db=C:\pełna\ścieżka\backend\database\juverate-demo.db`

Jeśli nie ustawisz tej opcji, backend użyje domyślnej lokalizacji w `CATALINA_BASE` i sam przygotuje bazę.

Zdjęcia są zapisywane do `CATALINA_BASE/data/juverate/uploads/` (lub analogicznie pod katalogiem domowym, gdy Tomcat nie udostępnia `catalina.base`).

## Budowanie i uruchamianie

Wymagane: JDK 17, Maven 3.9+, Tomcat 10.1.

W katalogu `backend`:

```bash
mvn clean package
```

Skopiuj `target/juverate.war` do `TOMCAT_HOME/webapps/`, uruchom Tomcata i sprawdź:

`http://localhost:8080/juverate/api/concerts`

Frontend Vite powinien działać z proxy `/api` do `http://localhost:8080/juverate`.

## Najważniejsze endpointy

### Publiczne
- `GET /api/concerts`, `GET /api/concerts/{id}`
- `GET /api/festivals`, `GET /api/scenes`, `GET /api/artists`
- `GET /api/reviews?concertId={id}`

### Konto i użytkownik
- `POST /api/auth/register` — JSON `{ "email": "...", "haslo": "..." }`
- `POST /api/auth/login` — ustawia sesję `JSESSIONID`
- `GET /api/auth/me`, `POST /api/auth/logout`
- `POST /api/reviews`, `PUT /api/reviews/{id}`, `DELETE /api/reviews/{id}`
- `POST /api/reports`
- `POST /api/photos` — multipart/form-data, pola `recenzjaId` i `file`
- `GET /api/photos?recenzjaId={id}`, `GET /api/photos/{id}`

### Administrator (wymaga zalogowania jako administrator)
- `GET /api/admin/users`
- `PUT /api/admin/users/{id}/block` — JSON `{ "zablokowany": true }`
- `POST /api/admin/festivals` — `{ "nazwa": "...", "rok": 2027, "miasto": "..." }`
- `POST /api/admin/scenes` — `{ "festiwalId": 1, "nazwa": "...", "miejsce": "..." }`
- `POST /api/admin/artists` — `{ "nazwa": "..." }`
- `GET /api/admin/stats`, `GET /api/admin/ranking`
- `GET /api/reports`, `PUT /api/reports/{id}`
- `POST /api/reviews/{id}/visibility`
- `DELETE /api/photos/{id}`
- `POST /api/concerts`, `PUT /api/concerts/{id}`, `DELETE /api/concerts/{id}`

Przykładowe żądania znajdują się w `api-tests.http`.
