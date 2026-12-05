package pk.wieik.web.api;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import pk.wieik.repository.CatalogRepository;

import java.io.*;
import java.sql.*;

@WebServlet("/api/scenes")
public class ScenesApiServlet extends ApiServlet {
    private final CatalogRepository repo = new CatalogRepository();

    protected void doGet(HttpServletRequest q, HttpServletResponse r) throws IOException {
        try {
            String v = q.getParameter("festivalId");
            Integer id = v == null || v.isBlank() ? null : Integer.valueOf(v);
            json(r, 200, repo.scenes(id));
        } catch (NumberFormatException e) {
            error(r, 400, "Nieprawidłowy festivalId");
        } catch (SQLException e) {
            serverError(r, e, "GET scenes", "Błąd bazy danych");
        }
    }
}
