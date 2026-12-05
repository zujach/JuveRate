import {useEffect, useState} from "react";
import {getConcerts, getReviews} from "../api/api";
import "./Directory.css";

export default function Ranking() {
    const [rows, setRows] = useState([]);
    const [error, setError] = useState("");
    useEffect(() => {
        Promise.all([getConcerts(), getReviews()]).then(([concerts, reviews]) => {
            const m = new Map();
            reviews.forEach(r => {
                const c = concerts.find(x => x.id === r.koncertId);
                if (!c) return;
                const x = m.get(c.artysta) || {name: c.artysta, total: 0, count: 0};
                x.total += (r.ocenaWystepu + r.ocenaNaglosnienia + r.ocenaAtmosfery) / 3;
                x.count++;
                m.set(c.artysta, x);
            });
            setRows([...m.values()].sort((a, b) => b.total / b.count - a.total / a.count));
        }).catch(e => setError(e.message));
    }, []);
    return <main className="directory-page"><p className="section-label">GŁOS PUBLICZNOŚCI</p><h1>Ranking artystów</h1>
        <p className="directory-lead">Artyści oceniani przez uczestników koncertów JuveRate.</p>{error &&
            <p className="form-error">{error}</p>}
        <div className="ranking-list">{rows.map((r, i) => <article className="directory-card ranking-card" key={r.name}>
            <strong className="rank-number">{i + 1}</strong>
            <div><h2>{r.name}</h2><p>{r.count} opinii</p></div>
            <b>{(r.total / r.count).toFixed(2)} / 5</b></article>)}</div>
        {!error && !rows.length && <p>Ranking pojawi się po dodaniu recenzji.</p>}</main>
}
