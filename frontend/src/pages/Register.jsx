import {useState} from "react";
import {Link, useNavigate} from "react-router-dom";
import {Eye, EyeOff} from "lucide-react";
import {register} from "../api/api";
import "./Account.css";

export default function Register() {
    const [email, setEmail] = useState("");
    const [haslo, setHaslo] = useState("");
    const [repeat, setRepeat] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showRepeat, setShowRepeat] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    async function submit(e) {
        e.preventDefault();
        setError("");

        if (haslo.length < 8) {
            setError("Hasło powinno mieć co najmniej 8 znaków.");
            return;
        }

        if (haslo !== repeat) {
            setError("Hasła nie są takie same.");
            return;
        }

        setLoading(true);

        try {
            await register(email, haslo);
            navigate("/logowanie", {state: {registered: true}});
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="account-page">
            <form className="account-card" onSubmit={submit}>
                <p className="section-label">DOŁĄCZ DO SPOŁECZNOŚCI</p>
                <h1>Rejestracja</h1>
                <p>Podziel się wrażeniami z juwenaliów.</p>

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
                            autoComplete="new-password"
                            minLength={8}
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
                            {showPassword ? <EyeOff size={20}/> : <Eye size={20}/>}
                        </button>
                    </div>
                </label>

                <label>
                    Powtórz hasło
                    <div className="password-wrapper">
                        <input
                            type={showRepeat ? "text" : "password"}
                            autoComplete="new-password"
                            required
                            value={repeat}
                            onChange={e => setRepeat(e.target.value)}
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() => setShowRepeat(!showRepeat)}
                            aria-label={showRepeat ? "Ukryj hasło" : "Pokaż hasło"}
                        >
                            {showRepeat ? <EyeOff size={20}/> : <Eye size={20}/>}
                        </button>
                    </div>
                </label>

                <button className="primary-button" disabled={loading}>
                    {loading ? "Tworzenie konta..." : "Utwórz konto"}
                </button>

                <p className="account-switch">
                    Masz już konto? <Link to="/logowanie">Zaloguj się</Link>
                </p>
            </form>
        </main>
    );
}
