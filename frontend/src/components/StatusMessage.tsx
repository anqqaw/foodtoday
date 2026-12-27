import React from "react";

interface Props {
  title: string;
  children?: React.ReactNode;
  action?: { label: string; onClick: () => void };
}

/** Empty and error states. */
const StatusMessage: React.FC<Props> = ({ title, children, action }) => (
  <div className="mx-auto flex max-w-sm flex-col items-center px-6 py-16 text-center">
    <p className="text-lg font-semibold">{title}</p>
    {children && <p className="mt-2 text-muted">{children}</p>}
    {action && (
      <button
        type="button"
        onClick={action.onClick}
        className="mt-6 h-11 rounded-xl bg-brand px-5 font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
      >
        {action.label}
      </button>
    )}
  </div>
);

export default StatusMessage;
