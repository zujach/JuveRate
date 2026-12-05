import {useEffect, useState} from "react";
import {useSearchParams} from "react-router-dom";
import {Search} from "lucide-react";
import {getConcerts, getFestivals} from "../api/api";
import ConcertCard from "../components/ConcertCard";
import "./Concerts.css";

function Concerts() {
    const [params] = useSearchParams();
    const [searchQuery, setSearchQuery] = useState(params.get("search") || "");
    const [selectedFestival, setSelectedFestival] = useState(params.get("festivalId") || "");
    const [concerts, setConcerts] = useState([]);
    const [festivals, setFestivals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
        Promise.all([getConcerts(), getFestivals()]).then(([c, f]) => {
            setConcerts(c);
            setFestivals(f);
        }).catch(e => setError(e.message)).finally(() => setLoading(false));
    }, []);
    const filtered = concerts.filter(c => {
        const q = searchQuery.toLocaleLowerCase();
        return (!q || [c.artysta, c.festiwal, c.miasto].some(v => String(v || "").toLocaleLowerCase().includes(q))) && (!selectedFestival || String(c.festiwalId || "") === selectedFestival || String(c.festiwal || "") === festivals.find(f => String(f.id) === selectedFestival)?.nazwa);
    });
    return <main className="concerts-page">
        <section className="concerts-header"><p className="section-label">ODKRYWAJ MUZYKĘ</p><h1>Wszystkie koncerty</h1>
            <p>Znajdź swoich ulubionych artystów, sprawdź oceny i poznaj opinie uczestników.</p>
            <div className="concerts-search"><Search size={21}/><input type="text"
                                                                       placeholder="Wyszukaj artystę, festiwal lub miasto..."
                                                                       value={searchQuery}
                                                                       onChange={e => setSearchQuery(e.target.value)}/>
            </div>
            <div className="festival-filter"><label htmlFor="festival-select">Filtruj według festiwalu:</label><select
                id="festival-select" value={selectedFestival} onChange={e => setSelectedFestival(e.target.value)}>
                <option value="">Wszystkie festiwale</option>
                {festivals.map(f => <option key={f.id} value={f.id}>{f.nazwa} ({f.rok})</option>)}</select></div>
        </section>
        <section className="concerts-list">
            <div className="concerts-list-heading"><h2>Odkryj wydarzenia</h2><span>{filtered.length} koncertów</span>
            </div>
            {loading ? <p>Ładowanie koncertów...</p> : error ? <p role="alert">Błąd: {error}</p> : filtered.length ?
                <div className="concert-grid">{filtered.map(c => <ConcertCard key={c.id} concert={c}/>)}</div> :
                <div className="no-concerts"><h3>Nie znaleziono koncertów</h3><p>Spróbuj wpisać inną nazwę artysty,
                    festiwalu lub miasta.</p></div>}</section>
    </main>;
}

export default Concerts;
