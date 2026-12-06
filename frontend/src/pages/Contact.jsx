
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import "./InfoPages.css";

export default function Contact() {
    return (
        <main className="info-page">
            <section className="info-hero">
                <span className="info-eyebrow">
                    JESTEŚMY DO TWOJEJ DYSPOZYCJI
                </span>

                <h1>
                    Skontaktuj się <span>z nami</span>
                </h1>

                <p>
                    Masz pytanie, pomysł lub chcesz zgłosić problem?
                    Skontaktuj się z nami - chętnie pomożemy!
                </p>
            </section>

            <section className="contact-layout">
                <div className="contact-details">
                    <h2>Porozmawiajmy!</h2>

                    <p>
                        Zależy nam na Twojej opinii. Każda wiadomość pomaga nam
                        rozwijać JuveRate i tworzyć lepsze miejsce dla fanów muzyki.
                    </p>

                    <div className="contact-item">
                        <div className="contact-icon">
                            <Mail />
                        </div>
                        <div>
                            <h3>E-mail</h3>
                            <p>kontakt@juverate.example</p>
                        </div>
                    </div>

                    <div className="contact-item">
                        <div className="contact-icon">
                            <Phone />
                        </div>
                        <div>
                            <h3>Telefon</h3>
                            <p>+48 123 456 789</p>
                        </div>
                    </div>

                    <div className="contact-item">
                        <div className="contact-icon">
                            <MapPin />
                        </div>
                        <div>
                            <h3>Adres</h3>
                            <p>ul. Muzyczna 12, 30-001 Kraków</p>
                        </div>
                    </div>

                    <div className="contact-item">
                        <div className="contact-icon">
                            <Clock />
                        </div>
                        <div>
                            <h3>Godziny kontaktu</h3>
                            <p>Poniedziałek - piątek, 9:00–16:00</p>
                        </div>
                    </div>
                </div>

                <div className="contact-form">
                    <h2>JuveRate - jesteśmy dla Ciebie!</h2>

                    <p>
                        Tworzymy miejsce, w którym każdy fan muzyki
                        może dzielić się swoimi opiniami, odkrywać
                        nowe utwory i rozmawiać o swojej pasji.
                    </p>

                    <p>
                        Masz sugestię dotyczącą działania serwisu?
                        Znalazłeś błąd lub masz pomysł na nową funkcję?
                        Twoja opinia jest dla nas bardzo ważna.
                    </p>

                    <p>
                        Dziękujemy, że współtworzysz społeczność JuveRate!
                    </p>
                </div>
            </section>
        </main>
    );
}
