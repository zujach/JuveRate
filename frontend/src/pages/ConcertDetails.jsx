import {useEffect, useState} from "react";
import {Link, useParams} from "react-router-dom";
import {CalendarDays, Flag, Pencil, Star} from "lucide-react";
import {
    createReport,
    createReview,
    getConcert,
    getMe,
    getReviews,
    updateReview,
    uploadReviewPhoto
} from "../api/api";
import ReviewCard from "../components/ReviewCard";
import ReviewPhotos from "../components/ReviewPhotos";
import "./ConcertDetails.css";

const ratings = [
    {field: "ocenaWystepu", label: "Ocena występu"},
    {field: "ocenaNaglosnienia", label: "Ocena nagłośnienia"},
    {field: "ocenaAtmosfery", label: "Ocena atmosfery"}
];

function ReviewEditor({review, saving, onSave, onCancel}) {
    const [photoName, setPhotoName] = useState("");

    function submit(event) {
        event.preventDefault();

        const fields = new FormData(event.currentTarget);
        const data = {tresc: fields.get("tresc").trim()};

        for (const {field} of ratings) {
            data[field] = Number(fields.get(field));
        }

        const file = fields.get("photo");
        onSave(data, file?.size ? file : null, review);
    }

    return (
        <form className="review-form" onSubmit={submit}>
            <h3>{review ? "Edytuj swoją opinię" : "Dodaj swoją opinię"}</h3>

            {ratings.map(({field, label}) => (
                <label key={field}>
                    {label}
                    <select name={field} defaultValue={review?.[field] ?? 5} disabled={saving}>
                        {[5, 4, 3, 2, 1].map(value => (
                            <option key={value} value={value}>{value} / 5</option>
                        ))}
                    </select>
                </label>
            ))}

            <label className="review-editor-wide">
                Treść recenzji
                <textarea
                    name="tresc"
                    rows={5}
                    maxLength={5000}
                    required
                    disabled={saving}
                    defaultValue={review?.tresc ?? ""}
                    placeholder="Opowiedz, jak było pod sceną..."
                />
            </label>

            {review?.widoczna !== false && (
                <label className="review-editor-wide review-photo-picker">
                    <input
                        type="file"
                        name="photo"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={saving}
                        onChange={event => setPhotoName(event.target.files?.[0]?.name ?? "")}
                    />
                    <span className="review-photo-button">
                        {photoName ? "Zmień wybrane zdjęcie" : "Dodaj zdjęcie"}
                    </span>
                    <small>{photoName || "Opcjonalnie · JPG, PNG lub WebP do 8 MB"}</small>
                </label>
            )}

            <div className="review-editor-actions">
                <button type="submit" className="primary-button" disabled={saving}>
                    {saving ? "Zapisywanie..." : review ? "Zapisz zmiany" : "Opublikuj opinię"}
                </button>
                {onCancel && (
                    <button type="button" className="report-button" disabled={saving} onClick={onCancel}>
                        Anuluj
                    </button>
                )}
            </div>
        </form>
    );
}

