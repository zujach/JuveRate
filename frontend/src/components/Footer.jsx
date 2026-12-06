
import { Link } from "react-router-dom";
import "./Footer.css";

function Footer() {
    return (
        <footer className="footer">
            <div className="footer-content">
                <div className="footer-brand">
                    <h2>JuveRate</h2>
                    <p>
                        Twoje wspomnienia. Twoje opinie.
                        <br />
                        Wszystko, co dzieje się pod sceną.
                    </p>
                </div>

                <div className="footer-links">
                    <h3>Odkrywaj</h3>
                    <Link to="/festiwale">Festiwale</Link>
                    <Link to="/koncerty">Koncerty</Link>
                    <Link to="/ranking">Ranking</Link>
                </div>

                <div className="footer-links">
                    <h3>JuveRate</h3>
                    <Link to="/o-nas">O nas</Link>
                    <Link to="/kontakt">Kontakt</Link>
                    <Link to="/regulamin">Regulamin</Link>
                </div>
            </div>

            <div className="footer-bottom">
                <p>© 2026 JuveRate. Wszystkie prawa zastrzeżone.</p>
                <p>Tworzone z pasji do muzyki.</p>
            </div>
        </footer>
    );
}

export default Footer;
