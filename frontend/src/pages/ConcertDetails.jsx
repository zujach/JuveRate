import {useEffect, useState} from "react";
import {Link, useParams} from "react-router-dom";
import {Star, CalendarDays, Flag} from "lucide-react";
import {getConcert, getReviews, createReview, createReport, getMe, uploadReviewPhoto} from "../api/api";
import ReviewCard from "../components/ReviewCard";
import "./ConcertDetails.css";

function ConcertDetails() {
    const {id} = useParams();
    const [concert, setConcert] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [form, setForm] = useState({tresc: "", ocenaWystepu: 5, ocenaNaglosnienia: 5, ocenaAtmosfery: 5});
    const [reporting, setReporting] = useState(null);
    const [reason, setReason] = useState("spam");
    const [photo, setPhoto] = useState(null);

    async function load() {
        const [c, r] = await Promise.all([getConcert(id), getReviews(id)]);
        setConcert(c);
        setReviews(r);
    }

    useEffect(() => {
        load().catch(e => setError(e.message)).finally(() => setLoading(false));
        getMe().then(setUser).catch(() => setUser(null));
    }, [id]);

    async function submitReview(e) {
        e.preventDefault();
        setError("");
        setSuccess("");
        try {
            const created = await createReview({
                koncertId: Number(id), ...form,
                ocenaWystepu: Number(form.ocenaWystepu),
                ocenaNaglosnienia: Number(form.ocenaNaglosnienia),
                ocenaAtmosfery: Number(form.ocenaAtmosfery)
            });
            if (photo && created?.id) {
                await uploadReviewPhoto(created.id, photo);
            }
            setSuccess(photo ? "Opinia i zdjęcie zostały opublikowane." : "Opinia została opublikowana.");
            setPhoto(null);
            setForm({tresc: "", ocenaWystepu: 5, ocenaNaglosnienia: 5, ocenaAtmosfery: 5});
            await load();
        } catch (e) {
            setError(e.message);
        }
    }

    async function report(reviewId) {
        try {
            await createReport({recenzjaId: reviewId, powod: reason});
            setSuccess("Zgłoszenie wysłano do moderacji.");
            setReporting(null);
        } catch (e) {
            setError(e.message);
        }
    }

    if (loading) return <main className="concert-details-page"><p>Ładowanie koncertu...</p></main>;
    if (error && !concert) return <main className="concert-details-page"><h1>Nie znaleziono koncertu</h1><p>{error}</p>
    </main>;
    const average = concert.sredniaOcena;
    return <main className="concert-details-page">
        <section className="concert-details-header">
            <div className="concert-details-info"><p className="section-label">{concert.festiwal}</p>
                <h1>{concert.artysta}</h1><p className="concert-details-date"><CalendarDays
                    size={18}/>{concert.dataKoncertu} · {concert.godzina} · {concert.scena}, {concert.miasto}</p><p
                    className="concert-details-rating"><Star size={20}
                                                             fill="currentColor"/>{average == null ? "Brak ocen" : `${Number(average).toFixed(2)} / 5`} · {concert.liczbaRecenzji} opinii
                </p>{concert.opis && <p>{concert.opis}</p>}</div>
        </section>
        <section className="concert-details-reviews">
            <div className="section-heading">
                <div><p className="section-label">GŁOS UCZESTNIKÓW</p><h2>Opinie o koncercie</h2><p
                    className="section-description">Sprawdź, jak inni wspominają ten występ.</p></div>
                <span className="reviews-count">{reviews.length} opinii</span></div>
            {error && <p className="form-error">{error}</p>}{success &&
            <p className="form-success">{success}</p>}{user ?
            <form className="review-form" onSubmit={submitReview}><h3>Dodaj swoją opinię</h3><label>Ocena występu<select
                value={form.ocenaWystepu}
                onChange={e => setForm({...form, ocenaWystepu: e.target.value})}>{[5, 4, 3, 2, 1].map(n => <option
                key={n} value={n}>{n} / 5</option>)}</select></label><label>Ocena nagłośnienia<select
                value={form.ocenaNaglosnienia}
                onChange={e => setForm({...form, ocenaNaglosnienia: e.target.value})}>{[5, 4, 3, 2, 1].map(n => <option
                key={n} value={n}>{n} / 5</option>)}</select></label><label>Ocena atmosfery<select
                value={form.ocenaAtmosfery}
                onChange={e => setForm({...form, ocenaAtmosfery: e.target.value})}>{[5, 4, 3, 2, 1].map(n => <option
                key={n} value={n}>{n} / 5</option>)}</select></label><label>Zdjęcie z koncertu (JPG, PNG lub WEBP, maks.
                8 MB)<input type="file" accept="image/jpeg,image/png,image/webp"
                            onChange={e => setPhoto(e.target.files?.[0] || null)}/></label><label>Treść
                recenzji<textarea required minLength={1} maxLength={5000} rows={5} value={form.tresc}
                                  onChange={e => setForm({...form, tresc: e.target.value})}
                                  placeholder="Opowiedz, jak było pod sceną..."/></label>
                <button className="primary-button">Opublikuj opinię</button>
                <p className="admin-note">Zdjęcie jest opcjonalne. Możesz dodać plik JPG, PNG lub WEBP do 8 MB.</p>
            </form> :
            <div className="review-login-prompt">Chcesz dodać opinię? <Link to="/logowanie">Zaloguj się</Link> lub <Link
                to="/rejestracja">utwórz konto</Link>.</div>}{reviews.length ?
            <div className="review-grid">{reviews.map(r => <article key={r.id}><ReviewCard review={r}/>{user &&
                <button className="report-button" onClick={() => setReporting(r.id)}><Flag size={15}/> Zgłoś naruszenie
                </button>}{reporting === r.id &&
                <div className="report-inline"><label>Powód zgłoszenia<select value={reason}
                                                                              onChange={e => setReason(e.target.value)}>
                    <option value="spam">Spam</option>
                    <option value="wulgaryzmy">Wulgaryzmy</option>
                    <option value="Inne naruszenie">Inne naruszenie</option>
                </select></label>
                    <button onClick={() => report(r.id)}>Wyślij zgłoszenie</button>
                    <button className="secondary-button" onClick={() => setReporting(null)}>Anuluj</button>
                </div>}</article>)}</div> :
            <div className="no-concert-reviews"><h3>Brak opinii o tym koncercie</h3><p>Bądź pierwszy i podziel się
                swoimi wrażeniami!</p></div>}</section>
    </main>;
}

export default ConcertDetails;
