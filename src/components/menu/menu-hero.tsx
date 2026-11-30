import { Star } from "lucide-react";

import { brandInitials } from "@/components/menu/scan-screen";

/** Cover of the restaurant at the top of the menu (§4). */
export function MenuHero({
  restaurant,
  subtitle,
  rating,
}: {
  restaurant: { name: string; cover_image_url: string | null };
  subtitle: string;
  rating: number | null;
}) {
  return (
    <section className={`menu-hero ${restaurant.cover_image_url ? "" : "no-cover"}`}>
      {restaurant.cover_image_url ? (
        <img src={restaurant.cover_image_url} alt="" className="menu-hero-image" />
      ) : (
        <span className="menu-hero-initials" aria-hidden>
          {brandInitials(restaurant.name)}
        </span>
      )}
      <div className="menu-hero-overlay">
        <div>
          <h1>{restaurant.name}</h1>
          <p>{subtitle}</p>
        </div>
        {rating !== null ? (
          <span className="menu-hero-rating" aria-label={`Note moyenne ${rating} sur 5`}>
            <Star size={14} fill="currentColor" aria-hidden />
            {rating.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
          </span>
        ) : null}
      </div>
    </section>
  );
}
