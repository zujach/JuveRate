import {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import {getConcerts, getReviews} from "../api/api";
import ConcertCard from "../components/ConcertCard";
import ReviewCard from "../components/ReviewCard";
import "./Home.css";

function Home() {
    const [concerts, setConcerts] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [error, setError] = useState("");
    useEffect(() => {
        Promise.all([getConcerts(), getReviews()]).then(([c, r]) => {
            setConcerts(c.slice(0, 3));
            setReviews(r.slice(0, 3));
        }).catch(e => setError(e.message));
    }, []);
    return <main>
        <section className="featured-concerts" id="koncerty">
            <div className="section-heading">
                <div><p className="section-label">NIE PRZEGAP</p><h2>Polecane koncerty</h2><p
                    className="section-description">Sprawdź, co dzieje się na scenach i poznaj opinie innych.</p></div>
                <Link to="/koncerty" className="all-concerts-link">Zobacz wszystkie →</Link></div>
            {error && <p role="alert">{error}</p>}
            <div className="concert-grid">{concerts.map(c => <ConcertCard key={c.id} concert={c}/>)}</div>
            {!error && !concerts.length && <p>Brak koncertów w bazie.</p>}</section>
        <section className="featured-reviews" id="opinie">
            <div className="section-heading">
                <div><p className="section-label">GŁOS UCZESTNIKÓW</p><h2>Oni już byli pod sceną</h2><p
                    className="section-description">Poznaj wrażenia innych i sprawdź, co warto zobaczyć.</p></div>
            </div>
            <div className="review-grid">{reviews.map(r => <ReviewCard key={r.id} review={r}/>)}</div>
            {!reviews.length && <p>Nie ma jeszcze opublikowanych opinii.</p>}</section>
    </main>;
}

export default Home;
