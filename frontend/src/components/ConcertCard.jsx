import { Star, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import "./ConcertCard.css";

function ConcertCard({ concert }) {
    const artist = concert.artist || concert.artysta || "Artysta";
    const festival = concert.festival || concert.festiwal || "Festiwal";
    const date = concert.date
        || [concert.dataKoncertu, concert.godzina].filter(Boolean).join(" · ");
    const rating = concert.rating ?? concert.sredniaOcena;

    return (
        <article className="concert-card">
            <div className="concert-image">
                {concert.image ? (
                    <img
                        src={concert.image}
                        alt={`Okładka koncertu ${artist}`}
                        loading="lazy"
                    />
                ) : (
                    <div className="concert-image-placeholder" aria-hidden="true" />
                )}

                <div className="concert-rating">
                    <Star size={16} fill="currentColor" />
                    <span>{rating == null ? "—" : Number(rating).toFixed(1)}</span>
                </div>
            </div>

            <div className="concert-info">
                <p className="concert-festival">{festival}</p>
                <h3>{artist}</h3>

                <div className="concert-date">
                    <CalendarDays size={16} />
                    <span>{date}</span>
                </div>

                <Link to={`/koncerty/${concert.id}`} className="concert-card-button">
                    Zobacz opinie
                </Link>
            </div>
        </article>
    );
}

export default ConcertCard;