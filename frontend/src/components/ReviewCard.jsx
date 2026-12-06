
import "./ReviewCard.css";

function RatingRow({ label, value }) {
    const rating = Number(value);

    const valid =
        value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(rating) &&
        rating >= 0 &&
        rating <= 5;

    return (
        <div className="review-rating-row">
            <span>{label}</span>
            <strong>
                {valid ? `${rating.toFixed(1)} / 5` : "Brak oceny"}
            </strong>
        </div>
    );
}

export default function ReviewCard({review, children, ...props}) {
    const r = review ?? props;

    const ratings = [
        r.ocenaWystepu,
        r.ocenaNaglosnienia,
        r.ocenaAtmosfery
    ]
        .filter(value =>
            value !== null &&
            value !== undefined &&
            value !== "" &&
            Number.isFinite(Number(value)) &&
            Number(value) >= 0 &&
            Number(value) <= 5
        )
        .map(Number);

    const average = ratings.length
        ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length
        : null;

    const roundedAverage = average !== null
        ? Math.round(average)
        : 0;

    return (
        <article className="review-card">
            <div className="review-card-header">
                <div>
                    <h3>{r.email || "Użytkownik"}</h3>

                    {r.utworzono && (
                        <span className="review-date">
                            {new Date(r.utworzono).toLocaleDateString("pl-PL")}
                        </span>
                    )}
                </div>

                <div className="review-total">
                    <span>Ocena całkowita</span>

                    <strong>
                        {average !== null
                            ? `${average.toFixed(1)} / 5`
                            : "—"}
                    </strong>

                    <span className="review-stars">
                        {average !== null
                            ? "★".repeat(roundedAverage) +
                            "☆".repeat(5 - roundedAverage)
                            : "Brak ocen"}
                    </span>
                </div>
            </div>

            <div className="review-ratings">
                <RatingRow
                    label="Ocena występu"
                    value={r.ocenaWystepu}
                />

                <RatingRow
                    label="Ocena nagłośnienia"
                    value={r.ocenaNaglosnienia}
                />

                <RatingRow
                    label="Ocena atmosfery"
                    value={r.ocenaAtmosfery}
                />
            </div>

            <p className="review-content">
                {r.tresc || "Brak treści opinii."}
            </p>
            {children}
        </article>
    );
}
