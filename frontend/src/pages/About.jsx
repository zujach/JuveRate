
import { Music2, Star, Users, Heart } from "lucide-react";
import "./InfoPages.css";

export default function About() {
    return (
        <main className="info-page">
            <section className="info-hero">
                <span className="info-eyebrow">POZNAJ JUVERATE</span>
                <h1>Muzyka łączy. <span>Opinie inspirują.</span></h1>
                <p>
                    Tworzymy przestrzeń dla wszystkich, którzy kochają koncerty,
                    festiwale i niezapomniane muzyczne emocje.

                </p>
            </section>

            <section className="about-intro">
                <div className="about-visual">
                    <div className="about-visual-icon">
                        <Music2 size={76} />
                    </div>
                    <span>LIVE THE MUSIC</span>
                </div>

                <div className="about-text">
                    <span className="info-eyebrow">NASZA HISTORIA</span>
                    <h2>Czym jest JuveRate?</h2>
                    <p>
                        JuveRate to platforma stworzona z myślą o miłośnikach
                        muzyki na żywo. Chcemy, aby każdy mógł dzielić się
                        swoimi doświadczeniami z koncertów i festiwali.
                    </p>
                    <p>
                        Dzięki opiniom innych użytkowników możesz odkrywać
                        wydarzenia, poznawać nowych artystów i sprawdzać,
                        które koncerty warto wpisać na swoją listę marzeń.
                    </p>
                    <p>
                        Wierzymy, że najlepsze muzyczne wspomnienia warto
                        zachować i dzielić się nimi z innymi.
                    </p>
                </div>
            </section>

            <section className="about-values">
                <div className="info-section-heading">
                    <span className="info-eyebrow">CO NAS NAPĘDZA?</span>
                    <h2>Nasze wartości</h2>
                </div>

                <div className="value-grid">
                    <article className="value-card">
                        <div className="value-icon"><Star /></div>
                        <h3>Szczere opinie</h3>
                        <p>
                            Stawiamy na autentyczne recenzje i doświadczenia
                            uczestników wydarzeń muzycznych.
                        </p>
                    </article>

                    <article className="value-card">
                        <div className="value-icon"><Users /></div>
                        <h3>Społeczność</h3>
                        <p>
                            Łączymy ludzi, których wspólną pasją są koncerty,
                            festiwale i muzyka.
                        </p>
                    </article>

                    <article className="value-card">
                        <div className="value-icon"><Heart /></div>
                        <h3>Miłość do muzyki</h3>
                        <p>
                            Inspirujemy do odkrywania nowych artystów
                            i przeżywania kolejnych muzycznych przygód.
                        </p>
                    </article>
                </div>
            </section>

            <section className="about-cta">
                <h2>Masz już swój ulubiony koncert?</h2>
                <p>Podziel się opinią i pomóż innym odkrywać muzyczne wydarzenia!</p>
            </section>
        </main>
    );
}
