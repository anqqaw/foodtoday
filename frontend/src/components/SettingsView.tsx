import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { clearToken } from '../helpers/auth';

const SettingsView: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const isDark = theme === 'dark';
  const ThemeIcon = isDark ? Moon : Sun;

  const handleLogout = () => {
    clearToken();
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-2xl px-5 pt-8 pb-10 md:px-8">
      <h1 className="text-3xl font-bold tracking-tight">Asetukset</h1>

      <div className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          onClick={toggleTheme}
          className="flex w-full items-center gap-4 px-4 py-4 text-left"
        >
          <ThemeIcon className="h-5 w-5 text-accent" aria-hidden />
          <span className="flex-1 font-medium">Tumma teema</span>
          <span aria-hidden className={`relative h-7 w-12 rounded-full transition-colors ${isDark ? 'bg-brand' : 'bg-muted'}`}>
            <span className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-page transition-transform ${isDark ? 'translate-x-5' : ''}`} />
          </span>
        </button>
        <button type="button" onClick={handleLogout} className="flex w-full items-center gap-4 px-4 py-4 text-left font-medium">
          <LogOut className="h-5 w-5 text-accent" aria-hidden />
          Kirjaudu ulos
        </button>
      </div>
    </div>
  );
};

export default SettingsView;
