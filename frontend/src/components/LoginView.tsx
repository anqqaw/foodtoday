import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { isAxiosError } from 'axios';
import { authenticate } from '../helpers/api';
import { getToken, setToken } from '../helpers/auth';

const errorMessage = (error: unknown): string => {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  if (status === 401) return 'Väärä sähköposti tai salasana.';
  if (status === 409) return 'Tällä sähköpostilla on jo tili. Kirjaudu sisään.';
  return 'Kirjautuminen ei onnistunut. Yritä hetken päästä uudelleen.';
};

const inputClass = 'h-12 w-full rounded-xl border border-line bg-surface px-4 placeholder:text-muted';

const LoginView: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A stale token is dropped by the API client on the first 401, which leads back here
  if (getToken()) return <Navigate to="/" replace />;

  const logIn = (token: string) => {
    setToken(token);
    navigate('/', { replace: true });
  };

  const handleGoogleLoginSuccess = (response: CredentialResponse) => {
    if (response.credential) logIn(response.credential);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      logIn(await authenticate(isRegistering ? 'register' : 'login', email, password));
    } catch (err) {
      console.error('Auth failed:', err);
      setError(errorMessage(err));
      setIsSubmitting(false);
    }
  };

  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <div className="flex min-h-dvh flex-col md:flex-row">
        {/* Branding */}
        <div className="flex flex-col justify-end bg-brand px-6 pt-14 pb-8 text-brand-ink md:w-1/2 md:p-14">
          <p className="text-4xl font-bold tracking-tight md:text-6xl">FoodToday</p>
          <p className="mt-3 max-w-sm text-lg">
            Keksi, mitä tänään syödään. Selaa ruokia ja kerää ainekset ostoslistalle.
          </p>
        </div>

        {/* Form */}
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-10">
          <div className="w-full max-w-sm">
            <h1 className="text-2xl font-bold">{isRegistering ? 'Luo tili' : 'Tervetuloa takaisin'}</h1>

            <form onSubmit={handleFormSubmit} className="mt-6 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 font-medium">
                Sähköposti
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="nimi@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1.5 font-medium">
                Salasana
                <input
                  type="password"
                  required
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
              </label>

              {error && <p role="alert" className="text-danger">{error}</p>}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 h-12 w-full rounded-xl bg-brand font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-60"
              >
                {isRegistering ? 'Rekisteröidy' : 'Kirjaudu sisään'}
              </button>
            </form>

            <div className="my-6 flex items-center gap-3 text-sm text-muted">
              <div className="h-px flex-1 bg-line" />
              tai
              <div className="h-px flex-1 bg-line" />
            </div>

            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleLoginSuccess}
                onError={() => setError('Google-kirjautuminen ei onnistunut. Yritä uudelleen.')}
              />
            </div>

            <p className="mt-6 text-center text-muted">
              {isRegistering ? 'Onko sinulla jo tili?' : 'Ei vielä tiliä?'}{' '}
              <button
                type="button"
                className="font-semibold text-accent underline-offset-4 hover:underline"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setError(null);
                }}
              >
                {isRegistering ? 'Kirjaudu tästä' : 'Rekisteröidy tästä'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </GoogleOAuthProvider>
  );
};

export default LoginView;
