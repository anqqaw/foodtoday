import React, { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Heart, Search } from "lucide-react";
import { searchDinners, Dinner } from "../helpers/api";
import { formatMinutes } from "../helpers/format";
import { useFavorites } from "../context/FavoritesContext";
import DinnerImage from "./DinnerImage";
import FavoriteButton from "./FavoriteButton";
import StatusMessage from "./StatusMessage";

const PREP_TIMES = [15, 30, 45, 60];

const chipClass = (active: boolean) =>
  `flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${active ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface hover:border-accent"
  }`;

const DinnerList: React.FC = () => {
  // Filters live in the URL so they are still there when returning from a recipe
  const [searchParams, setSearchParams] = useSearchParams();
  const maxPrepTime = Number(searchParams.get("prep")) || undefined;
  const onlyFavorites = searchParams.get("fav") === "1";
  // Router updates are deferred, so the input needs a state of its own to keep up with typing
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  const [dinners, setDinners] = useState<Dinner[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { favorites } = useFavorites();

  const setParam = useCallback(
    (key: string, value: string | undefined) =>
      setSearchParams(
        (prev) => {
          if (value) prev.set(key, value);
          else prev.delete(key);
          return prev;
        },
        { replace: true }
      ),
    [setSearchParams]
  );

  useEffect(() => {
    let isStale = false;
    const timeout = window.setTimeout(async () => {
      try {
        const found = await searchDinners(query, { maxPrepTime });
        if (isStale) return;
        setDinners(found);
        setFailed(false);
      } catch (error) {
        console.error("Error fetching dinners:", error);
        if (!isStale) setFailed(true);
      }
    }, query ? 250 : 0);

    return () => {
      isStale = true;
      clearTimeout(timeout);
    };
  }, [query, maxPrepTime, attempt]);

  const clearFilters = () => {
    setQuery("");
    setSearchParams({}, { replace: true });
  };

  const visible = dinners?.filter((dinner) => !onlyFavorites || favorites.includes(dinner.id));
  const hasFilters = Boolean(query || maxPrepTime || onlyFavorites);

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 pb-10 md:px-8">
      <h1 className="text-3xl font-bold tracking-tight">Reseptit</h1>

      <div className="relative mt-5">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setParam("q", e.target.value);
          }}
          placeholder="Hae ruokaa nimellä"
          aria-label="Hae ruokaa nimellä"
          className="h-12 w-full rounded-xl border border-line bg-surface pr-4 pl-12 placeholder:text-muted"
        />
      </div>

      <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-1 md:mx-0 md:px-0">
        <button
          type="button"
          aria-pressed={onlyFavorites}
          onClick={() => setParam("fav", onlyFavorites ? undefined : "1")}
          className={chipClass(onlyFavorites)}
        >
          <Heart className="h-4 w-4" fill={onlyFavorites ? "currentColor" : "none"} aria-hidden />
          Suosikit
        </button>
        {PREP_TIMES.map((time) => (
          <button
            key={time}
            type="button"
            aria-pressed={maxPrepTime === time}
            aria-label={`Valmistelu enintään ${time} min`}
            onClick={() => setParam("prep", maxPrepTime === time ? undefined : String(time))}
            className={chipClass(maxPrepTime === time)}
          >
            Valmistelu ≤ {time} min
          </button>
        ))}
      </div>

      {failed ? (
        <StatusMessage title="Reseptejä ei saatu haettua" action={{ label: "Yritä uudelleen", onClick: () => setAttempt(attempt + 1) }}>
          Tarkista verkkoyhteys ja kokeile uudelleen.
        </StatusMessage>
      ) : visible?.length === 0 ? (
        <StatusMessage
          title={onlyFavorites && favorites.length === 0 ? "Ei vielä suosikkeja" : "Ei osumia"}
          action={hasFilters ? { label: "Näytä kaikki reseptit", onClick: clearFilters } : undefined}
        >
          {onlyFavorites && favorites.length === 0
            ? "Paina sydäntä reseptin kohdalla, niin löydät sen täältä."
            : "Kokeile toista hakusanaa tai väljempää rajausta."}
        </StatusMessage>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-3 lg:gap-x-6 xl:grid-cols-4">
          {visible
            ? visible.map((dinner) => (
              <li key={dinner.id} className="relative">
                <Link to={`/dinner/${dinner.id}`} className="group block rounded-xl">
                  <div className="aspect-[4/3] overflow-hidden rounded-xl">
                    <DinnerImage
                      dinner={dinner}
                      lazy
                      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <h2 className="mt-3 leading-snug font-semibold break-words hyphens-auto group-hover:text-accent">{dinner.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {formatMinutes(dinner.totalTime)}
                    {dinner.preparationTime < dinner.totalTime && `, valmistelu ${formatMinutes(dinner.preparationTime)}`}
                  </p>
                </Link>
                <FavoriteButton dinnerId={dinner.id} className="absolute top-2 right-2" />
              </li>
            ))
            : Array.from({ length: 8 }, (_, i) => (
              <li key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-line" />
            ))}
        </ul>
      )}
    </div>
  );
};

export default DinnerList;
