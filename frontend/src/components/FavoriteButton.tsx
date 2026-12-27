import React from "react";
import { Heart } from "lucide-react";
import { useFavorites } from "../context/FavoritesContext";

const FavoriteButton: React.FC<{ dinnerId: number; className?: string }> = ({ dinnerId, className = "" }) => {
  const { favorites, toggleFavorite } = useFavorites();
  const isFavorite = favorites.includes(dinnerId);

  return (
    <button
      type="button"
      onClick={() => toggleFavorite(dinnerId)}
      aria-pressed={isFavorite}
      aria-label="Suosikki"
      className={`flex h-11 w-11 items-center justify-center rounded-full bg-page text-accent shadow-md transition-transform active:scale-90 ${className}`}
    >
      <Heart className="h-5 w-5" fill={isFavorite ? "currentColor" : "none"} aria-hidden />
    </button>
  );
};

export default FavoriteButton;
