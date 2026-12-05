
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { login } from "../api/api";
import "./Account.css";

export default function Login() {
    const [email, setEmail] = useState("");
    const [haslo, setHaslo] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    async function submit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const u = await login(email, haslo);
            navigate(u.rola === "administrator" ? "/admin" : "/");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="account-page">
            <form className="account-card" onSubmit={submit}>
                <p className="section-label">WRÓĆ POD SCENĘ</p>
                <h1>Logowanie</h1>
                <p>Zaloguj się, aby dodawać recenzje i zdjęcia z koncertów.</p>

                {error && <div className="form-error" role="alert">{error}</div>}

                <label>
                    E-mail
                    <input
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                    />
                </label>

                <label>
                    Hasło
                    <div className="password-wrapper">
                        <input
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            required
                            value={haslo}
                            onChange={e => setHaslo(e.target.value)}
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Ukryj hasło" : "Pokaż hasło"}
                        >
                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                    </div>
                </label>

                <button className="primary-button" disabled={loading}>
                    {loading ? "Logowanie..." : "Zaloguj się"}
                </button>

                <p className="account-switch">
                    Nie masz konta? <Link to="/rejestracja">Zarejestruj się</Link>
                </p>
            </form>
        </main>
    );
}
