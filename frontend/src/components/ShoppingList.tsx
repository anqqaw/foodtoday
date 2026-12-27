import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import {
  clearShoppingList,
  createShoppingListItem,
  deleteFromShoppingList,
  fetchShoppingList,
  ShoppingListItem,
  toggleItemCompleted,
} from "../helpers/api";
import { useToast } from "../context/ToastContext";
import ShoppingListItemCard from "./ShoppingListItemCard";
import StatusMessage from "./StatusMessage";

const ShoppingList: React.FC = () => {
  const [items, setItems] = useState<ShoppingListItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [newItemTitle, setNewItemTitle] = useState("");
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const showToast = useToast();

  const loadItems = useCallback(async () => {
    try {
      setItems((await fetchShoppingList()).shoppingList);
      setFailed(false);
    } catch (error) {
      console.error("Error loading shopping list:", error);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  // Show the change right away; if saving it fails, go back to what the server has
  const saveChange = async (
    change: (items: ShoppingListItem[]) => ShoppingListItem[],
    save: () => Promise<unknown>
  ) => {
    setItems((prev) => prev && change(prev));
    try {
      await save();
    } catch (error) {
      console.error("Error saving shopping list:", error);
      showToast({ message: "Muutos ei tallentunut. Yritä uudelleen." });
      loadItems();
    }
  };

  const handleToggle = (id: number) =>
    saveChange(
      (prev) => prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)),
      () => toggleItemCompleted(id)
    );

  const handleDelete = (id: number) =>
    saveChange((prev) => prev.filter((item) => item.id !== id), () => deleteFromShoppingList(id));

  const handleClearCompleted = () =>
    saveChange((prev) => prev.filter((item) => !item.completed), () => clearShoppingList(true));

  const handleClearAll = () => {
    setIsConfirmingClear(false);
    saveChange(() => [], () => clearShoppingList());
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newItemTitle.trim();
    if (!title) return;

    setNewItemTitle("");
    try {
      const item = await createShoppingListItem(title);
      setItems((prev) => [...(prev ?? []), item]);
    } catch (error) {
      console.error("Error adding new item:", error);
      setNewItemTitle(title);
      showToast({ message: "Lisäys ei onnistunut. Yritä uudelleen." });
    }
  };

  const remaining = items?.filter((item) => !item.completed) ?? [];
  const completed = items?.filter((item) => item.completed) ?? [];

  const renderItems = (list: ShoppingListItem[]) => (
    <ul className="space-y-2">
      {list.map((item) => (
        <ShoppingListItemCard key={item.id} item={item} onDelete={handleDelete} onToggle={handleToggle} />
      ))}
    </ul>
  );

  return (
    <div className="mx-auto max-w-2xl px-5 pt-8 pb-10 md:px-8">
      <h1 className="text-3xl font-bold tracking-tight">Ostoslista</h1>

      {failed ? (
        <StatusMessage title="Ostoslistaa ei saatu haettua" action={{ label: "Yritä uudelleen", onClick: loadItems }}>
          Tarkista verkkoyhteys ja kokeile uudelleen.
        </StatusMessage>
      ) : !items ? (
        <div className="mt-6 h-40 animate-pulse rounded-xl bg-line" role="status" aria-label="Haetaan ostoslistaa" />
      ) : (
        <>
          <form onSubmit={handleAdd} className="mt-5 mb-6 flex gap-2">
            <input
              value={newItemTitle}
              onChange={(e) => setNewItemTitle(e.target.value)}
              placeholder="Lisää tuote, esim. maitoa"
              aria-label="Uusi tuote"
              enterKeyHint="done"
              className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 placeholder:text-muted"
            />
            <button
              type="submit"
              aria-label="Lisää tuote"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-ink transition-colors hover:bg-brand-hover"
            >
              <Plus className="h-5 w-5" aria-hidden />
            </button>
          </form>

          {items.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-lg font-semibold">Lista on tyhjä</p>
              <p className="mt-2 text-muted">
                Lisää tuote yltä tai{" "}
                <Link to="/dinners" className="font-semibold text-accent underline underline-offset-4">
                  valitse resepti
                </Link>
                , niin ainekset tulevat listalle.
              </p>
            </div>
          )}

          {items.length > 0 && (
            <p className="mb-3 flex justify-between gap-4 text-sm text-muted">
              <span>← Vasemmalle: otettu</span>
              <span>Oikealle: poista →</span>
            </p>
          )}

          {renderItems(remaining)}

          {completed.length > 0 && (
            <section className={remaining.length > 0 ? "mt-8" : ""}>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-semibold">Otettu ({completed.length})</h2>
                <button
                  type="button"
                  onClick={handleClearCompleted}
                  className="h-11 text-sm font-semibold text-accent underline-offset-4 hover:underline"
                >
                  Poista otetut
                </button>
              </div>
              {renderItems(completed)}
            </section>
          )}

          {items.length > 0 && (
            <div className="mt-10 flex min-h-11 flex-wrap items-center justify-center gap-x-6 text-sm font-semibold">
              {isConfirmingClear ? (
                <>
                  <span>Poistetaanko kaikki {items.length} tuotetta?</span>
                  <button type="button" onClick={handleClearAll} className="h-11 text-danger underline underline-offset-4">
                    Poista kaikki
                  </button>
                  <button type="button" onClick={() => setIsConfirmingClear(false)} className="h-11">
                    Peruuta
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setIsConfirmingClear(true)} className="h-11 text-danger">
                  Tyhjennä lista
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ShoppingList;
