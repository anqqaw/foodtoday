import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import { ArrowDown } from "lucide-react";
import { fetchRandomDinner, Dinner } from "../helpers/api";
import { formatMinutes } from "../helpers/format";
import DinnerImage from "./DinnerImage";
import FavoriteButton from "./FavoriteButton";
import StatusMessage from "./StatusMessage";

// How many of the latest suggestions are kept from coming up again
const EXCLUDE_LATEST = 30;
// How many suggestions are kept ready below the current one
const KEEP_AHEAD = 2;

// Survives a visit to the recipe, so going back shows the same suggestion
let saved: { dinners: Dinner[]; index: number } = { dinners: [], index: 0 };

/** Full-screen suggestions, one below the other, with more loaded while scrolling. */
const TodayView: React.FC = () => {
  // Coming from the circle starts afresh; the browser's back button returns to where the user was
  const navigationType = useNavigationType();
  const [isFresh] = useState(navigationType !== "POP");
  // The home page hands over the dinner it has in its background
  const firstDinner: Dinner | null | undefined = useLocation().state?.dinner;
  const [dinners, setDinners] = useState<Dinner[]>(
    isFresh ? (firstDinner ? [firstDinner] : []) : saved.dinners
  );
  const [index, setIndex] = useState(isFresh ? 0 : saved.index);
  const [failed, setFailed] = useState(false);
  const isLoading = useRef(false);
  const feed = useRef<HTMLDivElement>(null);
  const startIndex = useRef(index);

  useLayoutEffect(() => {
    if (feed.current) feed.current.scrollTop = startIndex.current * feed.current.clientHeight;
  }, []);

  const loadMore = useCallback(async () => {
    if (isLoading.current) return;
    isLoading.current = true;
    setFailed(false);
    try {
      const dinner = await fetchRandomDinner(dinners.slice(-EXCLUDE_LATEST).map(({ id }) => id));
      isLoading.current = false;
      setDinners((prev) => [...prev, dinner]);
    } catch (error) {
      console.error("Error fetching random dinner:", error);
      isLoading.current = false;
      setFailed(true);
    }
  }, [dinners]);

  useEffect(() => {
    if (dinners.length - 1 - index < KEEP_AHEAD) loadMore();
  }, [index, dinners.length, loadMore]);

  useEffect(() => {
    saved = { dinners, index };
  }, [dinners, index]);

  const handleScroll = () => {
    if (feed.current) setIndex(Math.round(feed.current.scrollTop / feed.current.clientHeight));
  };

  const scrollBy = useCallback((screens: number) => {
    feed.current?.scrollBy({ top: screens * feed.current.clientHeight, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      scrollBy(event.key === "ArrowDown" ? 1 : -1);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [scrollBy]);

  return (
    <div
      ref={feed}
      onScroll={handleScroll}
      className={`h-[calc(100dvh-var(--nav-height))] snap-y snap-mandatory overflow-y-auto overscroll-contain ${isFresh ? "animate-open-circle" : ""}`}
    >
      <h1 className="sr-only">Ruokaehdotukset</h1>

      {dinners.map((dinner, position) => (
        <section key={position} aria-label={dinner.title} className="relative h-full snap-start snap-always overflow-hidden">
          <DinnerImage dinner={dinner} className="absolute inset-0 h-full w-full" />
          <FavoriteButton dinnerId={dinner.id} className="absolute top-4 right-4" />

          <div className="absolute inset-x-0 bottom-0 bg-page/55 px-6 backdrop-brightness-150 dark:backdrop-brightness-50 pt-6 pb-5">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="text-3xl leading-tight font-bold tracking-tight break-words hyphens-auto md:text-5xl">
                {dinner.title}
              </h2>
              <dl className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1">
                {[
                  ["Valmistelu", formatMinutes(dinner.preparationTime)],
                  ["Yhteensä", formatMinutes(dinner.totalTime)],
                  ["Annoksia", dinner.serves],
                ].map(([label, value]) => (
                  <div key={label} className="flex gap-1.5">
                    <dt>{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 flex justify-center gap-3">
                <Link
                  to={`/dinner/${dinner.id}`}
                  className="flex h-12 max-w-sm flex-1 items-center justify-center rounded-xl bg-brand font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
                >
                  Tehdään tämä
                </Link>
                <button
                  type="button"
                  onClick={() => scrollBy(1)}
                  aria-label="Seuraava ehdotus"
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface transition-colors hover:border-accent"
                >
                  <ArrowDown className="h-5 w-5" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </section>
      ))}

      {failed ? (
        <section className="flex h-full snap-start items-center">
          <StatusMessage title="Ehdotusta ei saatu haettua" action={{ label: "Yritä uudelleen", onClick: loadMore }}>
            Tarkista verkkoyhteys ja kokeile uudelleen.
          </StatusMessage>
        </section>
      ) : (
        dinners.length === 0 && <div className="h-full bg-brand" role="status" aria-label="Haetaan ehdotusta" />
      )}
    </div>
  );
};

export default TodayView;
