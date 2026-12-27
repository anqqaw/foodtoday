import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Dinner, fetchRandomDinner } from "../helpers/api";

/** The photo in the background is the first suggestion that opens from the circle. */
const HomeView: React.FC = () => {
  const [dinner, setDinner] = useState<Dinner | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    let isStale = false;
    fetchRandomDinner()
      .then((found) => !isStale && setDinner(found))
      .catch((error) => console.error("Error fetching background dinner:", error));
    return () => {
      isStale = true;
    };
  }, []);

  return (
    <div className="relative flex h-[calc(100dvh-var(--nav-height))] items-center justify-center overflow-hidden">
      {dinner?.images?.[0] && (
        <div aria-hidden className={`absolute inset-0 transition-opacity duration-1000 ${imageLoaded ? "" : "opacity-0"}`}>
          <img
            src={dinner.images[0]}
            alt=""
            onLoad={() => setImageLoaded(true)}
            className="h-full w-full scale-110 object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-b from-black/60 via-black/15 to-black/75" />
        </div>
      )}

      <h1 className="relative">
        <Link
          to="/today"
          state={{ dinner }}
          aria-label="FoodToday, näytä ruokaehdotukset"
          className="flex h-[min(15rem,60vw,45dvh)] w-[min(15rem,60vw,45dvh)] items-center justify-center rounded-full bg-brand text-3xl font-bold tracking-tight text-brand-ink shadow-2xl transition-[scale,background-color] duration-300 hover:scale-105 hover:bg-brand-hover active:scale-95 md:text-4xl"
        >
          FoodToday
        </Link>
      </h1>
    </div>
  );
};

export default HomeView;
