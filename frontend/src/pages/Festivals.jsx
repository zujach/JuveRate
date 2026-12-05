import {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import {getFestivals} from "../api/api";
import "./Directory.css";

export default function Festivals() {
    const [items, setItems] = useState([]);
    const [error, setError] = useState("");
    useEffect(() => {
        getFestivals().then(setItems).catch(e => setError(e.message));
    }, []);
    return <main className="directory-page"><p className="section-label">KALENDARZ JUWENALIÓW</p><h1>Festiwale</h1><p
        className="directory-lead">Odkrywaj wydarzenia, uczelnie i miasta, w których grają Twoi ulubieni
        artyści.</p>{error && <p className="form-error">{error}</p>}
        <div className="directory-grid">{items.map(f => <article className="directory-card" key={f.id}>
            <span>{f.rok}</span><h2>{f.nazwa}</h2><p>{f.miasto}</p><Link to={`/koncerty?festivalId=${f.id}`}>Zobacz
            koncerty →</Link></article>)}</div>
        {!error && !items.length && <p>Brak festiwali w bazie.</p>}</main>
}
