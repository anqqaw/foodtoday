import React, { useRef, useState } from "react";
import { useSwipeable } from "react-swipeable";
import { Check, Trash2, Undo2, X } from "lucide-react";
import { ShoppingListItem } from "../helpers/api";

interface Props {
  item: ShoppingListItem;
  onDelete: (id: number) => void;
  onToggle: (id: number) => void;
}

// How far to swipe before letting go does something, and how far the card follows
const SWIPE_DISTANCE = 80;
const MAX_OFFSET = 140;

/** Tap to tick off, or swipe left to tick off and right to delete. */
const ShoppingListItemCard: React.FC<Props> = ({ item, onDelete, onToggle }) => {
  const [offset, setOffset] = useState(0);
  // Letting go of a mouse drag also clicks whatever is under it, which must not tick the item again
  const wasSwiped = useRef(false);

  const swipeHandlers = useSwipeable({
    onSwiping: ({ dir, deltaX }) => {
      if (dir !== "Left" && dir !== "Right") return;
      wasSwiped.current = true;
      setOffset(Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, deltaX)));
    },
    onSwipedLeft: ({ absX }) => absX >= SWIPE_DISTANCE && onToggle(item.id),
    onSwipedRight: ({ absX }) => absX >= SWIPE_DISTANCE && onDelete(item.id),
    onTouchStartOrOnMouseDown: () => {
      wasSwiped.current = false;
    },
    onTouchEndOrOnMouseUp: () => setOffset(0),
    preventScrollOnSwipe: true,
    trackMouse: true,
  });

  const handleClickCapture = (e: React.MouseEvent) => {
    if (!wasSwiped.current) return;
    wasSwiped.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const willDelete = offset > 0;
  const SwipeIcon = willDelete ? Trash2 : item.completed ? Undo2 : Check;
  const swipeLabel = willDelete ? "Poista" : item.completed ? "Palauta" : "Otettu";

  return (
    <li className="relative overflow-hidden rounded-xl">
      {offset !== 0 && (
        <div
          aria-hidden
          className={`absolute inset-0 flex items-center px-4 text-page ${willDelete ? "justify-start bg-danger" : "justify-end bg-done"}`}
        >
          <span
            className={`flex items-center gap-2 font-semibold transition-opacity ${Math.abs(offset) >= SWIPE_DISTANCE ? "" : "opacity-60"}`}
          >
            <SwipeIcon className="h-5 w-5" />
            {swipeLabel}
          </span>
        </div>
      )}
      <div
        {...swipeHandlers}
        onClickCapture={handleClickCapture}
        style={{ transform: offset ? `translateX(${offset}px)` : undefined }}
        className={`relative flex items-center rounded-xl border select-none border-line bg-surface ${offset ? "" : "transition-transform"}`}
      >
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 py-3.5 pl-4">
          <input
            type="checkbox"
            checked={item.completed}
            onChange={() => onToggle(item.id)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${item.completed ? "border-done bg-done text-page" : "border-muted"
              }`}
          >
            {item.completed && <Check className="h-4 w-4" strokeWidth={3} />}
          </span>
          <span className={`min-w-0 break-words ${item.completed ? "text-muted line-through" : ""}`}>{item.title}</span>
        </label>
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          aria-label={`Poista ${item.title}`}
          className="flex h-12 w-12 shrink-0 items-center justify-center text-muted transition-colors hover:text-danger"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </li>
  );
};

export default ShoppingListItemCard;
