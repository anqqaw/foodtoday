import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSwipeable } from "react-swipeable";
import { ArrowDown, ArrowUp } from "lucide-react";
import { fetchRandomDinner, Dinner } from "../helpers/api";
import { formatTimes } from "../helpers/format";
import DinnerImage from "./DinnerImage";
import FavoriteButton from "./FavoriteButton";
import StatusMessage from "./StatusMessage";

// How many of the latest suggestions are kept from coming up again
const EXCLUDE_LATEST = 30;

// Survives a visit to the recipe, so coming back shows the same suggestion
let saved: { dinners: Dinner[]; index: number } = { dinners: [], index: 0 };

const TodayView: React.FC = () => {
  const [dinners, setDinners] = useState<Dinner[]>(saved.dinners);
  const [index, setIndex] = useState(saved.index);
  const [direction, setDirection] = useState<"next" | "previous">("next");
  const [failed, setFailed] = useState(false);
  const isLoading = useRef(false);

  const loadMore = useCallback(async () => {
    if (isLoading.current) return;
    isLoading.current = true;
    setFailed(false);
    try {
      const excludeIds = dinners.slice(-EXCLUDE_LATEST).map((dinner) => dinner.id);
      const dinner = await fetchRandomDinner(excludeIds);
      if (dinner.images?.[0]) new Image().src = dinner.images[0];
      isLoading.current = false;
      setDinners((prev) => [...prev, dinner]);
    } catch (error) {
      console.error("Error fetching random dinner:", error);
      isLoading.current = false;
      setFailed(true);
    }
  }, [dinners]);

  // Always keep one suggestion ready ahead of the current one
  useEffect(() => {
    if (index >= dinners.length - 1) loadMore();
  }, [index, dinners.length, loadMore]);

  useEffect(() => {
    saved = { dinners, index };
  }, [dinners, index]);

  const hasNext = index < dinners.length - 1;
  const hasPrevious = index > 0;

  const showNext = useCallback(() => {
    if (hasNext) {
      setDirection("next");
      setIndex(index + 1);
    } else {
      loadMore();
    }
  }, [hasNext, index, loadMore]);

  const showPrevious = useCallback(() => {
    if (!hasPrevious) return;
    setDirection("previous");
    setIndex(index - 1);
  }, [hasPrevious, index]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowDown") showNext();
      else if (event.key === "ArrowUp") showPrevious();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [showNext, showPrevious]);

  const swipeHandlers = useSwipeable({
    onSwipedUp: showNext,
    onSwipedDown: showPrevious,
    preventScrollOnSwipe: true,
    trackMouse: true,
  });

  const dinner = dinners[index];

  if (!dinner) {
    return failed ? (
      <StatusMessage title="Ehdotusta ei saatu haettua" action={{ label: "Yritä uudelleen", onClick: loadMore }}>
        Tarkista verkkoyhteys ja kokeile uudelleen.
      </StatusMessage>
    ) : (
      <div className="h-[calc(100dvh-var(--nav-height))] animate-pulse bg-line" role="status" aria-label="Haetaan ehdotusta" />
    );
  }

  return (
    <div
      {...swipeHandlers}
      className="flex h-[calc(100dvh-var(--nav-height))] flex-col overflow-hidden select-none md:flex-row"
    >
      <div className="relative min-h-0 flex-1 overflow-hidden md:flex-[3]">
        <DinnerImage
          key={index}
          dinner={dinner}
          className={`absolute inset-0 h-full w-full ${direction === "next" ? "animate-from-below" : "animate-from-above"}`}
        />
        <FavoriteButton dinnerId={dinner.id} className="absolute top-4 right-4" />
      </div>

      <section className="flex flex-col px-6 pt-6 pb-5 md:flex-[2] md:justify-center md:px-10 lg:px-14">
        <p className="text-muted">Mitä tänään syötäisiin?</p>
        <h1 aria-live="polite" className="mt-1 text-3xl leading-tight font-bold tracking-tight break-words hyphens-auto lg:text-5xl">
          {dinner.title}
        </h1>
        <p className="mt-3 text-muted">
          {formatTimes(dinner)}
        </p>

        <div className="mt-6 flex gap-3">
          <Link
            to={`/dinner/${dinner.id}`}
            draggable={false}
            className="flex h-12 flex-1 items-center justify-center rounded-xl bg-brand font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
          >
            Tehdään tämä
          </Link>
          <button
            type="button"
            onClick={showPrevious}
            disabled={!hasPrevious}
            aria-label="Edellinen ehdotus"
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface transition-colors hover:border-accent disabled:pointer-events-none disabled:opacity-40"
          >
            <ArrowUp className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={showNext}
            aria-label="Seuraava ehdotus"
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface transition-colors hover:border-accent"
          >
            <ArrowDown className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <p className="mt-4 text-center text-sm text-muted md:text-left" role={failed ? "alert" : undefined}>
          {failed ? (
            "Seuraavaa ehdotusta ei saatu haettua. Yritä uudelleen."
          ) : (
            <>
              <span className="md:hidden">Pyyhkäise ylös, niin saat uuden ehdotuksen</span>
              <span className="hidden md:inline">Selaa ehdotuksia myös nuolinäppäimillä</span>
            </>
          )}
        </p>
      </section>
    </div>
  );
};

export default TodayView;
