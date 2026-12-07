
import {useEffect, useState} from "react";
import {Link, Navigate, Route, Routes, useLocation, useNavigate} from "react-router-dom";
import {
    LayoutDashboard,
    Flag,
    CalendarDays,
    Database,
    Users,
    ChartNoAxesCombined,
    LogOut,
    Trash2,
    Eye,
    EyeOff,
    Plus,
    Pencil,
    Search,
    ChevronDown
} from "lucide-react";
import {
    getMe,
    logout,
    getConcerts,
    getReviews,
    getReports,
    updateReport,
    deleteReview,
    setReviewVisibility,
    getArtists,
    getFestivals,
    getScenes,
    createConcert,
    deleteConcert,
    getAdminUsers,
    setUserBlocked,
    createFestival,
    createScene,
    createArtist,
    updateArtist,
    deleteArtist,
    updateFestival,
    deleteFestival,
    updateScene,
    deleteScene,
    updateConcert,
    getAdminStats,
    getAdminRanking,
    uploadConcertCover
} from "../api/api";
import "./Admin.css";

/* -------------------------------------------------------
   WSPÓLNE OKNO EDYCJI
------------------------------------------------------- */

function EditModal({title, fields, initialValues, onClose, onSave}) {
    const [values, setValues] = useState(initialValues);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setSaving(true);
        setError("");

        try {
            await onSave(values);
            onClose();
        } catch (err) {
            setError(err.message || "Nie udało się zapisać zmian.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div
            className="admin-modal-backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !saving) {
                    onClose();
                }
            }}
        >
            <section
                className="admin-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="admin-modal-title"
            >
                <div className="admin-modal-header">
                    <div>
                        <span className="admin-modal-kicker">
                            JUVERATE · PANEL ADMINISTRATORA
                        </span>
                        <h2 id="admin-modal-title">{title}</h2>
                    </div>

                    <button
                        type="button"
                        className="admin-modal-close"
                        onClick={onClose}
                        disabled={saving}
                        aria-label="Zamknij"
                    >
                        ×
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="admin-modal-fields">
                        {fields.map((field) => (
                            <label key={field.name}>
                                <span>{field.label}</span>

                                {field.type === "select" ? (
                                    <select
                                        required={field.required !== false}
                                        value={values[field.name] ?? ""}
                                        onChange={(e) =>
                                            setValues(current => ({
                                                ...current,
                                                [field.name]: e.target.value
                                            }))
                                        }
                                    >
                                        <option value="">
                                            Wybierz...
                                        </option>

                                        {(field.options || []).map(option => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                ) : field.type === "textarea" ? (
                                    <textarea
                                        rows={4}
                                        required={field.required === true}
                                        value={values[field.name] ?? ""}
                                        onChange={(e) =>
                                            setValues(current => ({
                                                ...current,
                                                [field.name]: e.target.value
                                            }))
                                        }
                                    />
                                ) : (
                                    <input
                                        type={field.type || "text"}
                                        required={field.required !== false}
                                        min={field.min}
                                        max={field.max}
                                        value={values[field.name] ?? ""}
                                        onChange={(e) =>
                                            setValues(current => ({
                                                ...current,
                                                [field.name]: e.target.value
                                            }))
                                        }
                                    />
                                )}
                            </label>
                        ))}
                    </div>

                    {error && <p className="admin-error">{error}</p>}

                    <div className="admin-modal-actions">
                        <button
                            type="button"
                            className="admin-modal-cancel"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Anuluj
                        </button>

                        <button type="submit" disabled={saving}>
                            {saving ? "Zapisywanie..." : "Zapisz zmiany"}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

/* -------------------------------------------------------
   WSPÓLNE ELEMENTY PANELU
------------------------------------------------------- */

const links = [
    ["/admin", "Dashboard", LayoutDashboard],
    ["/admin/moderacja", "Moderacja treści", Flag],
    ["/admin/koncerty", "Zarządzaj koncertami", CalendarDays],
    ["/admin/baza", "Baza festiwali / scen", Database],
    ["/admin/uzytkownicy", "Użytkownicy i bany", Users],
    ["/admin/statystyki", "Statystyki", ChartNoAxesCombined]
];

function Notice({error, success}) {
    return (
        <>
            {error && <p className="admin-error">{error}</p>}
            {success && <p className="form-success">{success}</p>}
        </>
    );
}

/*
 * Zamiast numerowanych stron lista rozwija się stopniowo.
 * Dzięki temu na ekranie nie pojawia się pasek z numerami stron.
 */

function AdminCollection({
                             items = [],
                             fields = [],
                             empty = "Brak rekordów.",
                             pageSize = 6,
                             renderItem
                         }) {
    const [query, setQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);

    // Filtrowanie rekordów
    const filtered = items.filter(item =>
        fields.some(field =>
            String(item?.[field] ?? "")
                .toLocaleLowerCase("pl")
                .includes(query.trim().toLocaleLowerCase("pl"))
        )
    );

    // Obliczanie liczby stron
    const totalPages = Math.ceil(filtered.length / pageSize);

    // Zabezpieczenie po zmianie liczby wyników
    const safePage = Math.min(
        currentPage,
        Math.max(totalPages, 1)
    );

    // Pobieranie rekordów aktualnej strony
    const startIndex = (safePage - 1) * pageSize;
    const visible = filtered.slice(
        startIndex,
        startIndex + pageSize
    );

    function changeQuery(value) {
        setQuery(value);
        setCurrentPage(1);
    }

    function changePage(page) {
        setCurrentPage(
            Math.max(1, Math.min(page, totalPages))
        );
    }

    return (
        <div className="admin-collection">
            <label className="admin-search">
                <Search size={16}/>
                <input
                    value={query}
                    onChange={e => changeQuery(e.target.value)}
                    placeholder="Szukaj na liście..."
                    aria-label="Szukaj na liście"
                />
            </label>

            {visible.length > 0 ? (
                <div className="admin-collection-list">
                    {visible.map(renderItem)}
                </div>
            ) : (
                <p className="admin-empty">
                    {query
                        ? "Brak wyników wyszukiwania."
                        : empty}
                </p>
            )}

            {filtered.length > 0 && (
                <div className="admin-pagination">
                    <span className="admin-pagination-info">
                        Strona {safePage} z {totalPages}
                        {" · "}
                        Wyniki {startIndex + 1}–{
                        Math.min(startIndex + pageSize, filtered.length)
                    } z {filtered.length}
                    </span>


                    <div className="admin-pagination-buttons">
                        <button
                            type="button"
                            disabled={safePage === 1}
                            onClick={() => changePage(safePage - 1)}
                        >
                            ← Poprzednia
                        </button>

                        <button
                            type="button"
                            disabled={safePage === totalPages}
                            onClick={() => changePage(safePage + 1)}
                        >
                            Następna →
                        </button>
                    </div>

                </div>
            )}
        </div>
    );
}


/*
 * Małe przyciski ikon zamiast dużych przycisków tekstowych.
 */
function RowActions({onEdit, onDelete, deleteLabel = "Usuń"}) {
    return (
        <div className="admin-row-actions">
            {onEdit && (
                <button
                    type="button"
                    className="admin-icon-action"
                    onClick={onEdit}
                    title="Edytuj"
                    aria-label="Edytuj"
                >
                    <Pencil size={16}/>
                </button>
            )}

            {onDelete && (
                <button
                    type="button"
                    className="admin-icon-action admin-icon-danger"
                    onClick={onDelete}
                    title={deleteLabel}
                    aria-label={deleteLabel}
                >
                    <Trash2 size={16}/>
                </button>
            )}
        </div>
    );
}

/* -------------------------------------------------------
   DASHBOARD
------------------------------------------------------- */

function Dashboard() {
    const [data, setData] = useState({
        concerts: [],
        reviews: [],
        reports: []
    });
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([
            getConcerts(),
            getReviews(undefined, true),
            getReports()
        ])
            .then(([concerts, reviews, reports]) => {
                setData({concerts, reviews, reports});
            })
            .catch(e => setError(e.message));
    }, []);

    return (
        <>
            <h1>Dashboard</h1>
            <p className="admin-lead">
                Podsumowanie serwisu JuveRate.
            </p>

            <Notice error={error}/>

            <div className="admin-stats">
                <article>
                    <span>Koncerty</span>
                    <strong>{data.concerts.length}</strong>
                </article>

                <article>
                    <span>Recenzje w API</span>
                    <strong>
                        {data.reviews.filter(r => r.widoczna !== false).length}
                    </strong>
                </article>

                <article>
                    <span>Zgłoszenia otwarte</span>
                    <strong>
                        {data.reports.filter(r => r.status === "otwarte").length}
                    </strong>
                </article>
            </div>

            <div className="admin-panel">
                <h2>Szybkie działania</h2>
                <p>
                    Przejdź do kolejki zgłoszeń, aby sprawdzić treści
                    wymagające moderacji, albo dodaj koncert do katalogu.
                </p>

                <div className="admin-actions">
                    <Link to="/admin/moderacja">Otwórz moderację</Link>
                    <Link to="/admin/koncerty">Dodaj koncert</Link>
                </div>
            </div>
        </>
    );
}

