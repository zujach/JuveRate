package pk.wieik.web.api;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import pk.wieik.repository.CatalogRepository;

import java.io.*;
import java.sql.*;

@WebServlet("/api/artists")
public class ArtistsApiServlet extends ApiServlet {
    private final CatalogRepository repo = new CatalogRepository();

    protected void doGet(HttpServletRequest q, HttpServletResponse r) throws IOException {
        try {
            json(r, 200, repo.artists(q.getParameter("q")));
        } catch (SQLException e) {
            serverError(r, e, "GET artists", "Błąd bazy danych");
        }
    }
}