function ConcertDetailsContent({id}) {
    const [concert, setConcert] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [photoRevision, setPhotoRevision] = useState(0);
    const [reporting, setReporting] = useState(null);
    const [reason, setReason] = useState("spam");
    const [sendingReport, setSendingReport] = useState(false);

    useEffect(() => {
        let active = true;

        getMe().catch(() => null).then(async currentUser => {
            const [concertData, reviewData] = await Promise.all([
                getConcert(id),
                getReviews(id, false, Boolean(currentUser))
            ]);

            if (!active) return;
            setUser(currentUser);
            setConcert(concertData);
            setReviews(reviewData);
        }).catch(e => {
            if (active) setError(e.message);
        }).finally(() => {
            if (active) setLoading(false);
        });

        return () => { active = false; };
    }, [id]);

    const myReview = user ? reviews.find(review => review.uzytkownikId === user.id) : null;
    const visibleReviews = reviews.filter(review => review.widoczna !== false);

    async function saveReview(data, file, review) {
        if (saving) return;
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            let reviewId;

            if (review) {
                await updateReview(review.id, data);
                reviewId = review.id;
            } else {
                const created = await createReview({koncertId: Number(id), ...data});
                reviewId = created.id;
            }

            const saved = review ? {...review, ...data} : {
                ...data,
                id: reviewId,
                uzytkownikId: user.id,
                email: user.email,
                widoczna: true,
                utworzono: new Date().toISOString()
            };

            setReviews(current => review
                ? current.map(item => item.id === reviewId ? saved : item)
                : [saved, ...current]);

            let message = "";
            if (file) {
                try {
                    await uploadReviewPhoto(reviewId, file);
                    setPhotoRevision(current => current + 1);
                } catch (e) {
                    message = `Opinia została zapisana. Otwórz edycję, aby ponowić dodanie zdjęcia. ${e.message}`;
                }
            }

            setEditing(false);
            setSuccess(review ? "Zapisano zmiany opinii." : "Opinia została opublikowana.");

            try {
                const [concertData, reviewData] = await Promise.all([
                    getConcert(id),
                    getReviews(id, false, true)
                ]);
                setConcert(concertData);
                setReviews(reviewData);
            } catch {
                message = [message, "Odśwież stronę, aby wczytać aktualne oceny."]
                    .filter(Boolean)
                    .join(" ");
            }

            setError(message);
        } catch (e) {
            setError(e.message);
        } finally {
            setSaving(false);
        }
    }

    async function reportReview(review) {
        if (!user || review.uzytkownikId === user.id || sendingReport) return;
        setSendingReport(true);
        setError("");
        setSuccess("");

        try {
            await createReport({recenzjaId: review.id, powod: reason});
            setSuccess("Zgłoszenie wysłano do moderacji.");
            setReporting(null);
        } catch (e) {
            setError(e.message);
        } finally {
            setSendingReport(false);
        }
    }

    if (loading) {
        return <main className="concert-details-page"><p>Ładowanie koncertu...</p></main>;
    }

    if (!concert) {
        return (
            <main className="concert-details-page">
                <h1>Nie udało się wczytać koncertu</h1>
                <p role="alert">{error}</p>
                <Link to="/koncerty">Wróć do koncertów</Link>
            </main>
        );
    }

    return (
        <main className="concert-details-page">
            <section className="concert-details-header">
                <div className="concert-details-info">
                    <p className="section-label">{concert.festiwal}</p>
                    <h1>{concert.artysta}</h1>
                    <p className="concert-details-date">
                        <CalendarDays size={18}/>
                        {concert.dataKoncertu} · {concert.godzina} · {concert.scena}, {concert.miasto}
                    </p>
                    <p className="concert-details-rating">
                        <Star size={20} fill="currentColor"/>
                        {concert.sredniaOcena == null
                            ? "Brak ocen"
                            : `${Number(concert.sredniaOcena).toFixed(2)} / 5`}
                        {" · "}{concert.liczbaRecenzji} opinii
                    </p>
                    {concert.opis && <p>{concert.opis}</p>}
                </div>
            </section>

            <section className="concert-details-reviews">
                <div className="section-heading">
                    <div>
                        <p className="section-label">GŁOS UCZESTNIKÓW</p>
                        <h2>Opinie o koncercie</h2>
                    </div>
                    <span className="reviews-count">{visibleReviews.length} opinii</span>
                </div>

                {error && <p className="form-error" role="alert">{error}</p>}
                {success && <p className="form-success" role="status">{success}</p>}

                {!user && (
                    <div className="review-login-prompt">
                        Chcesz dodać opinię? <Link to="/logowanie">Zaloguj się</Link>
                        {" lub "}<Link to="/rejestracja">utwórz konto</Link>.
                    </div>
                )}

                {user && !myReview && <ReviewEditor saving={saving} onSave={saveReview} />}

                <div className="review-grid">
                    {reviews.map(review => {
                        const own = myReview?.id === review.id;
                        const canReport = Boolean(user) && !own && review.widoczna !== false;

                        return (
                            <ReviewCard key={review.id} review={review}>
                                {own && review.widoczna === false && (
                                    <p>Twoja opinia jest ukryta przez moderację.</p>
                                )}

                                <ReviewPhotos
                                    reviewId={review.id}
                                    revision={own ? photoRevision : 0}
                                    canDelete={own && editing}
                                />

                                {own && !editing && (
                                    <button
                                        type="button"
                                        className="report-button"
                                        onClick={() => setEditing(true)}
                                    >
                                        <Pencil size={15}/> Edytuj opinię
                                    </button>
                                )}

                                {own && editing && (
                                    <ReviewEditor
                                        review={review}
                                        saving={saving}
                                        onSave={saveReview}
                                        onCancel={() => setEditing(false)}
                                    />
                                )}

                                {canReport && reporting !== review.id && (
                                    <button
                                        type="button"
                                        className="report-button"
                                        disabled={sendingReport}
                                        onClick={() => {
                                            setReason("spam");
                                            setReporting(review.id);
                                        }}
                                    >
                                        <Flag size={15}/> Zgłoś naruszenie
                                    </button>
                                )}

                                {canReport && reporting === review.id && (
                                    <div className="report-inline">
                                        <label>
                                            Powód zgłoszenia
                                            <select
                                                value={reason}
                                                disabled={sendingReport}
                                                onChange={event => setReason(event.target.value)}
                                            >
                                                <option value="spam">Spam</option>
                                                <option value="wulgaryzmy">Wulgaryzmy</option>
                                                <option value="Inne naruszenie">Inne naruszenie</option>
                                            </select>
                                        </label>
                                        <button
                                            type="button"
                                            disabled={sendingReport}
                                            onClick={() => reportReview(review)}
                                        >
                                            Wyślij zgłoszenie
                                        </button>
                                        <button
                                            type="button"
                                            disabled={sendingReport}
                                            className="secondary-button"
                                            onClick={() => setReporting(null)}
                                        >
                                            Anuluj
                                        </button>
                                    </div>
                                )}
                            </ReviewCard>
                        );
                    })}
                </div>

                {!reviews.length && (
                    <div className="no-concert-reviews"><h3>Brak opinii o tym koncercie</h3></div>
                )}
            </section>
        </main>
    );
}

export default function ConcertDetails() {
    const {id} = useParams();
    return <ConcertDetailsContent key={id} id={id} />;
}