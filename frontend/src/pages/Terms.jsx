
import { FileText, ShieldCheck, Users, AlertCircle } from "lucide-react";
import "./InfoPages.css";

export default function Terms() {
    return (
        <main className="info-page">
            <section className="info-hero">
                <span className="info-eyebrow">WAŻNE INFORMACJE</span>
                <h1>Regulamin <span>serwisu</span></h1>
                <p>
                    Zasady korzystania z platformy JuveRate.
                    Prosimy o zapoznanie się z poniższymi informacjami.
                </p>
            </section>

            <section className="terms-container">
                <div className="terms-updated">
                    <FileText size={18} />
                    <span>Wersja demonstracyjna – 7 grudnia 2026 r.</span>
                </div>

                <article className="terms-section">
                    <div className="terms-heading">
                        <ShieldCheck />
                        <h2>§1. Postanowienia ogólne</h2>
                    </div>
                    <p>
                        1. Niniejszy regulamin określa zasady korzystania
                        z serwisu internetowego JuveRate.
                    </p>
                    <p>
                        2. Serwis JuveRate umożliwia użytkownikom przeglądanie
                        informacji o koncertach i festiwalach oraz dodawanie
                        recenzji wydarzeń muzycznych.
                    </p>
                    <p>
                        3. Korzystanie z funkcji wymagających konta oznacza
                        konieczność rejestracji i zalogowania.
                    </p>
                </article>

                <article className="terms-section">
                    <div className="terms-heading">
                        <Users />
                        <h2>§2. Konto użytkownika</h2>
                    </div>
                    <p>
                        1. Użytkownik zobowiązuje się do podawania prawdziwych
                        danych podczas rejestracji.
                    </p>
                    <p>
                        2. Użytkownik odpowiada za bezpieczeństwo swojego hasła
                        i nie powinien udostępniać danych logowania innym osobom.
                    </p>
                    <p>
                        3. Administrator może zablokować konto w przypadku
                        naruszenia zasad korzystania z serwisu.
                    </p>
                </article>

                <article className="terms-section">
                    <div className="terms-heading">
                        <FileText />
                        <h2>§3. Recenzje i treści użytkowników</h2>
                    </div>
                    <p>
                        1. Użytkownicy mogą publikować opinie dotyczące koncertów
                        i wydarzeń muzycznych.
                    </p>
                    <p>
                        2. Publikowane treści powinny być zgodne z prawem,
                        kulturalne i związane z tematyką serwisu.
                    </p>
                    <p>
                        3. Zabronione jest publikowanie treści obraźliwych,
                        spamerskich, naruszających prawa innych osób
                        lub zawierających bezprawne materiały.
                    </p>
                    <p>
                        4. Użytkownicy mogą zgłaszać recenzje, które ich zdaniem
                        naruszają regulamin.
                    </p>
                </article>

                <article className="terms-section">
                    <div className="terms-heading">
                        <AlertCircle />
                        <h2>§4. Moderacja i odpowiedzialność</h2>
                    </div>
                    <p>
                        1. Administratorzy serwisu mogą weryfikować zgłoszone
                        treści oraz podejmować działania moderacyjne.
                    </p>
                    <p>
                        2. Serwis nie gwarantuje pełnej zgodności wszystkich
                        informacji o wydarzeniach z ich aktualnym stanem.
                    </p>
                    <p>
                        3. Użytkownik ponosi odpowiedzialność za treści,
                        które publikuje w serwisie.
                    </p>
                </article>

                <article className="terms-section">
                    <div className="terms-heading">
                        <ShieldCheck />
                        <h2>§5. Dane osobowe i prywatność</h2>
                    </div>
                    <p>
                        1. Dane użytkowników są przetwarzane w celu obsługi kont
                        i zapewnienia funkcjonalności serwisu.
                    </p>
                    <p>
                        2. Dane logowania powinny być odpowiednio zabezpieczone.
                    </p>
                    <p>
                        3. Szczegółowe zasady przetwarzania danych powinny
                        zostać określone w odrębnej polityce prywatności.
                    </p>
                </article>

                <article className="terms-section">
                    <div className="terms-heading">
                        <FileText />
                        <h2>§6. Postanowienia końcowe</h2>
                    </div>
                    <p>
                        1. Korzystanie z serwisu oznacza zapoznanie się
                        z regulaminem.
                    </p>
                    <p>
                        2. Administrator zastrzega sobie możliwość aktualizacji
                        regulaminu.
                    </p>
                    <p>
                        3. W sprawach związanych z działaniem serwisu można
                        skontaktować się pod adresem kontakt@juverate.example.
                    </p>
                </article>

                <div className="terms-note">
                    <strong>Informacja:</strong> Powyższy tekst jest przykładowym
                    regulaminem na potrzeby projektu studenckiego. Nie stanowi
                    kompletnego dokumentu prawnego i wymaga weryfikacji przed
                    wykorzystaniem w rzeczywistym serwisie.
                </div>
            </section>
        </main>
    );
}
