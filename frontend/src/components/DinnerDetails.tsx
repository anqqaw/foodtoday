import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Minus, Plus, ShoppingCart } from "lucide-react";
import { addToShoppingList, Dinner, fetchDinnerDetails } from "../helpers/api";
import { formatTimes, formatQty } from "../helpers/format";
import { useToast } from "../context/ToastContext";
import DinnerImage from "./DinnerImage";
import FavoriteButton from "./FavoriteButton";
import StatusMessage from "./StatusMessage";

const MAX_SERVES = 20;

const DinnerDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useToast();

  const [dinner, setDinner] = useState<Dinner | null>(null);
  const [failed, setFailed] = useState(false);
  const [serves, setServes] = useState(0);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [isAdding, setIsAdding] = useState(false);

  const loadDinner = useCallback(async () => {
    if (!id) return;
    setFailed(false);
    try {
      const details = await fetchDinnerDetails(id);
      setDinner(details);
      setServes(details.serves);
      setDoneSteps([]);
    } catch (error) {
      console.error("Error loading dinner details:", error);
      setFailed(true);
    }
  }, [id]);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadDinner();
  }, [loadDinner]);

  // "default" is the first page of the visit: there is nothing in the app to go back to
  const goBack = () => (location.key === "default" ? navigate("/dinners") : navigate(-1));

  const toggleStep = (step: number) =>
    setDoneSteps((prev) => (prev.includes(step) ? prev.filter((s) => s !== step) : [...prev, step]));

  const handleAdd = async () => {
    if (!dinner) return;
    setIsAdding(true);
    try {
      const { added } = await addToShoppingList(dinner.id, serves);
      showToast({
        message: added === 1 ? "Lisätty 1 tuote" : `Lisätty ${added} tuotetta`,
        link: { to: "/shoppinglist", label: "Avaa ostoslista" },
      });
    } catch (error) {
      console.error("Error adding to shopping list:", error);
      showToast({ message: "Lisäys ei onnistunut. Yritä uudelleen." });
    } finally {
      setIsAdding(false);
    }
  };

  if (failed) {
    return (
      <StatusMessage title="Reseptiä ei saatu avattua" action={{ label: "Yritä uudelleen", onClick: loadDinner }}>
        Resepti on voitu poistaa, tai verkkoyhteys pätkii.
      </StatusMessage>
    );
  }

  if (!dinner) {
    return <div className="h-[45dvh] animate-pulse bg-line" role="status" aria-label="Haetaan reseptiä" />;
  }

  const scale = dinner.serves > 0 ? serves / dinner.serves : 1;
  const stepperButton =
    "flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface transition-colors hover:border-accent disabled:pointer-events-none disabled:opacity-40";

  return (
    <article className="pb-12">
      <div className="relative">
        <DinnerImage dinner={dinner} className="h-[42dvh] w-full md:h-[52dvh]" />
        <button
          type="button"
          onClick={goBack}
          aria-label="Takaisin"
          className="absolute top-4 left-4 flex h-11 w-11 items-center justify-center rounded-full bg-page shadow-md"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </button>
        <FavoriteButton dinnerId={dinner.id} className="absolute top-4 right-4" />
      </div>

      <div className="mx-auto max-w-5xl px-5 pt-7 md:px-8">
        <h1 className="text-3xl leading-tight font-bold tracking-tight break-words hyphens-auto md:text-5xl">{dinner.title}</h1>
        <p className="mt-3 text-muted">
          {formatTimes(dinner)}
        </p>

        <div className="mt-10 grid gap-12 md:grid-cols-[2fr_3fr] md:gap-14">
          <section>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">Ainekset</h2>
              <div className="flex items-center gap-2" role="group" aria-label="Annosmäärä">
                <button type="button" aria-label="Vähemmän annoksia" disabled={serves <= 1} onClick={() => setServes(serves - 1)} className={stepperButton}>
                  <Minus className="h-4 w-4" aria-hidden />
                </button>
                <span aria-live="polite" className="w-16 text-center font-medium tabular-nums">{serves} hlö</span>
                <button type="button" aria-label="Enemmän annoksia" disabled={serves >= MAX_SERVES} onClick={() => setServes(serves + 1)} className={stepperButton}>
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>

            <ul className="mt-4 divide-y divide-line border-y border-line">
              {(dinner.ingredients ?? []).map((ingredient, index) => (
                <li key={index} className="flex gap-4 py-2.5">
                  <span className="w-20 shrink-0 font-semibold text-accent tabular-nums">
                    {ingredient.qty ? `${formatQty(ingredient.qty, scale)} ${ingredient.unit ?? ""}` : ""}
                  </span>
                  <span className="min-w-0 break-words">{ingredient.name}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={handleAdd}
              disabled={isAdding}
              className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-brand font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-60"
            >
              <ShoppingCart className="h-5 w-5" aria-hidden />
              Lisää ostoslistalle
            </button>
          </section>

          <section>
            <h2 className="flex h-11 items-center text-xl font-bold">Vaiheet</h2>
            <p className="mt-1 text-sm text-muted">Merkitse vaihe tehdyksi napauttamalla.</p>
            <ol className="mt-3 space-y-1">
              {(dinner.steps ?? []).map((step, index) => {
                const isDone = doneSteps.includes(index);
                return (
                  <li key={index}>
                    <button
                      type="button"
                      aria-pressed={isDone}
                      onClick={() => toggleStep(index)}
                      className="-mx-3 flex w-[calc(100%+1.5rem)] gap-4 rounded-xl px-3 py-3 text-left transition-colors hover:bg-surface"
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums ${isDone ? "border-done bg-done text-page" : "border-line text-accent"
                          }`}
                      >
                        {isDone ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> : index + 1}
                      </span>
                      <span className={`min-w-0 pt-0.5 text-lg leading-relaxed break-words ${isDone ? "text-muted line-through" : ""}`}>{step}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </div>
    </article>
  );
};

export default DinnerDetails;
