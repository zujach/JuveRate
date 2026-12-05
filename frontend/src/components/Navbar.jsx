import {useEffect, useState} from "react";
import {Link, useNavigate, useLocation} from "react-router-dom";
import {getMe, logout} from "../api/api";
import logo from "../assets/logo.png";
import "./Navbar.css";

function Navbar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [user, setUser] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();
    useEffect(() => {
        getMe().then(setUser).catch(() => setUser(null));
    }, [location.pathname]);

    function closeMenu() {
        setIsMenuOpen(false);
    }

    async function signOut() {
        try {
            await logout();
        } finally {
            setUser(null);
            closeMenu();
            navigate("/");
        }
    }

    return <nav className="navbar"><Link to="/" className="logo" onClick={closeMenu}><img src={logo} alt="JuveRate"
                                                                                          className="logo-image"/></Link>
        <button type="button" className="menu-toggle" aria-label={isMenuOpen ? "Zamknij menu" : "Otwórz menu"}
                aria-expanded={isMenuOpen} aria-controls="navbar-menu" onClick={() => setIsMenuOpen(v => !v)}><span
            aria-hidden="true">{isMenuOpen ? "×" : "☰"}</span></button>
        <div id="navbar-menu" className={`navbar-menu${isMenuOpen ? " is-open" : ""}`}>
            <div className="nav-links"><Link to="/koncerty" onClick={closeMenu}>Koncerty</Link><Link to="/festiwale"
                                                                                                     onClick={closeMenu}>Festiwale</Link><Link
                to="/ranking" onClick={closeMenu}>Ranking</Link>{user?.rola === "administrator" &&
                <Link to="/admin" onClick={closeMenu}>Panel admina</Link>}</div>
            {user ? <div className="nav-links"><span className="nav-user">{user.email}</span>
                <button className="login-button" onClick={signOut}>Wyloguj</button>
            </div> : <Link to="/logowanie" className="login-button" onClick={closeMenu}>Zaloguj się</Link>}</div>
    </nav>;
}

export default Navbar;
