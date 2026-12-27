import React, { useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { Dinner } from "../helpers/api";

interface Props {
  dinner: Dinner;
  className?: string;
  lazy?: boolean;
}

/** Recipe photo that falls back to a placeholder when it is missing or broken. */
const DinnerImage: React.FC<Props> = ({ dinner, className = "", lazy }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = dinner.images?.[0];

  if (!src || src === failedSrc) {
    return (
      <div className={`flex items-center justify-center bg-line text-muted ${className}`}>
        <UtensilsCrossed className="h-12 w-12" strokeWidth={1.2} aria-hidden />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading={lazy ? "lazy" : undefined}
      draggable={false}
      onError={() => setFailedSrc(src)}
      className={`bg-line object-cover ${className}`}
    />
  );
};

export default DinnerImage;
