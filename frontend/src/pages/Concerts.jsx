import {useEffect, useRef, useState} from "react";
import {useSearchParams} from "react-router-dom";
import {Search} from "lucide-react";
import {getConcerts, getFestivals} from "../api/api";
import ConcertCard from "../components/ConcertCard";
import "./Concerts.css";

const PAGE_SIZE = 12;

export default function Concerts() {
    const [params, setParams] = useSearchParams();
    const [concerts, setConcerts] = useState([]);
    const [festivals, setFestivals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const listHeading = useRef(null);

    const searchQuery = params.get("search") ?? "";
    const selectedFestival = params.get("festivalId") ?? "";

    useEffect(() => {
        let active = true;

        Promise.all([getConcerts(), getFestivals()])
            .then(([concertData, festivalData]) => {
                if (!active) return;
                setConcerts(concertData);
                setFestivals(festivalData);
            })
            .catch(e => {
                if (active) setError(e.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
    }, []);

    const query = searchQuery.trim().toLocaleLowerCase("pl-PL");
    const festival = festivals.find(item => String(item.id) === selectedFestival);

    const filtered = concerts.filter(concert => {
        const matchesSearch = !query || [concert.artysta, concert.festiwal, concert.miasto]
            .some(value => String(value ?? "").toLocaleLowerCase("pl-PL").includes(query));

        const matchesFestival = !selectedFestival || (
            concert.festiwalId != null
                ? String(concert.festiwalId) === selectedFestival
                : festival
                && concert.festiwal === festival.nazwa
                && concert.rok === festival.rok
                && concert.miasto === festival.miasto
        );

        return matchesSearch && matchesFestival;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const requestedPage = Number(params.get("page") ?? "1");
    const page = Number.isSafeInteger(requestedPage)
        ? Math.min(totalPages, Math.max(1, requestedPage))
        : 1;

    const start = (page - 1) * PAGE_SIZE;
    const visibleConcerts = filtered.slice(start, start + PAGE_SIZE);

    function changeFilter(name, value) {
        const next = new URLSearchParams(params);
        if (value) next.set(name, value);
        else next.delete(name);

        next.delete("page");
        setParams(next, {replace: name === "search"});
    }

    function changePage(nextPage) {
        if (nextPage < 1 || nextPage > totalPages) return;

        const next = new URLSearchParams(params);
        if (nextPage === 1) next.delete("page");
        else next.set("page", String(nextPage));

        setParams(next);
        listHeading.current?.focus();
    }

    return (
        <main className="concerts-page">
            <section className="concerts-header">
                <p className="section-label">ODKRYWAJ MUZYKĘ</p>
                <h1>Wszystkie koncerty</h1>
                <p>Znajdź swoich ulubionych artystów, sprawdź oceny i poznaj opinie uczestników.</p>

                <div className="concerts-search">
                    <Search size={21} aria-hidden="true" />
                    <input
                        type="search"
                        aria-label="Wyszukaj koncert"
                        placeholder="Wyszukaj artystę, festiwal lub miasto..."
                        value={searchQuery}
                        onChange={event => changeFilter("search", event.target.value)}
                    />
                </div>

                <div className="festival-filter">
                    <label htmlFor="festival-select">Filtruj według festiwalu:</label>
                    <select
                        id="festival-select"
                        value={selectedFestival}
                        onChange={event => changeFilter("festivalId", event.target.value)}
                    >
                        <option value="">Wszystkie festiwale</option>
                        {festivals.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.nazwa} ({item.rok})
                            </option>
                        ))}
                    </select>
                </div>
            </section>

            <section className="concerts-list">
                <div className="concerts-list-heading">
                    <h2 ref={listHeading} tabIndex={-1}>Odkryj wydarzenia</h2>

                    {!loading && !error && (
                        <span aria-live="polite">
                            {filtered.length
                                ? `${start + 1}–${start + visibleConcerts.length} z ${filtered.length}`
                                : "Brak wyników"}
                        </span>
                    )}
                </div>

                {loading && <p>Ładowanie koncertów...</p>}
                {error && <p role="alert">Błąd: {error}</p>}

                {!loading && !error && (
                    visibleConcerts.length ? (
                        <>
                            <div className="concert-grid">
                                {visibleConcerts.map(concert => (
                                    <ConcertCard key={concert.id} concert={concert} />
                                ))}
                            </div>

                            {totalPages > 1 && (
                                <nav className="concert-pagination" aria-label="Strony koncertów">
                                    <button
                                        type="button"
                                        disabled={page === 1}
                                        onClick={() => changePage(page - 1)}
                                    >
                                        ← Poprzednia
                                    </button>

                                    <span aria-live="polite">Strona {page} z {totalPages}</span>

                                    <button
                                        type="button"
                                        disabled={page === totalPages}
                                        onClick={() => changePage(page + 1)}
                                    >
                                        Następna →
                                    </button>
                                </nav>
                            )}
                        </>
                    ) : (
                        <div className="no-concerts">
                            <h3>Nie znaleziono koncertów</h3>
                            <p>Spróbuj zmienić wyszukiwaną frazę lub wybrać inny festiwal.</p>
                        </div>
                    )
                )}
            </section>
        </main>
    );
}