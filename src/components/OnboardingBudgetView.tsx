import { FormEvent, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, LogOut, Wallet } from 'lucide-react';
import { formatCOP } from '../data/budgetData';
import { BLUEPRINT_LIMITS } from '../firebase';

interface OnboardingBudgetViewProps {
  userName: string;
  userEmail: string;
  monthLabel: string;
  onConfirmBudget: (budget: number) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const PRESET_BUDGETS = [1_500_000, 2_500_000, 3_500_000, 5_000_000];

export function OnboardingBudgetView({
  userName,
  userEmail,
  monthLabel,
  onConfirmBudget,
  onSignOut,
}: OnboardingBudgetViewProps) {
  const [rawBudget, setRawBudget] = useState('2500000');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const numericValue = Number(rawBudget.replace(/[^\d]/g, '')) || 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setErrorMsg('Ingresa un presupuesto mensual mayor que cero.');
      return;
    }
    if (numericValue > BLUEPRINT_LIMITS.AMOUNT_MAX) {
      setErrorMsg('El monto ingresado supera el límite permitido.');
      return;
    }

    setErrorMsg(null);
    setIsSaving(true);
    try {
      await onConfirmBudget(numericValue);
    } catch {
      setErrorMsg('No se pudo guardar tu presupuesto inicial. Intenta de nuevo.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#f6f4ec] text-[#141917] flex flex-col justify-center items-center px-4 py-10 overflow-hidden">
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
        className="relative z-10 w-full max-w-lg"
      >
        <div className="mockup-card rounded-[24px] p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#085E43]/10 text-[#085E43] flex items-center justify-center shrink-0">
              <Wallet className="w-6 h-6" aria-hidden="true" />
            </div>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3F2ED] hover:bg-[#E7E5DC] text-xs font-medium text-[#4B5550] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cambiar cuenta</span>
            </button>
          </div>

          <p className="text-xs font-semibold uppercase tracking-wider text-[#085E43]">
            Primera configuración · {userEmail || userName}
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#141917] tracking-tight">
            ¡Hola, {userName}! ¿Cuál es tu presupuesto mensual?
          </h1>
          <p className="mt-2.5 text-sm text-[#5B6560] leading-relaxed">
            Tu cuenta empieza completamente desde cero. Define cuánto dinero
            quieres destinar para <strong>{monthLabel}</strong> (siempre podrás
            editarlo luego desde el Dashboard).
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="onboarding-budget"
                className="block text-xs font-semibold text-[#3F4844] mb-1.5"
              >
                Presupuesto mensual (COP)
              </label>
              <input
                id="onboarding-budget"
                type="text"
                inputMode="numeric"
                autoFocus
                value={rawBudget}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/[^\d]/g, '');
                  setRawBudget(digitsOnly);
                  setErrorMsg(null);
                }}
                placeholder="Ej. 2500000"
                className="w-full px-4 py-3.5 rounded-2xl bg-[#F6F5F0] border border-[#E5E3DC] font-mono text-lg font-semibold text-[#141917] focus:outline-none focus:border-[#5B3DF5]"
              />
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-[#6B7570]">Vista previa en pesos:</span>
                <span className="font-mono font-semibold text-[#085E43] tabular-nums">
                  {formatCOP(numericValue)}
                </span>
              </div>
            </div>

            {/* Quick Presets */}
            <div>
              <p className="text-xs font-medium text-[#6B7570] mb-2">
                Sugerencias rápidas:
              </p>
              <div className="flex flex-wrap gap-2">
                {PRESET_BUDGETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setRawBudget(String(preset));
                      setErrorMsg(null);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      numericValue === preset
                        ? 'bg-[#085E43] text-white'
                        : 'bg-[#F3F2ED] hover:bg-[#E7E5DC] text-[#3F4844]'
                    }`}
                  >
                    {formatCOP(preset)}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={isSaving || numericValue <= 0}
              className="w-full py-3.5 px-6 rounded-full bg-[#5B3DF5] hover:bg-[#492CE0] active:scale-[0.99] text-white text-sm font-semibold shadow-[0_12px_26px_-8px_rgba(91,61,245,0.45)] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            >
              <span>
                {isSaving
                  ? 'Guardando tu presupuesto...'
                  : 'Guardar presupuesto y empezar'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
