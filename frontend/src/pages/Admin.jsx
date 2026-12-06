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
    Plus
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
    getAdminStats,
    getAdminRanking,
    uploadConcertCover
} from "../api/api";
import "./Admin.css";

const links = [["/admin", "Dashboard", LayoutDashboard], ["/admin/moderacja", "Moderacja treści", Flag], ["/admin/koncerty", "Zarządzaj koncertami", CalendarDays], ["/admin/baza", "Baza festiwali / scen", Database], ["/admin/uzytkownicy", "Użytkownicy i bany", Users], ["/admin/statystyki", "Statystyki", ChartNoAxesCombined]];

function Notice({error, success}) {
    return <>{error && <p className="admin-error">{error}</p>}{success && <p className="form-success">{success}</p>}</>
}

function Dashboard() {
    const [data, setData] = useState({concerts: [], reviews: [], reports: []});
    const [error, setError] = useState("");
    useEffect(() => {
        Promise.all([getConcerts(), getReviews(undefined, true), getReports()]).then(([concerts, reviews, reports]) => setData({
            concerts,
            reviews,
            reports
        })).catch(e => setError(e.message));
    }, []);
    return <><h1>Dashboard</h1><p className="admin-lead">Podsumowanie serwisu JuveRate.</p><Notice error={error}/>
        <div className="admin-stats">
            <article><span>Koncerty</span><strong>{data.concerts.length}</strong></article>
            <article><span>Recenzje w API</span><strong>{data.reviews.filter(r => r.widoczna !== false).length}</strong>
            </article>
            <article>
                <span>Zgłoszenia otwarte</span><strong>{data.reports.filter(r => r.status === "otwarte").length}</strong>
            </article>
        </div>
        <div className="admin-panel"><h2>Szybkie działania</h2><p>Przejdź do kolejki zgłoszeń, aby sprawdzić treści
            wymagające moderacji, albo dodaj koncert do katalogu.</p>
            <div className="admin-actions"><Link to="/admin/moderacja">Otwórz moderację</Link><Link
                to="/admin/koncerty">Dodaj koncert</Link></div>
        </div>
    </>
}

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
            ]);            setReports(r);
            setReviews(v);
            setError("");
        } catch (e) { setError(e.message); }
    }

    useEffect(() => { load(); }, []);

    async function moderate(id, action) {
        const prompts = {
            dismiss: "Pozostawić zgłoszoną treść bez zmian?",
            hide: "Ukryć treść przed użytkownikami? Można ją później przywrócić.",
            delete: "Usunąć treść trwale? Tej operacji nie można cofnąć.",
            reopen: "Ponownie otworzyć to zgłoszenie?"
        };
        if (!confirm(prompts[action])) return;
        setBusy(true); setError(""); setSuccess("");
        try {
            await updateReport(id, action);
            setSuccess(action === "hide" ? "Treść ukryta. Możesz ją przywrócić z listy recenzji." : action === "delete" ? "Treść została trwale usunięta." : action === "dismiss" ? "Zgłoszenie zamknięte bez zmian." : "Zgłoszenie ponownie otwarte.");
            await load();
        } catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    async function visibility(id, visible) {
        setBusy(true); setError(""); setSuccess("");
        try {
            await setReviewVisibility(id, visible);
            setSuccess(visible ? "Przywrócono widoczność recenzji." : "Ukryto recenzję.");
            await load();
        } catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    async function removeReview(id) {
        if (!confirm("Usunąć recenzję wraz ze wszystkimi zdjęciami i powiązanymi zgłoszeniami? Tego nie można cofnąć.")) return;
        setBusy(true); setError(""); setSuccess("");
        try {
            await deleteReview(id);
            setSuccess("Recenzja, jej zdjęcia i powiązane zgłoszenia zostały usunięte.");
            await load();
        } catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    const openReports = reports.filter(r => r.status === "otwarte");
    const handledReports = reports.filter(r => r.status !== "otwarte");

    return <>
        <h1>Moderacja treści</h1>
        <p className="admin-lead">Najpierw rozpatrz zgłoszenia. Ukrycie jest odwracalne, trwałe usunięcie kasuje również powiązane zgłoszenia.</p>
        <Notice error={error} success={success}/>
        <div className="admin-panel">
            <div className="panel-title"><h2>Oczekujące zgłoszenia ({openReports.length})</h2><button disabled={busy} onClick={load}>Odśwież</button></div>
            {!openReports.length && <p>Brak nowych zgłoszeń.</p>}
            {openReports.map(r => <article className="admin-panel" key={r.id}>
                <div className="panel-title"><h3>Zgłoszenie #{r.id}</h3><span className="status">Otwarte</span></div>
                <p><b>Zgłaszający:</b> {r.email} · {r.utworzono}</p>
                <p><b>Powód zgłoszenia:</b> {r.powod}</p>
                {r.recenzjaId ? <>
                    <p><b>Recenzja:</b> #{r.recenzjaId} · autor: {r.autorRecenzji || "nieznany"}</p>
                    <blockquote>{r.trescRecenzji || "Treść recenzji niedostępna (mogła zostać usunięta)."}</blockquote>
                </> : <>
                    <p><b>Zdjęcie:</b> #{r.zdjecieId}</p>
                    {r.photoUrl && <img src={r.photoUrl} alt={`Zgłoszone zdjęcie ${r.zdjecieId}`} style={{maxWidth:"240px",maxHeight:"180px",objectFit:"contain",borderRadius:"8px"}}/>}
                </>}
                <div className="admin-actions">
                    <button disabled={busy} onClick={() => moderate(r.id,"dismiss")}>Pozostaw bez zmian</button>
                    <button disabled={busy} onClick={() => moderate(r.id,"hide")}><EyeOff size={15}/> Ukryj</button>
                    <button className="danger" disabled={busy} onClick={() => moderate(r.id,"delete")}><Trash2 size={15}/> Usuń trwale</button>
                </div>
            </article>)}
        </div>
        <div className="admin-panel">
            <h2>Rozpatrzone zgłoszenia ({handledReports.length})</h2>
            {handledReports.map(r => <div className="review-admin-row" key={r.id}>
                <div><b>#{r.id} · {r.email}</b><p>{r.powod} · {r.status === "pozostawiono" ? "Pozostawiono bez zmian" : r.status === "ukryto" ? "Treść ukryta (można przywrócić)" : "Usunięto"}</p></div>
                <div className="admin-actions">
                    {(r.status === "ukryto") && <button disabled={busy} onClick={() => moderate(r.id,"restore")}>Przywróć treść i otwórz zgłoszenie</button>}
                    <button disabled={busy} onClick={() => moderate(r.id,"reopen")}>Otwórz ponownie</button>
                </div>
            </div>)}
            {!handledReports.length && <p>Brak rozpatrzonych zgłoszeń.</p>}
        </div>
        <div className="admin-panel">
            <h2>Wszystkie recenzje ({reviews.length})</h2>
            {reviews.map(r => <div className="review-admin-row" key={r.id}>
                <div><b>#{r.id} · {r.email}</b><p>{r.tresc}</p><small>{r.widoczna ? "Widoczna publicznie" : "Ukryta"}</small></div>
                <div className="admin-actions">
                    <button disabled={busy || r.widoczna} onClick={() => visibility(r.id,true)}><Eye size={15}/> Przywróć</button>
                    <button disabled={busy || !r.widoczna} onClick={() => visibility(r.id,false)}><EyeOff size={15}/> Ukryj</button>
                    <button className="danger" disabled={busy} onClick={() => removeReview(r.id)}><Trash2 size={15}/> Usuń trwale</button>
                </div>
            </div>)}
            {!reviews.length && <p>Brak recenzji.</p>}
        </div>
    </>;
}

function ConcertManagement() {
    const [concerts, setConcerts] = useState([]);
    const [artists, setArtists] = useState([]);
    const [festivals, setFestivals] = useState([]);
    const [scenes, setScenes] = useState([]);
    const [form, setForm] = useState({artystaId: "", scenaId: "", dataKoncertu: "", godzina: "20:00", opis: ""});
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [savingCover, setSavingCover] = useState(false);
    const [coverName, setCoverName] = useState("");

    async function load() {
        try {
            const [c, a, f, s] = await Promise.all([getConcerts(), getArtists(), getFestivals(), getScenes()]);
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
            setSuccess("Dodano koncert.");

            if (cover?.size) {
                try {
                    await uploadConcertCover(created.id, cover);
                    setSuccess("Dodano koncert z okładką.");
                } catch (e) {
                    setError(`Koncert został zapisany. Okładkę możesz dodać z listy koncertów. ${e.message}`);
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
            setConcerts(current => current.map(concert =>
                concert.id === concertId ? {...concert, image} : concert
            ));
            setSuccess("Zapisano okładkę koncertu.");
        } catch (e) {
            setError(e.message);
        } finally {
            input.value = "";
            setSavingCover(false);
        }
    }

    async function remove(id) {
        if (!confirm("Usunąć koncert? Powiązane recenzje mogą zostać usunięte przez bazę danych.")) return;
        try {
            await deleteConcert(id);
            setSuccess("Usunięto koncert.");
            await load();
        } catch (e) {
            setError(e.message);
        }
    }

    return <><h1>Zarządzaj koncertami</h1><p className="admin-lead">Dodawanie i usuwanie koncertów w katalogu.</p>
        <Notice error={error} success={success}/>
        <form className="admin-panel admin-form" onSubmit={add}><h2><Plus size={19}/> Dodaj koncert</h2>
            <label>Artysta<select required value={form.artystaId}
                                  onChange={e => setForm({...form, artystaId: e.target.value})}>
                <option value="">Wybierz artystę</option>
                {artists.map(a => <option key={a.id} value={a.id}>{a.nazwa}</option>)}
            </select></label><label>Scena<select required value={form.scenaId}
                                                 onChange={e => setForm({...form, scenaId: e.target.value})}>
                <option value="">Wybierz scenę</option>
                {scenes.map(s => <option key={s.id} value={s.id}>{s.nazwa} — {s.miejsce}</option>)}
            </select></label><label>Data<input type="date" required value={form.dataKoncertu} onChange={e => setForm({
                ...form,
                dataKoncertu: e.target.value
            })}/></label><label>Godzina<input type="time" required value={form.godzina} onChange={e => setForm({
                ...form,
                godzina: e.target.value
            })}/></label><label>Opis<textarea rows="3" value={form.opis}
                                              onChange={e => setForm({...form, opis: e.target.value})}/></label>
            <label className="admin-cover-field admin-concert-cover">
                <input
                    type="file"
                    name="cover"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={savingCover}
                    onChange={event => setCoverName(event.target.files?.[0]?.name ?? "")}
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

            {concerts.map(c => (
                <div className="review-admin-row admin-concert-row" key={c.id}>
                    <div className="admin-concert-info">
                        <b>{c.artysta}</b>
                        <p>{c.festiwal} · {c.scena} · {c.dataKoncertu} {c.godzina}</p>
                    </div>

                    <label className="admin-concert-cover">
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={savingCover}
                            onChange={event => changeCover(c.id, event)}
                        />
                        <span>{c.image ? "Podmień okładkę" : "Dodaj okładkę"}</span>
                    </label>

                    <button
                        type="button"
                        className="danger admin-concert-delete"
                        onClick={() => remove(c.id)}
                    >
                        <Trash2 size={15} /> Usuń
                    </button>
                </div>
            ))}
        </div>
    </>
}

function Catalog() {
    const [artists, setArtists] = useState([]);
    const [festivals, setFestivals] = useState([]);
    const [scenes, setScenes] = useState([]);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [festival, setFestival] = useState({nazwa: "", rok: 2026, miasto: ""});
    const [scene, setScene] = useState({festiwalId: "", nazwa: "", miejsce: ""});
    const [artist, setArtist] = useState("");

    async function load() {
        try {
            const [a, f, s] = await Promise.all([getArtists(), getFestivals(), getScenes()]);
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
        }
    }

    return <><h1>Baza festiwali, scen i artystów</h1><p className="admin-lead">Dodawaj elementy katalogu, z których
        korzysta formularz koncertu.</p><Notice error={error} success={success}/>
        <div className="admin-columns admin-catalog-forms">
            <form className="admin-panel admin-form" onSubmit={e => {
                e.preventDefault();
                submit(() => createFestival({...festival, rok: Number(festival.rok)}), "Dodano festiwal.");
                setFestival({nazwa: "", rok: 2026, miasto: ""});
            }}><h2>Dodaj festiwal</h2><label>Nazwa<input required value={festival.nazwa} onChange={e => setFestival({
                ...festival,
                nazwa: e.target.value
            })}/></label><label>Rok<input type="number" min="1900" max="9999" required value={festival.rok}
                                          onChange={e => setFestival({
                                              ...festival,
                                              rok: e.target.value
                                          })}/></label><label>Miasto<input required value={festival.miasto}
                                                                           onChange={e => setFestival({
                                                                               ...festival,
                                                                               miasto: e.target.value
                                                                           })}/></label>
                <button>Dodaj festiwal</button>
            </form>
            <form className="admin-panel admin-form" onSubmit={e => {
                e.preventDefault();
                submit(() => createScene({...scene, festiwalId: Number(scene.festiwalId)}), "Dodano scenę.");
                setScene({festiwalId: "", nazwa: "", miejsce: ""});
            }}><h2>Dodaj scenę</h2><label>Festiwal<select required value={scene.festiwalId} onChange={e => setScene({
                ...scene,
                festiwalId: e.target.value
            })}>
                <option value="">Wybierz festiwal</option>
                {festivals.map(f => <option key={f.id} value={f.id}>{f.nazwa} · {f.miasto} ({f.rok})</option>)}</select></label><label>Nazwa
                sceny<input required value={scene.nazwa}
                            onChange={e => setScene({...scene, nazwa: e.target.value})}/></label><label>Miejsce<input
                required value={scene.miejsce} onChange={e => setScene({...scene, miejsce: e.target.value})}/></label>
                <button>Dodaj scenę</button>
            </form>
            <form className="admin-panel admin-form" onSubmit={e => {
                e.preventDefault();
                submit(() => createArtist({nazwa: artist}), "Dodano artystę.");
                setArtist("");
            }}><h2>Dodaj artystę</h2><label>Nazwa artysty<input required value={artist}
                                                                onChange={e => setArtist(e.target.value)}/></label>
                <button>Dodaj artystę</button>
            </form>
        </div>
        <div className="admin-columns">
            <section className="admin-panel"><h2>Festiwale ({festivals.length})</h2>{festivals.map(f => <p key={f.id}>
                <b>{f.nazwa}</b><br/>{f.rok} · {f.miasto}</p>)}</section>
            <section className="admin-panel"><h2>Sceny ({scenes.length})</h2>{scenes.map(s => <p key={s.id}>
                <b>{s.nazwa}</b><br/>{s.miejsce}</p>)}</section>
            <section className="admin-panel"><h2>Artyści ({artists.length})</h2>{artists.map(a => <p
                key={a.id}>{a.nazwa}</p>)}</section>
        </div>
    </>;
}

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
        try {
            await setUserBlocked(u.id, !u.zablokowany);
            setSuccess(u.zablokowany ? "Odblokowano użytkownika." : "Zablokowano użytkownika.");
            await load();
        } catch (e) {
            setError(e.message);
        }
    }

    return <><h1>Użytkownicy i bany</h1><p className="admin-lead">Lista kont z możliwością blokowania i
        odblokowywania.</p><Notice error={error} success={success}/>
        <div className="admin-panel">{users.map(u => <div className="review-admin-row" key={u.id}>
            <div><b>{u.email}</b>
                <p>{u.rola} · {u.utworzono} · {u.zablokowany ? "Konto zablokowane" : "Konto aktywne"}</p></div>
            {u.rola === "uzytkownik" && <button className={u.zablokowany ? "" : "danger"}
                                                onClick={() => toggle(u)}>{u.zablokowany ? "Odblokuj" : "Zablokuj"}</button>}
        </div>)}{!users.length && !error && <p>Brak kont.</p>}</div>
    </>
}

function Statistics() {
    const [stats, setStats] = useState(null);
    const [ranking, setRanking] = useState([]);
    const [error, setError] = useState("");
    useEffect(() => {
        Promise.all([getAdminStats(), getAdminRanking()]).then(([s, r]) => {
            setStats(s);
            setRanking(r);
        }).catch(e => setError(e.message));
    }, []);
    return <><h1>Statystyki i dashboard</h1><p className="admin-lead">Dane obliczane po stronie bazy danych.</p><Notice
        error={error}/>{stats && <div
        className="admin-stats">{[["Aktywni użytkownicy", stats.aktywni_uzytkownicy], ["Koncerty", stats.liczba_koncertow], ["Recenzje", stats.liczba_recenzji], ["Oczekujące zgłoszenia", stats.oczekujace_zgloszenia], ["Zdjęcia", stats.liczba_zdjec]].map(([label, value]) =>
        <article key={label}><span>{label}</span><strong>{value ?? 0}</strong></article>)}</div>}
        <div className="admin-panel"><h2>Ranking artystów</h2>{ranking.map((a, i) => <div className="ranking-row"
                                                                                          key={a.id}>
            <b>{i + 1}. {a.nazwa}</b><span>{Number(a.srednia_ocena).toFixed(2)} / 5 · {a.liczba_recenzji} opinii</span>
        </div>)}{!ranking.length && !error && <p>Brak danych do rankingu.</p>}
            <button onClick={() => {
                const rows = [["Artysta", "Średnia ocena", "Liczba opinii"], ...ranking.map(a => [a.nazwa, a.srednia_ocena, a.liczba_recenzji])];
                const csv = rows.map(r => r.map(v => `"${String(v ?? "").replaceAll('"', '""')}"`).join(";")).join("\n");
                const url = URL.createObjectURL(new Blob(["\ufeff" + csv], {type: "text/csv;charset=utf-8"}));
                const a = document.createElement("a");
                a.href = url;
                a.download = "juverate-ranking.csv";
                a.click();
                URL.revokeObjectURL(url);
            }}>Eksportuj ranking CSV
            </button>
        </div>
    </>
}

export default function Admin() {
    const [me, setMe] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const location = useLocation();
    useEffect(() => {
        getMe().then(setMe).catch(e => setError(e.message)).finally(() => setLoading(false));
    }, []);

    async function signOut() {
        try {
            await logout();
        } finally {
            navigate("/logowanie");
        }
    }

    if (loading) return <main className="admin-loading">Sprawdzanie uprawnień...</main>;
    if (!me) return <main className="admin-loading"><p>{error || "Zaloguj się jako administrator."}</p><Link
        to="/logowanie">Przejdź do logowania</Link></main>;
    if (me.rola !== "administrator") return <main className="admin-loading"><h1>Brak uprawnień</h1><p>Panel jest
        dostępny wyłącznie dla administratora.</p><Link to="/">Wróć na stronę główną</Link></main>;
    return <main className="admin-shell">
        <aside className="admin-sidebar">
            <div className="admin-brand">JuveRate <small>ADMIN</small></div>
            <nav>{links.map(([to, label, Icon]) => <Link className={location.pathname === to ? "active" : ""} key={to}
                                                         to={to}><Icon size={18}/>{label}</Link>)}</nav>
            <div className="admin-user"><span>{me.email}</span>
                <button onClick={signOut}><LogOut size={16}/> Wyloguj</button>
            </div>
        </aside>
        <section className="admin-content"><Routes><Route index element={<Dashboard/>}/><Route path="moderacja"
                                                                                               element={<Moderation/>}/><Route
            path="koncerty" element={<ConcertManagement/>}/><Route path="baza" element={<Catalog/>}/><Route
            path="uzytkownicy" element={<UsersPage/>}/><Route path="statystyki" element={<Statistics/>}/><Route path="*"
                                                                                                                element={
                                                                                                                    <Navigate
                                                                                                                        to="/admin"
                                                                                                                        replace/>}/></Routes>
        </section>
    </main>
}
