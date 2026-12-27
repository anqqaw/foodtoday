import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

interface Toast {
  message: string;
  link?: { to: string; label: string };
}

const ToastContext = createContext<(toast: Toast) => void>(() => { });

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timeout);
  }, [toast]);

  const showToast = useCallback((next: Toast) => setToast(next), []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--nav-height)+1rem)] z-50 flex justify-center"
      >
        {toast && (
          <div className="pointer-events-auto flex items-center gap-4 rounded-xl bg-ink px-5 py-3 text-page shadow-lg">
            <span>{toast.message}</span>
            {toast.link && (
              <Link
                to={toast.link.to}
                onClick={() => setToast(null)}
                className="shrink-0 font-semibold underline underline-offset-4"
              >
                {toast.link.label}
              </Link>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
