import { FormEvent, useState } from 'react';
import { motion } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { auth, BLUEPRINT_LIMITS, googleProvider, sanitizeText } from '../firebase';

type AuthMode = 'login' | 'signup';

function translateAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const message = err instanceof Error ? err.message : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con este correo. Cambia a "Iniciar sesión".';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Espera unos segundos antes de volver a intentar.';
    case 'auth/popup-closed-by-user':
      return 'Cerraste la ventana de Google antes de completar el inicio de sesión.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes e intenta de nuevo.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'El inicio con correo y contraseña debe estar habilitado en Firebase Console (Authentication → Sign-in method → Correo electrónico/contraseña). También puedes entrar rápido con Google.';
    case 'auth/unauthorized-domain':
      return 'Este dominio aún no está autorizado en Firebase Authentication.';
    default:
      if (message.includes('network-request-failed')) {
        return 'Error de conexión. Verifica tu internet e intenta nuevamente.';
      }
      return 'No se pudo completar el acceso. Intenta de nuevo en un momento.';
  }
}

export function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isGoogleLoading) return;

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = sanitizeText(name, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);

    if (!cleanEmail) {
      setErrorMsg('Ingresa tu correo electrónico.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (mode === 'signup' && cleanName.length < 2) {
      setErrorMsg('Ingresa tu nombre (mínimo 2 caracteres).');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName });
        }
      }
    } catch (err) {
      setErrorMsg(translateAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isSubmitting || isGoogleLoading) return;
    setErrorMsg(null);
    setIsGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(translateAuthError(err));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#f6f4ec] text-[#141917] flex flex-col justify-center items-center px-4 py-10 overflow-hidden">
      {/* Subtle botanical sage background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-24 -right-24 w-[620px] h-[620px] rounded-full bg-[#DCE9E1]/55 blur-3xl" />
        <div className="absolute bottom-0 -left-24 w-[460px] h-[460px] rounded-full bg-[#E5EDE4]/65 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2.5 mb-2">
            <svg
              width="30"
              height="26"
              viewBox="0 0 28 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-7 h-6 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M3 21L10.5 4.5L15.5 14L19 9L25 21H19.8L18.5 17.5L14.5 21H10.8L13.2 15.2L10.3 9.8L6.2 21H3Z"
                fill="#085E43"
              />
            </svg>
            <span className="font-display text-xl font-semibold tracking-tight text-[#141917]">
              Mi Presupuesto Mensual
            </span>
          </div>
          <p className="text-sm text-[#5B6560]">
            Controla tus gastos en COP con tu cuenta privada y persistente
          </p>
        </div>

        {/* Auth Card */}
        <div className="mockup-card rounded-[24px] p-6 sm:p-8">
          {/* Mode Tabs */}
          <div
            className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#F3F2ED] mb-6"
            role="tablist"
            aria-label="Modo de acceso"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`py-2 text-sm font-semibold rounded-full transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#141917] shadow-xs'
                  : 'text-[#5B6560] hover:text-[#141917]'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
              }}
              className={`py-2 text-sm font-semibold rounded-full transition-all cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-[#141917] shadow-xs'
                  : 'text-[#5B6560] hover:text-[#141917]'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {/* Quick Google Sign-In */}
          <button
            type="button"
            disabled={isGoogleLoading || isSubmitting}
            onClick={() => void handleGoogleSignIn()}
            className="w-full py-3 px-4 rounded-full bg-white hover:bg-[#FAF9F4] border border-[#E2E0D8] text-[#141917] text-sm font-semibold shadow-xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>
              {isGoogleLoading
                ? 'Conectando con Google...'
                : 'Entrar rápido con Google'}
            </span>
          </button>

          <div className="relative my-5 flex items-center">
            <div className="flex-1 border-t border-[#EAE7DF]" />
            <span className="px-3 text-xs font-medium text-[#7A847F]">
              o con tu correo
            </span>
            <div className="flex-1 border-t border-[#EAE7DF]" />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Email + Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold text-[#3F4844] mb-1.5"
                >
                  Tu nombre
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-[#8E9893] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Camila Gómez"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F6F5F0] border border-[#E5E3DC] text-sm text-[#141917] placeholder:text-[#8E9893] focus:outline-none focus:border-[#085E43]"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-[#3F4844] mb-1.5"
              >
                Correo electrónico
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#8E9893] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F6F5F0] border border-[#E5E3DC] text-sm text-[#141917] placeholder:text-[#8E9893] focus:outline-none focus:border-[#085E43]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-[#3F4844] mb-1.5"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#8E9893] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#F6F5F0] border border-[#E5E3DC] text-sm text-[#141917] placeholder:text-[#8E9893] focus:outline-none focus:border-[#085E43]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Ver contraseña'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A847F] hover:text-[#141917] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isGoogleLoading}
              className="w-full py-3 px-5 rounded-full bg-[#085E43] hover:bg-[#064A35] active:scale-[0.99] text-white text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(8,94,67,0.4)] transition-all cursor-pointer disabled:opacity-60"
            >
              {isSubmitting
                ? mode === 'login'
                  ? 'Ingresando...'
                  : 'Creando cuenta...'
                : mode === 'login'
                  ? 'Iniciar sesión'
                  : 'Crear cuenta nueva'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#EFECE4] flex items-center justify-center gap-1.5 text-xs text-[#6B7570]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#085E43] shrink-0" aria-hidden="true" />
            <span>Cada cuenta guarda y visualiza únicamente sus propios datos</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
