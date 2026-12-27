import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { getToken, setToken } from '../helpers/auth';

const LoginView: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  // A stale token is dropped by the API client on the first 401, which leads back here
  if (getToken()) return <Navigate to="/" replace />;

  const handleSuccess = (response: CredentialResponse) => {
    if (!response.credential) return;
    setToken(response.credential);
    navigate('/', { replace: true });
  };

  return (
    <GoogleOAuthProvider
      clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}
      onScriptLoadError={() => setError('Google-kirjautumista ei saatu ladattua. Tarkista verkkoyhteys ja lataa sivu uudelleen.')}
    >
      <div className="flex min-h-dvh flex-col md:flex-row">
        {/* Branding */}
        <div className="flex flex-1 flex-col justify-end bg-brand px-6 pt-14 pb-8 text-brand-ink md:p-14">
          <p className="text-4xl font-bold tracking-tight md:text-6xl">FoodToday</p>
          <p className="mt-3 max-w-sm text-lg">
            Keksi, mitä tänään syödään. Selaa ruokia ja kerää ainekset ostoslistalle.
          </p>
        </div>

        <main className="flex flex-col justify-center px-6 pt-10 pb-16 md:flex-1 md:items-center">
          <div className="w-full max-w-sm">
            <h1 className="text-2xl font-bold">Kirjaudu sisään</h1>
            <p className="mt-2 mb-6 text-muted">Jos olet täällä ensimmäistä kertaa, tili luodaan samalla.</p>
            <GoogleLogin
              size="large"
              onSuccess={handleSuccess}
              onError={() => setError('Kirjautuminen ei onnistunut. Yritä uudelleen.')}
            />
            {error && <p role="alert" className="mt-4 text-danger">{error}</p>}
          </div>
        </main>
      </div>
    </GoogleOAuthProvider>
  );
};

export default LoginView;
