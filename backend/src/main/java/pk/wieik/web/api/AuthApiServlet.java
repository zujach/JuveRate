package pk.wieik.web.api;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import pk.wieik.repository.UserRepository;

import java.io.*;
import java.sql.*;
import java.util.*;

@WebServlet("/api/auth/*")
public class AuthApiServlet extends ApiServlet {
    private final UserRepository users = new UserRepository();

    protected void doGet(HttpServletRequest q, HttpServletResponse r) throws IOException {
        String p = q.getPathInfo();
        if (p == null || p.equals("/") || p.equals("/me")) {
            if (!requireLogin(q, r)) return;
            HttpSession s = q.getSession(false);
            json(r, 200, Map.of("id", s.getAttribute("userId"), "email", s.getAttribute("email"), "rola", s.getAttribute("rola")));
            return;
        }
        error(r, 404, "Nieznany endpoint");
    }

    protected void doPost(HttpServletRequest q, HttpServletResponse r) throws IOException {
        String p = q.getPathInfo();
        if ("/logout".equals(p)) {
            HttpSession s = q.getSession(false);
            if (s != null) s.invalidate();
            json(r, 200, Map.of("message", "Wylogowano"));
            return;
        }
        if ("/login".equals(p)) {
            login(q, r);
            return;
        }
        if ("/register".equals(p)) {
            register(q, r);
            return;
        }
        error(r, 404, "Nieznany endpoint");
    }


    private void login(HttpServletRequest q, HttpServletResponse r) throws IOException {
        try {
            JsonObject b = body(q);
            String email = str(b, "email", true);
            String pass = rawString(b, "haslo", true);

            var result = users.authenticateForApi(email, pass);

            if (result.isEmpty()) {
                error(r, 401, "Nieprawidłowy e-mail lub hasło");
                return;
            }

            if (result.get().zablokowany()) {
                error(r, 403, "Twoje konto zostało zablokowane. Skontaktuj się z administratorem.");
                return;
            }

            var u = result.get().user();

            HttpSession old = q.getSession(false);
            if (old != null) old.invalidate();

            HttpSession s = q.getSession(true);
            s.setAttribute("userId", u.id());
            s.setAttribute("email", u.email());
            s.setAttribute("rola", u.rola());
            s.setMaxInactiveInterval(20 * 60);

            json(r, 200, Map.of(
                    "id", u.id(),
                    "email", u.email(),
                    "rola", u.rola()
            ));

        } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
            error(r, 400, "Nieprawidłowe dane logowania");
        } catch (SQLException e) {
            serverError(r, e, "API login", "Błąd bazy danych");
        }
    }


    private void register(HttpServletRequest q, HttpServletResponse r) throws IOException {
        try {
            JsonObject b = body(q);
            String email = str(b, "email", true), pass = rawString(b, "haslo", true);
            users.createUser(email, pass, "uzytkownik");
            json(r, 201, Map.of("message", "Utworzono konto"));
        } catch (IllegalArgumentException | com.google.gson.JsonParseException e) {
            error(r, 400, e.getMessage() == null ? "Nieprawidłowe dane" : e.getMessage());
        } catch (SQLException e) {
            String m = String.valueOf(e.getMessage()).toLowerCase(Locale.ROOT);
            if (m.contains("unique")) error(r, 409, "Konto z takim adresem e-mail już istnieje");
            else serverError(r, e, "API register", "Błąd bazy danych");
        }
    }
}
