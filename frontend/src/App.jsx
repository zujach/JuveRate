
import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Home from "./pages/Home";
import Concerts from "./pages/Concerts";
import Footer from "./components/Footer";
import ConcertDetails from "./pages/ConcertDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Admin from "./pages/Admin";
import Festivals from "./pages/Festivals";
import Ranking from "./pages/Ranking";
import Contact from "./pages/Contact";
import About from "./pages/About";
import Terms from "./pages/Terms";

function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    return null;
}

function App() {
    return (
        <BrowserRouter>
            <ScrollToTop />

            <div className="app">
                <Navbar />

                <div className="main-content">
                    <Routes>
                        <Route
                            path="/"
                            element={
                                <>
                                    <Hero />
                                    <Home />
                                </>
                            }
                        />

                        <Route
                            path="/koncerty"
                            element={<Concerts />}
                        />

                        <Route
                            path="/koncerty/:id"
                            element={<ConcertDetails />}
                        />

                        <Route
                            path="/logowanie"
                            element={<Login />}
                        />

                        <Route
                            path="/rejestracja"
                            element={<Register />}
                        />

                        <Route
                            path="/festiwale"
                            element={<Festivals />}
                        />

                        <Route
                            path="/ranking"
                            element={<Ranking />}
                        />

                        <Route
                            path="/kontakt"
                            element={<Contact />}
                        />

                        <Route
                            path="/o-nas"
                            element={<About />}
                        />

                        <Route
                            path="/regulamin"
                            element={<Terms />}
                        />

                        <Route
                            path="/admin/*"
                            element={<Admin />}
                        />

                        <Route
                            path="*"
                            element={
                                <main
                                    style={{
                                        padding: "80px 24px",
                                        textAlign: "center"
                                    }}
                                >
                                    <h1>Nie znaleziono strony</h1>
                                    <a href="/">Wróć na stronę główną</a>
                                </main>
                            }
                        />
                    </Routes>
                </div>

                <Footer />
            </div>
        </BrowserRouter>
    );
}

export default App;
