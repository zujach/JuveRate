package pk.wieik.web.api;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import pk.wieik.repository.CatalogRepository;

import java.io.*;
import java.sql.*;

@WebServlet("/api/festivals")
public class FestivalsApiServlet extends ApiServlet {
    private final CatalogRepository repo = new CatalogRepository();

    protected void doGet(HttpServletRequest q, HttpServletResponse r) throws IOException {
        try {
            String y = q.getParameter("year");
            Integer year = y == null || y.isBlank() ? null : Integer.valueOf(y);
            json(r, 200, repo.festivals(q.getParameter("city"), year));
        } catch (NumberFormatException e) {
            error(r, 400, "Nieprawidłowy rok");
        } catch (SQLException e) {
            serverError(r, e, "GET festivals", "Błąd bazy danych");
        }
    }
}
