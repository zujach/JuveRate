const API_URL = "/api";

async function request(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options, credentials: "include",
        headers: {...(!(typeof FormData !== "undefined" && options.body instanceof FormData) && options.body ? {"Content-Type": "application/json"} : {}), ...options.headers},
    });
    const text = await response.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            throw new Error("Serwer zwrócił nieprawidłową odpowiedź.");
        }
    }
    if (!response.ok) throw new Error(data?.error || data?.blad || data?.message || `Błąd HTTP: ${response.status}`);
    return data;
}

const json = (method, body) => ({method, body: JSON.stringify(body)});
export const getConcerts = (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null));
    return request(`/concerts${q.size ? `?${q}` : ""}`);
};
export const getConcert = id => request(`/concerts/${id}`);
export const createConcert = data => request("/concerts", json("POST", data));
export const updateConcert = (id, data) => request(`/concerts/${id}`, json("PUT", data));
export const deleteConcert = id => request(`/concerts/${id}`, {method: "DELETE"});
export const getReviews = (concertId, includeHidden = false, includeOwn = false) => {
    const params = new URLSearchParams();

    if (concertId) params.set("concertId", concertId);
    if (includeHidden) params.set("includeHidden", "true");
    if (includeOwn) params.set("includeOwn", "true");

    const query = params.toString();
    return request(`/reviews${query ? `?${query}` : ""}`);
};
export const createReview = data => request("/reviews", json("POST", data));
export const updateReview = (id, data) => request(`/reviews/${id}`, json("PUT", data));
export const deleteReview = id => request(`/reviews/${id}`, {method: "DELETE"});
export const setReviewVisibility = (id, widoczna) => request(`/reviews/${id}/visibility`, json("POST", {widoczna}));
export const getArtists = (q = "") => request(`/artists${q ? `?q=${encodeURIComponent(q)}` : ""}`);
export const getFestivals = (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null));
    return request(`/festivals${q.size ? `?${q}` : ""}`);
};
export const getScenes = festivalId => request(`/scenes${festivalId ? `?festivalId=${festivalId}` : ""}`);
export const getReports = () => request("/reports");
export const updateReport = (id, action) => request(`/reports/${id}`, json("PUT", {action}));
export const createReport = data => request("/reports", json("POST", data));
export const login = (email, haslo) => request("/auth/login", json("POST", {email, haslo}));
export const register = (email, haslo) => request("/auth/register", json("POST", {email, haslo}));
export const getMe = () => request("/auth/me");
export const logout = () => request("/auth/logout", {method: "POST"});

// Operacje dostępne wyłącznie dla administratora
export const getAdminUsers = () => request('/admin/users');
export const setUserBlocked = (id, zablokowany) => request(`/admin/users/${id}/block`, json('PUT', {zablokowany}));
export const createAdminUser = data => request('/admin/users', json('POST', data));
export const createFestival = data => request('/admin/festivals', json('POST', data));
export const createScene = data => request('/admin/scenes', json('POST', data));
export const createArtist = data => request('/admin/artists', json('POST', data));
export const updateArtist = (id, data) => request(`/admin/artists/${id}`, json('PUT', data));
export const deleteArtist = id => request(`/admin/artists/${id}`, {method: 'DELETE'});
export const updateFestival = (id, data) => request(`/admin/festivals/${id}`, json('PUT', data));
export const deleteFestival = id => request(`/admin/festivals/${id}`, {method: 'DELETE'});
export const updateScene = (id, data) => request(`/admin/scenes/${id}`, json('PUT', data));
export const deleteScene = id => request(`/admin/scenes/${id}`, {method: 'DELETE'});
export const getAdminStats = () => request('/admin/stats');
export const getAdminRanking = () => request('/admin/ranking');
export const getReviewPhotos = reviewId => request(`/photos?recenzjaId=${reviewId}`);

export async function uploadReviewPhoto(reviewId, file) {
    const body = new FormData();
    body.append('recenzjaId', String(reviewId));
    body.append('file', file);
    return request('/photos', {method: 'POST', body});
}
export const deleteReviewPhoto = id =>
    request(`/photos/${id}`, {method: "DELETE"});

export function uploadConcertCover(concertId, file) {
    const body = new FormData();
    body.append("file", file);

    return request(`/concerts/${concertId}/cover`, {
        method: "POST",
        body
    });
}
