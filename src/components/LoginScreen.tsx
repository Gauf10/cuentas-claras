import { useEffect, useRef, useState, type FormEvent } from 'react';
import APP_CONFIG from '../config';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (element: HTMLElement, config: Record<string, unknown>) => void;
        };
      };
    };
  }
}

function decodeJWT(token: string): Record<string, unknown> | null {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch {
    return null;
  }
}

interface LoginScreenProps {
  onLogin: () => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const btnRef = useRef<HTMLDivElement>(null);
  const googleInitRef = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [clientId, setClientId] = useState(APP_CONFIG.GOOGLE_CLIENT_ID);
  const [showSetup, setShowSetup] = useState(false);
  const [manualClientId, setManualClientId] = useState('');

  useEffect(() => {
    if (!clientId || googleInitRef.current) return;
    googleInitRef.current = true;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response: { credential?: string }) => {
            if (response.credential) {
              const payload = decodeJWT(response.credential);
              const googleEmail = payload?.email as string;
              const allowed = (APP_CONFIG.ALLOWED_EMAILS || '')
                .split(',')
                .map((em: string) => em.trim())
                .filter(Boolean);
              if (allowed.includes(googleEmail)) {
                localStorage.setItem('cc_session', 'authenticated');
                localStorage.setItem('cc_user_email', googleEmail);
                localStorage.setItem('cc_user_name', (payload?.name as string) || googleEmail);
                onLogin();
              } else {
                setError('Esta cuenta no tiene acceso a Cuentas Claras.');
              }
            } else {
              setError('Error de autenticación con Google');
            }
          },
          cancel_on_tap_outside: false,
        });
        if (btnRef.current) {
          window.google.accounts.id.renderButton(btnRef.current, {
            theme: 'outline',
            size: 'large',
            text: 'signin_with',
            shape: 'rectangular',
            width: 280,
          });
        }
      }
    };
    document.head.appendChild(script);
    return () => {
      document.head.removeChild(script);
    };
  }, [clientId, onLogin]);

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    const allowed = (APP_CONFIG.ALLOWED_EMAILS || '')
      .split(',')
      .map((em: string) => em.trim())
      .filter(Boolean);
    const appPassword = APP_CONFIG.APP_PASSWORD;

    if (!allowed.includes(email)) {
      setError('Esta cuenta no tiene acceso a Cuentas Claras.');
      return;
    }

    if (appPassword && password === appPassword) {
      localStorage.setItem('cc_session', 'authenticated');
      localStorage.setItem('cc_user_email', email);
      localStorage.setItem('cc_user_name', email);
      onLogin();
    } else {
      setError('Contraseña incorrecta');
      setPassword('');
      setTimeout(() => setError(''), 2000);
    }
  };

  const handleManualClientId = () => {
    const trimmed = manualClientId.trim();
    if (trimmed) {
      setClientId(trimmed);
      setShowSetup(false);
      setError('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <div className="flex flex-col items-center gap-8 animate-[fadeIn_400ms_ease] max-w-sm w-full">
        <img
          src="/favicon.png"
          alt="Cuentas Claras"
          className="w-16 h-16 rounded-2xl object-contain"
        />
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
            Cuentas Claras
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Nuestra plata, más clara.
          </p>
        </div>

        {clientId && (
          <div className="flex flex-col items-center gap-2">
            <div ref={btnRef} />
          </div>
        )}

        {!clientId && !showSetup && (
          <button
            onClick={() => setShowSetup(true)}
            className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            Configurar Google Sign-In
          </button>
        )}

        <div className="w-full flex items-center gap-3">
          <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
          <span className="text-xs text-gray-400 dark:text-gray-500">o</span>
          <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
        </div>

        <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-3 w-full max-w-[280px]">
          <input
            type="email"
            value={email}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setEmail(e.target.value);
              setError('');
            }}
            placeholder="Email"
            autoFocus
            className="w-full px-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm outline-none text-center transition-colors focus:border-[#FF8C6B] dark:focus:border-[#FF8C6B]"
          />
          <input
            type="password"
            value={password}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setPassword(e.target.value);
              setError('');
            }}
            placeholder="Contraseña"
            className="w-full px-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm outline-none text-center transition-colors focus:border-[#FF8C6B] dark:focus:border-[#FF8C6B]"
          />
          <button
            type="submit"
            className="w-full px-4 py-2.5 rounded-lg bg-[#FF8C6B] text-white text-sm font-medium hover:bg-[#E8543F] transition-colors"
          >
            Ingresar
          </button>
        </form>

        {error && (
          <p className="text-xs text-red-600 dark:text-red-400 text-center max-w-[280px] leading-relaxed animate-[fadeIn_200ms_ease]">
            {error}
          </p>
        )}

        {showSetup && (
          <div className="w-full p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">
              Configurar Google Sign-In
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 leading-relaxed">
              1. Andá a{' '}
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noopener"
                className="text-[#FF8C6B] dark:text-[#FF8C6B]"
              >
                Google Cloud Console
              </a>
              <br />
              2. Creá un proyecto y una credencial OAuth 2.0
              <br />
              3. Agregá <code className="bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-[11px]">{window.location.origin}</code> como origin
            </p>
            <input
              value={manualClientId}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setManualClientId(e.target.value)}
              placeholder="Pegá tu Client ID"
              className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 mb-3 outline-none"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowSetup(false)}
                className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={handleManualClientId}
                className="px-3 py-1.5 text-xs text-white bg-[#FF8C6B] rounded-lg hover:bg-[#E8543F]"
              >
                Guardar
              </button>
            </div>
          </div>
        )}

        {clientId && (
          <button
            onClick={() => setShowSetup(!showSetup)}
            className="text-[11px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            Configurar Google Sign-In
          </button>
        )}
      </div>
    </div>
  );
}
