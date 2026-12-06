import {useEffect, useRef, useState} from "react";
import {deleteReviewPhoto, getReviewPhotos} from "../api/api";

export default function ReviewPhotos({reviewId, revision, canDelete = false}) {
    const [photos, setPhotos] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [error, setError] = useState("");
    const [deleting, setDeleting] = useState(false);
    const dialog = useRef(null);

    useEffect(() => {
        let active = true;

        getReviewPhotos(reviewId)
            .then(items => {
                if (active) {
                    setPhotos(items);
                    setError("");
                }
            })
            .catch(e => {
                if (active) setError(e.message);
            });

        return () => { active = false; };
    }, [reviewId, revision]);

    const selectedIndex = photos.findIndex(photo => photo.id === selectedId);
    const selectedPhoto = photos[selectedIndex];

    function openPhoto(photoId) {
        setSelectedId(photoId);
        dialog.current?.showModal();
    }

    function movePhoto(direction) {
        if (selectedIndex < 0) return;

        const nextPhoto = photos[selectedIndex + direction];
        if (nextPhoto) setSelectedId(nextPhoto.id);
    }

    function handlePreviewKeyDown(event) {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            movePhoto(event.key === "ArrowLeft" ? -1 : 1);
        }
    }

    async function removePhoto(photoId) {
        setDeleting(true);
        setError("");

        try {
            await deleteReviewPhoto(photoId);
            setPhotos(current => current.filter(photo => photo.id !== photoId));
        } catch (e) {
            setError(e.message);
        } finally {
            setDeleting(false);
        }
    }

    if (!photos.length && !error) return null;

    return (
        <section className="review-gallery" aria-label="Zdjęcia z koncertu">
            {error && <p role="alert" className="form-error">{error}</p>}

            {photos.length > 0 && (
                <ul className="review-gallery-list">
                    {photos.map((photo, index) => (
                        <li key={photo.id}>
                            <button
                                type="button"
                                className="review-gallery-thumbnail"
                                aria-label={`Powiększ zdjęcie ${index + 1}`}
                                onClick={() => openPhoto(photo.id)}
                            >
                                <img src={photo.url} alt="" loading="lazy" />
                            </button>

                            {canDelete && (
                                <button
                                    type="button"
                                    className="review-gallery-remove"
                                    disabled={deleting}
                                    onClick={() => removePhoto(photo.id)}
                                >
                                    Usuń zdjęcie
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            <dialog
                ref={dialog}
                className="review-gallery-dialog"
                aria-label="Powiększone zdjęcie"
                onClose={() => setSelectedId(null)}
                onKeyDown={handlePreviewKeyDown}
            >
                <button
                    type="button"
                    aria-label="Zamknij podgląd zdjęcia"
                    onClick={() => dialog.current?.close()}
                    autoFocus
                >
                    ×
                </button>

                {selectedPhoto && (
                    <>
                        <img
                            src={selectedPhoto.url}
                            alt={`Zdjęcie ${selectedIndex + 1} z koncertu`}
                        />

                        {photos.length > 1 && (
                            <div className="review-gallery-controls">
                                <button
                                    type="button"
                                    aria-label="Poprzednie zdjęcie"
                                    disabled={selectedIndex === 0}
                                    onClick={() => movePhoto(-1)}
                                >
                                    ←
                                </button>

                                <span aria-live="polite">
                                    {selectedIndex + 1} / {photos.length}
                                </span>

                                <button
                                    type="button"
                                    aria-label="Następne zdjęcie"
                                    disabled={selectedIndex === photos.length - 1}
                                    onClick={() => movePhoto(1)}
                                >
                                    →
                                </button>
                            </div>
                        )}
                    </>
                )}
            </dialog>
        </section>
    );
}