/* -------------------------------------------------------
   MODERACJA
------------------------------------------------------- */

function Moderation() {
    const [reports, setReports] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [busy, setBusy] = useState(false);

    async function load() {
        try {
            const [r, v] = await Promise.all([
                getReports(),
                getReviews(undefined, true)
            ]);

            setReports(r);
            setReviews(v);
            setError("");
        } catch (e) {
            setError(e.message);
        }
    }

    useEffect(() => {
        load();
    }, []);

    async function moderate(id, action) {
        const prompts = {
            dismiss: "Pozostawić zgłoszoną treść bez zmian?",
            hide: "Ukryć treść przed użytkownikami? Można ją później przywrócić.",
            delete: "Usunąć treść trwale? Tej operacji nie można cofnąć.",
            reopen: "Ponownie otworzyć to zgłoszenie?"
        };

        if (!confirm(prompts[action])) return;

        setBusy(true);
        setError("");
        setSuccess("");

        try {
            await updateReport(id, action);

            setSuccess(
                action === "hide"
                    ? "Treść ukryta. Możesz ją przywrócić z listy recenzji."
                    : action === "delete"
                        ? "Treść została trwale usunięta."
                        : action === "dismiss"
                            ? "Zgłoszenie zamknięte bez zmian."
                            : "Zgłoszenie ponownie otwarte."
            );

            await load();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    async function visibility(id, visible) {
        setBusy(true);
        setError("");
        setSuccess("");

        try {
            await setReviewVisibility(id, visible);
            setSuccess(
                visible
                    ? "Przywrócono widoczność recenzji."
                    : "Ukryto recenzję."
            );
            await load();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    async function removeReview(id) {
        if (!confirm(
            "Usunąć recenzję wraz ze wszystkimi zdjęciami i powiązanymi zgłoszeniami? Tego nie można cofnąć."
        )) return;

        setBusy(true);
        setError("");
        setSuccess("");

        try {
            await deleteReview(id);
            setSuccess(
                "Recenzja, jej zdjęcia i powiązane zgłoszenia zostały usunięte."
            );
            await load();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    const openReports = reports.filter(r => r.status === "otwarte");
    const handledReports = reports.filter(r => r.status !== "otwarte");

    return (
        <>
            <h1>Moderacja treści</h1>
            <p className="admin-lead">
                Najpierw rozpatrz zgłoszenia. Ukrycie jest odwracalne,
                trwałe usunięcie kasuje również powiązane zgłoszenia.
            </p>

            <Notice error={error} success={success}/>

            <div className="admin-panel">
                <div className="panel-title">
                    <h2>Oczekujące zgłoszenia ({openReports.length})</h2>
                    <button disabled={busy} onClick={load}>Odśwież</button>
                </div>

                <AdminCollection
                    items={openReports}
                    fields={[
                        "email",
                        "powod",
                        "autorRecenzji",
                        "trescRecenzji",
                        "status"
                    ]}
                    empty="Brak nowych zgłoszeń."
                    renderItem={r => (
                        <article className="admin-panel" key={r.id}>
                            <div className="panel-title">
                                <h3>Zgłoszenie #{r.id}</h3>
                                <span className="status">Otwarte</span>
                            </div>

                            <p>
                                <b>Zgłaszający:</b> {r.email} · {r.utworzono}
                            </p>
                            <p><b>Powód zgłoszenia:</b> {r.powod}</p>

                            {r.recenzjaId ? (
                                <>
                                    <p>
                                        <b>Recenzja:</b> #{r.recenzjaId}
                                        {" · "}autor: {r.autorRecenzji || "nieznany"}
                                    </p>
                                    <blockquote>
                                        {r.trescRecenzji ||
                                            "Treść recenzji niedostępna (mogła zostać usunięta)."}
                                    </blockquote>
                                </>
                            ) : (
                                <>
                                    <p><b>Zdjęcie:</b> #{r.zdjecieId}</p>
                                    {r.photoUrl && (
                                        <img
                                            src={r.photoUrl}
                                            alt={`Zgłoszone zdjęcie ${r.zdjecieId}`}
                                            style={{
                                                maxWidth: "240px",
                                                maxHeight: "180px",
                                                objectFit: "contain",
                                                borderRadius: "8px"
                                            }}
                                        />
                                    )}
                                </>
                            )}

                            <div className="admin-actions">
                                <button
                                    disabled={busy}
                                    onClick={() => moderate(r.id, "dismiss")}
                                >
                                    Pozostaw bez zmian
                                </button>

                                <button
                                    disabled={busy}
                                    onClick={() => moderate(r.id, "hide")}
                                >
                                    <EyeOff size={15}/> Ukryj
                                </button>

                                <button
                                    className="danger"
                                    disabled={busy}
                                    onClick={() => moderate(r.id, "delete")}
                                >
                                    <Trash2 size={15}/> Usuń trwale
                                </button>
                            </div>
                        </article>
                    )}
                />
            </div>

            <div className="admin-panel">
                <h2>Rozpatrzone zgłoszenia ({handledReports.length})</h2>

                <AdminCollection
                    items={handledReports}
                    fields={["email", "powod", "status"]}
                    empty="Brak rozpatrzonych zgłoszeń."
                    renderItem={r => (
                        <div className="review-admin-row" key={r.id}>
                            <div>
                                <b>#{r.id} · {r.email}</b>
                                <p>
                                    {r.powod} · {
                                    r.status === "pozostawiono"
                                        ? "Pozostawiono bez zmian"
                                        : r.status === "ukryto"
                                            ? "Treść ukryta (można przywrócić)"
                                            : "Usunięto"
                                }
                                </p>
                            </div>

                            <div className="admin-actions">
                                {r.status === "ukryto" && (
                                    <button
                                        disabled={busy}
                                        onClick={() => moderate(r.id, "restore")}
                                    >
                                        Przywróć treść i otwórz zgłoszenie
                                    </button>
                                )}

                                <button
                                    disabled={busy}
                                    onClick={() => moderate(r.id, "reopen")}
                                >
                                    Otwórz ponownie
                                </button>
                            </div>
                        </div>
                    )}
                />
            </div>

            <div className="admin-panel">
                <h2>Wszystkie recenzje ({reviews.length})</h2>

                <AdminCollection
                    items={reviews}
                    fields={["email", "tresc", "koncertId"]}
                    empty="Brak recenzji."
                    renderItem={r => (
                        <div className="review-admin-row" key={r.id}>
                            <div>
                                <b>#{r.id} · {r.email}</b>
                                <p>{r.tresc}</p>
                                <small>
                                    {r.widoczna
                                        ? "Widoczna publicznie"
                                        : "Ukryta"}
                                </small>
                            </div>

                            <div className="admin-actions">
                                <button
                                    disabled={busy || r.widoczna}
                                    onClick={() => visibility(r.id, true)}
                                >
                                    <Eye size={15}/> Przywróć
                                </button>

                                <button
                                    disabled={busy || !r.widoczna}
                                    onClick={() => visibility(r.id, false)}
                                >
                                    <EyeOff size={15}/> Ukryj
                                </button>

                                <button
                                    className="danger"
                                    disabled={busy}
                                    onClick={() => removeReview(r.id)}
                                >
                                    <Trash2 size={15}/> Usuń trwale
                                </button>
                            </div>
                        </div>
                    )}
                />
            </div>
        </>
    );
}

/* -------------------------------------------------------
   ZARZĄDZANIE KONCERTAMI
------------------------------------------------------- */

function ConcertManagement() {
    const [concerts, setConcerts] = useState([]);
    const [artists, setArtists] = useState([]);
    const [festivals, setFestivals] = useState([]);
    const [scenes, setScenes] = useState([]);

    const [form, setForm] = useState({
        artystaId: "",
        scenaId: "",
        dataKoncertu: "",
        godzina: "20:00",
        opis: ""
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [savingCover, setSavingCover] = useState(false);
    const [coverName, setCoverName] = useState("");
    const [editingConcert, setEditingConcert] = useState(null);

    async function load() {
        try {
            const [c, a, f, s] = await Promise.all([
                getConcerts(),
                getArtists(),
                getFestivals(),
                getScenes()
            ]);

            setConcerts(c);
            setArtists(a);
            setFestivals(f);
            setScenes(s);
        } catch (e) {
            setError(e.message);
        }
    }

    useEffect(() => {
        load();
    }, []);

    async function add(e) {
        e.preventDefault();
        if (savingCover) return;

        const formElement = e.currentTarget;
        const cover = new FormData(formElement).get("cover");

        setSavingCover(true);
        setError("");
        setSuccess("");

        try {
            const created = await createConcert({
                ...form,
                artystaId: Number(form.artystaId),
                scenaId: Number(form.scenaId)
            });

            formElement.reset();

            setForm({
                artystaId: "",
                scenaId: "",
                dataKoncertu: "",
                godzina: "20:00",
                opis: ""
            });
            setCoverName("");
            setSuccess("Dodano koncert.");

            if (cover?.size) {
                try {
                    await uploadConcertCover(created.id, cover);
                    setSuccess("Dodano koncert z okładką.");
                } catch (e) {
                    setError(
                        `Koncert został zapisany. Okładkę możesz dodać z listy koncertów. ${e.message}`
                    );
                }
            }

            await load();
        } catch (e) {
            setError(e.message);
        } finally {
            setSavingCover(false);
        }
    }

    async function changeCover(concertId, event) {
        const input = event.currentTarget;
        const file = input.files?.[0];

        if (!file || savingCover) return;

        setSavingCover(true);
        setError("");
        setSuccess("");

        try {
            const {image} = await uploadConcertCover(concertId, file);

            setConcerts(current =>
                current.map(concert =>
                    concert.id === concertId
                        ? {...concert, image}
                        : concert
                )
            );

            setSuccess("Zapisano okładkę koncertu.");
        } catch (e) {
            setError(e.message);
        } finally {
            input.value = "";
            setSavingCover(false);
        }
    }

    function editConcert(c) {
        const artistId = artists.find(
            a => a.nazwa === c.artysta
        )?.id ?? "";

        const sceneId = scenes.find(
            s => s.nazwa === c.scena && s.miejsce === c.miejsce
        )?.id ?? "";

        setEditingConcert({
            id: c.id,
            values: {
                artystaId: String(artistId),
                scenaId: String(sceneId),
                dataKoncertu: c.dataKoncertu || "",
                godzina: c.godzina || "20:00",
                opis: c.opis || ""
            }
        });
    }

    async function saveConcertEdit(values) {
        await updateConcert(editingConcert.id, {
            artystaId: Number(values.artystaId),
            scenaId: Number(values.scenaId),
            dataKoncertu: values.dataKoncertu,
            godzina: values.godzina,
            opis: values.opis
        });

        setSuccess("Zaktualizowano koncert.");
        await load();
    }

    async function remove(id) {
        if (!confirm(
            "Usunąć koncert? Powiązane recenzje i zdjęcia zostaną usunięte zgodnie z relacjami bazy danych."
        )) return;

        try {
            await deleteConcert(id);
            setSuccess("Usunięto koncert.");
            await load();
        } catch (e) {
            setError(e.message);
        }
    }

    const concertEditFields = [
        {
            name: "artystaId",
            label: "Artysta",
            type: "select",
            options: artists.map(a => ({
                value: String(a.id),
                label: a.nazwa
            }))
        },
        {
            name: "scenaId",
            label: "Scena",
            type: "select",
            options: scenes.map(s => ({
                value: String(s.id),
                label: `${s.nazwa} — ${s.miejsce}`
            }))
        },
        {
            name: "dataKoncertu",
            label: "Data koncertu",
            type: "date"
        },
        {
            name: "godzina",
            label: "Godzina",
            type: "time"
        },
        {
            name: "opis",
            label: "Opis",
            type: "textarea",
            required: false
        }
    ];

    return (
        <>
            <h1>Zarządzaj koncertami</h1>
            <p className="admin-lead">
                Dodawanie, wyszukiwanie, edycja i usuwanie koncertów.
            </p>

            <Notice error={error} success={success}/>

            <form className="admin-panel admin-form" onSubmit={add}>
                <h2><Plus size={19}/> Dodaj koncert</h2>

                <label>
                    Artysta
                    <select
                        required
                        value={form.artystaId}
                        onChange={e =>
                            setForm({...form, artystaId: e.target.value})
                        }
                    >
                        <option value="">Wybierz artystę</option>
                        {artists.map(a => (
                            <option key={a.id} value={a.id}>
                                {a.nazwa}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    Scena
                    <select
                        required
                        value={form.scenaId}
                        onChange={e =>
                            setForm({...form, scenaId: e.target.value})
                        }
                    >
                        <option value="">Wybierz scenę</option>
                        {scenes.map(s => (
                            <option key={s.id} value={s.id}>
                                {s.nazwa} — {s.miejsce}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    Data
                    <input
                        type="date"
                        required
                        value={form.dataKoncertu}
                        onChange={e =>
                            setForm({...form, dataKoncertu: e.target.value})
                        }
                    />
                </label>

                <label>
                    Godzina
                    <input
                        type="time"
                        required
                        value={form.godzina}
                        onChange={e =>
                            setForm({...form, godzina: e.target.value})
                        }
                    />
                </label>

                <label>
                    Opis
                    <textarea
                        rows="3"
                        value={form.opis}
                        onChange={e =>
                            setForm({...form, opis: e.target.value})
                        }
                    />
                </label>

                <label className="admin-cover-field admin-concert-cover">
                    <input
                        type="file"
                        name="cover"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={savingCover}
                        onChange={event =>
                            setCoverName(event.target.files?.[0]?.name ?? "")
                        }
                    />
                    <span>{coverName ? "Zmień okładkę" : "Dodaj okładkę"}</span>
                    {coverName && <small>{coverName}</small>}
                </label>

                <button type="submit" disabled={savingCover}>
                    {savingCover ? "Zapisywanie..." : "Dodaj koncert"}
                </button>
            </form>

            <div className="admin-panel">
                <h2>Koncerty w bazie ({concerts.length})</h2>

                <AdminCollection
                    items={concerts}
                    fields={[
                        "artysta",
                        "festiwal",
                        "scena",
                        "miasto",
                        "dataKoncertu"
                    ]}
                    empty="Brak koncertów."
                    renderItem={c => (
                        <div
                            className="review-admin-row admin-concert-row"
                            key={c.id}
                        >
                            <div className="admin-concert-info">
                                <b>{c.artysta}</b>
                                <p>
                                    {c.festiwal} · {c.scena} ·{" "}
                                    {c.dataKoncertu} {c.godzina}
                                </p>
                            </div>

                            <label className="admin-concert-cover">
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    disabled={savingCover}
                                    onChange={event =>
                                        changeCover(c.id, event)
                                    }
                                />
                                <span>
                                    {c.image ? "Podmień okładkę" : "Dodaj okładkę"}
                                </span>
                            </label>

                            <RowActions
                                onEdit={() => editConcert(c)}
                                onDelete={() => remove(c.id)}
                            />
                        </div>
                    )}
                />
            </div>

            {editingConcert && (
                <EditModal
                    title="Edytuj koncert"
                    fields={concertEditFields}
                    initialValues={editingConcert.values}
                    onClose={() => setEditingConcert(null)}
                    onSave={saveConcertEdit}
                />
            )}
        </>
    );
}

/* -------------------------------------------------------
   BAZA FESTIWALI, SCEN I ARTYSTÓW
------------------------------------------------------- */

function Catalog() {
    const [artists, setArtists] = useState([]);
    const [festivals, setFestivals] = useState([]);
    const [scenes, setScenes] = useState([]);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [festival, setFestival] = useState({
        nazwa: "",
        rok: 2026,
        miasto: ""
    });

    const [scene, setScene] = useState({
        festiwalId: "",
        nazwa: "",
        miejsce: ""
    });

    const [artist, setArtist] = useState("");
    const [editing, setEditing] = useState(null);

    async function load() {
        try {
            const [a, f, s] = await Promise.all([
                getArtists(),
                getFestivals(),
                getScenes()
            ]);

            setArtists(a);
            setFestivals(f);
            setScenes(s);
        } catch (e) {
            setError(e.message);
        }
    }

    useEffect(() => {
        load();
    }, []);

    async function submit(action, done) {
        setError("");
        setSuccess("");

        try {
            await action();
            setSuccess(done);
            await load();
        } catch (e) {
            setError(e.message);
            throw e;
        }
    }

    function openEdit(type, item) {
        if (type === "artist") {
            setEditing({
                type,
                id: item.id,
                title: "Edytuj artystę",
                values: {
                    nazwa: item.nazwa || ""
                },
                fields: [
                    {
                        name: "nazwa",
                        label: "Nazwa artysty",
                        type: "text"
                    }
                ]
            });
        }

        if (type === "festival") {
            setEditing({
                type,
                id: item.id,
                title: "Edytuj festiwal",
                values: {
                    nazwa: item.nazwa || "",
                    rok: String(item.rok || ""),
                    miasto: item.miasto || ""
                },
                fields: [
                    {
                        name: "nazwa",
                        label: "Nazwa festiwalu",
                        type: "text"
                    },
                    {
                        name: "rok",
                        label: "Rok",
                        type: "number",
                        min: 1900,
                        max: 9999
                    },
                    {
                        name: "miasto",
                        label: "Miasto",
                        type: "text"
                    }
                ]
            });
        }

        if (type === "scene") {
            setEditing({
                type,
                id: item.id,
                title: "Edytuj scenę",
                values: {
                    festiwalId: String(item.festiwalId ?? ""),
                    nazwa: item.nazwa || "",
                    miejsce: item.miejsce || ""
                },
                fields: [
                    {
                        name: "festiwalId",
                        label: "Festiwal",
                        type: "select",
                        options: festivals.map(f => ({
                            value: String(f.id),
                            label: `${f.nazwa} · ${f.miasto} (${f.rok})`
                        }))
                    },
                    {
                        name: "nazwa",
                        label: "Nazwa sceny",
                        type: "text"
                    },
                    {
                        name: "miejsce",
                        label: "Miejsce",
                        type: "text"
                    }
                ]
            });
        }
    }

    async function saveEdit(values) {
        if (!editing) return;

        if (editing.type === "artist") {
            await submit(
                () => updateArtist(editing.id, {
                    nazwa: values.nazwa
                }),
                "Zaktualizowano artystę."
            );
        }

        if (editing.type === "festival") {
            await submit(
                () => updateFestival(editing.id, {
                    nazwa: values.nazwa,
                    rok: Number(values.rok),
                    miasto: values.miasto
                }),
                "Zaktualizowano festiwal."
            );
        }

        if (editing.type === "scene") {
            await submit(
                () => updateScene(editing.id, {
                    festiwalId: Number(values.festiwalId),
                    nazwa: values.nazwa,
                    miejsce: values.miejsce
                }),
                "Zaktualizowano scenę."
            );
        }
    }

    async function removeArtist(a) {
        if (!confirm(
            `Usunąć artystę „${a.nazwa}”? Jeżeli ma koncerty, baza zablokuje usunięcie.`
        )) return;

        await submit(
            () => deleteArtist(a.id),
            "Usunięto artystę."
        ).catch(() => {});
    }

    async function removeFestival(f) {
        if (!confirm(`Usunąć festiwal „${f.nazwa}”?`)) return;

        await submit(
            () => deleteFestival(f.id),
            "Usunięto festiwal."
        ).catch(() => {});
    }

    async function removeScene(s) {
        if (!confirm(
            `Usunąć scenę „${s.nazwa}”? Jeżeli ma koncerty, baza zablokuje usunięcie.`
        )) return;

        await submit(
            () => deleteScene(s.id),
            "Usunięto scenę."
        ).catch(() => {});
    }

    async function addFestival(e) {
        e.preventDefault();

        try {
            await submit(
                () => createFestival({
                    ...festival,
                    rok: Number(festival.rok)
                }),
                "Dodano festiwal."
            );

            setFestival({
                nazwa: "",
                rok: 2026,
                miasto: ""
            });
        } catch {
            // Błąd jest wyświetlany przez submit.
        }
    }

    async function addScene(e) {
        e.preventDefault();

        try {
            await submit(
                () => createScene({
                    ...scene,
                    festiwalId: Number(scene.festiwalId)
                }),
                "Dodano scenę."
            );

            setScene({
                festiwalId: "",
                nazwa: "",
                miejsce: ""
            });
        } catch {
            // Błąd jest wyświetlany przez submit.
        }
    }

    async function addArtist(e) {
        e.preventDefault();

        try {
            await submit(
                () => createArtist({nazwa: artist}),
                "Dodano artystę."
            );

            setArtist("");
        } catch {
            // Błąd jest wyświetlany przez submit.
        }
    }

    return (
        <>
            <h1>Baza festiwali, scen i artystów</h1>
            <p className="admin-lead">
                Dodawaj i edytuj elementy katalogu, z których korzysta
                formularz koncertu.
            </p>

            <Notice error={error} success={success}/>

            <div className="admin-columns admin-catalog-forms">
                <form
                    className="admin-panel admin-form"
                    onSubmit={addFestival}
                >
                    <h2>Dodaj festiwal</h2>

                    <label>
                        Nazwa
                        <input
                            required
                            value={festival.nazwa}
                            onChange={e =>
                                setFestival({
                                    ...festival,
                                    nazwa: e.target.value
                                })
                            }
                        />
                    </label>

                    <label>
                        Rok
                        <input
                            type="number"
                            min="1900"
                            max="9999"
                            required
                            value={festival.rok}
                            onChange={e =>
                                setFestival({
                                    ...festival,
                                    rok: e.target.value
                                })
                            }
                        />
                    </label>

                    <label>
                        Miasto
                        <input
                            required
                            value={festival.miasto}
                            onChange={e =>
                                setFestival({
                                    ...festival,
                                    miasto: e.target.value
                                })
                            }
                        />
                    </label>

                    <button type="submit">Dodaj festiwal</button>
                </form>

                <form
                    className="admin-panel admin-form"
                    onSubmit={addScene}
                >
                    <h2>Dodaj scenę</h2>

                    <label>
                        Festiwal
                        <select
                            required
                            value={scene.festiwalId}
                            onChange={e =>
                                setScene({
                                    ...scene,
                                    festiwalId: e.target.value
                                })
                            }
                        >
                            <option value="">Wybierz festiwal</option>

                            {festivals.map(f => (
                                <option key={f.id} value={f.id}>
                                    {f.nazwa} · {f.miasto} ({f.rok})
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Nazwa sceny
                        <input
                            required
                            value={scene.nazwa}
                            onChange={e =>
                                setScene({
                                    ...scene,
                                    nazwa: e.target.value
                                })
                            }
                        />
                    </label>

                    <label>
                        Miejsce
                        <input
                            required
                            value={scene.miejsce}
                            onChange={e =>
                                setScene({
                                    ...scene,
                                    miejsce: e.target.value
                                })
                            }
                        />
                    </label>

                    <button type="submit">Dodaj scenę</button>
                </form>

                <form
                    className="admin-panel admin-form"
                    onSubmit={addArtist}
                >
                    <h2>Dodaj artystę</h2>

                    <label>
                        Nazwa artysty
                        <input
                            required
                            value={artist}
                            onChange={e => setArtist(e.target.value)}
                        />
                    </label>

                    <button type="submit">Dodaj artystę</button>
                </form>
            </div>

            <div className="admin-columns">
                <section className="admin-panel">
                    <h2>Festiwale ({festivals.length})</h2>

                    <AdminCollection
                        items={festivals}
                        fields={["nazwa", "miasto", "rok"]}
                        empty="Brak festiwali."
                        renderItem={f => (
                            <div className="review-admin-row" key={f.id}>
                                <div>
                                    <b>{f.nazwa}</b>
                                    <p>{f.rok} · {f.miasto}</p>
                                </div>

                                <RowActions
                                    onEdit={() => openEdit("festival", f)}
                                    onDelete={() => removeFestival(f)}
                                />
                            </div>
                        )}
                    />
                </section>

                <section className="admin-panel">
                    <h2>Sceny ({scenes.length})</h2>

                    <AdminCollection
                        items={scenes}
                        fields={["nazwa", "miejsce", "festiwalId"]}
                        empty="Brak scen."
                        renderItem={s => (
                            <div className="review-admin-row" key={s.id}>
                                <div>
                                    <b>{s.nazwa}</b>
                                    <p>{s.miejsce}</p>
                                </div>

                                <RowActions
                                    onEdit={() => openEdit("scene", s)}
                                    onDelete={() => removeScene(s)}
                                />
                            </div>
                        )}
                    />
                </section>

                <section className="admin-panel">
                    <h2>Artyści ({artists.length})</h2>

                    <AdminCollection
                        items={artists}
                        fields={["nazwa"]}
                        empty="Brak artystów."
                        renderItem={a => (
                            <div className="review-admin-row" key={a.id}>
                                <b>{a.nazwa}</b>

                                <RowActions
                                    onEdit={() => openEdit("artist", a)}
                                    onDelete={() => removeArtist(a)}
                                />
                            </div>
                        )}
                    />
                </section>
            </div>

            {editing && (
                <EditModal
                    title={editing.title}
                    fields={editing.fields}
                    initialValues={editing.values}
                    onClose={() => setEditing(null)}
                    onSave={saveEdit}
                />
            )}
        </>
    );
}

/* -------------------------------------------------------
   UŻYTKOWNICY
------------------------------------------------------- */

function UsersPage() {
    const [users, setUsers] = useState([]);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function load() {
        try {
            setUsers(await getAdminUsers());
        } catch (e) {
            setError(e.message);
        }
    }

    useEffect(() => {
        load();
    }, []);

    async function toggle(u) {
        setError("");
        setSuccess("");

        try {
            await setUserBlocked(u.id, !u.zablokowany);

            setSuccess(
                u.zablokowany
                    ? "Odblokowano użytkownika."
                    : "Zablokowano użytkownika."
            );

            await load();
        } catch (e) {
            setError(e.message);
        }
    }

    return (
        <>
            <h1>Użytkownicy i bany</h1>
            <p className="admin-lead">
                Lista kont z możliwością blokowania i odblokowywania.
            </p>

            <Notice error={error} success={success}/>

            <div className="admin-panel">
                <AdminCollection
                    items={users}
                    fields={["email", "rola", "utworzono"]}
                    empty="Brak kont."
                    renderItem={u => (
                        <div className="review-admin-row" key={u.id}>
                            <div>
                                <b>{u.email}</b>
                                <p>
                                    {u.rola} · {u.utworzono} ·{" "}
                                    {u.zablokowany
                                        ? "Konto zablokowane"
                                        : "Konto aktywne"}
                                </p>
                            </div>

                            {u.rola === "uzytkownik" && (
                                <button
                                    className={
                                        u.zablokowany ? "" : "danger"
                                    }
                                    onClick={() => toggle(u)}
                                >
                                    {u.zablokowany ? "Odblokuj" : "Zablokuj"}
                                </button>
                            )}
                        </div>
                    )}
                />
            </div>
        </>
    );
}

/* -------------------------------------------------------
   STATYSTYKI
------------------------------------------------------- */

function Statistics() {
    const [stats, setStats] = useState(null);
    const [ranking, setRanking] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([
            getAdminStats(),
            getAdminRanking()
        ])
            .then(([s, r]) => {
                setStats(s);
                setRanking(r);
            })
            .catch(e => setError(e.message));
    }, []);

    function exportRanking() {
        const rows = [
            ["Artysta", "Średnia ocena", "Liczba opinii"],
            ...ranking.map(a => [
                a.nazwa,
                a.srednia_ocena,
                a.liczba_recenzji
            ])
        ];

        const csv = rows
            .map(r =>
                r.map(v =>
                    `"${String(v ?? "").replaceAll('"', '""')}"`
                ).join(";")
            )
            .join("\n");

        const url = URL.createObjectURL(
            new Blob(["\ufeff" + csv], {
                type: "text/csv;charset=utf-8"
            })
        );

        const a = document.createElement("a");
        a.href = url;
        a.download = "juverate-ranking.csv";
        a.click();

        URL.revokeObjectURL(url);
    }

    return (
        <>
            <h1>Statystyki i dashboard</h1>
            <p className="admin-lead">
                Dane obliczane po stronie bazy danych.
            </p>

            <Notice error={error}/>

            {stats && (
                <div className="admin-stats">
                    {[
                        ["Aktywni użytkownicy", stats.aktywni_uzytkownicy],
                        ["Koncerty", stats.liczba_koncertow],
                        ["Recenzje", stats.liczba_recenzji],
                        ["Oczekujące zgłoszenia", stats.oczekujace_zgloszenia],
                        ["Zdjęcia", stats.liczba_zdjec]
                    ].map(([label, value]) => (
                        <article key={label}>
                            <span>{label}</span>
                            <strong>{value ?? 0}</strong>
                        </article>
                    ))}
                </div>
            )}

            <div className="admin-panel">
                <h2>Ranking artystów</h2>

                {ranking.map((a, i) => (
                    <div className="ranking-row" key={a.id}>
                        <b>{i + 1}. {a.nazwa}</b>
                        <span>
                            {Number(a.srednia_ocena).toFixed(2)} / 5 ·{" "}
                            {a.liczba_recenzji} opinii
                        </span>
                    </div>
                ))}

                {!ranking.length && !error && (
                    <p>Brak danych do rankingu.</p>
                )}

                <button onClick={exportRanking}>
                    Eksportuj ranking CSV
                </button>
            </div>
        </>
    );
}

/* -------------------------------------------------------
   GŁÓWNY PANEL ADMINISTRATORA
------------------------------------------------------- */

export default function Admin() {
    const [me, setMe] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        getMe()
            .then(setMe)
            .catch(e => setError(e.message))
            .finally(() => setLoading(false));
    }, []);

    async function signOut() {
        try {
            await logout();
        } finally {
            navigate("/logowanie");
        }
    }

    if (loading) {
        return (
            <main className="admin-loading">
                Sprawdzanie uprawnień...
            </main>
        );
    }

    if (!me) {
        return (
            <main className="admin-loading">
                <p>{error || "Zaloguj się jako administrator."}</p>
                <Link to="/logowanie">Przejdź do logowania</Link>
            </main>
        );
    }

    if (me.rola !== "administrator") {
        return (
            <main className="admin-loading">
                <h1>Brak uprawnień</h1>
                <p>Panel jest dostępny wyłącznie dla administratora.</p>
                <Link to="/">Wróć na stronę główną</Link>
            </main>
        );
    }

    return (
        <main className="admin-shell">
            <aside className="admin-sidebar">
                <div className="admin-brand">
                    JuveRate <small>ADMIN</small>
                </div>

                <nav>
                    {links.map(([to, label, Icon]) => (
                        <Link
                            className={
                                location.pathname === to ? "active" : ""
                            }
                            key={to}
                            to={to}
                        >
                            <Icon size={18}/>
                            {label}
                        </Link>
                    ))}
                </nav>

                <div className="admin-user">
                    <span>{me.email}</span>
                    <button onClick={signOut}>
                        <LogOut size={16}/> Wyloguj
                    </button>
                </div>
            </aside>

            <section className="admin-content">
                <Routes>
                    <Route index element={<Dashboard/>}/>
                    <Route path="moderacja" element={<Moderation/>}/>
                    <Route path="koncerty" element={<ConcertManagement/>}/>
                    <Route path="baza" element={<Catalog/>}/>
                    <Route path="uzytkownicy" element={<UsersPage/>}/>
                    <Route path="statystyki" element={<Statistics/>}/>
                    <Route
                        path="*"
                        element={<Navigate to="/admin" replace/>}
                    />
                </Routes>
            </section>
        </main>
    );
}
