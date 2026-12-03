import { useState, useEffect, FormEvent } from 'react';
import {
  ArrowUpRight,
  AlertTriangle,
  Plus,
  Wallet,
  TrendingDown,
  TrendingUp,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { formatCOP, formatPercent } from '../data/budgetData';

interface MonthlySummaryProps {
  monthLabel: string;
  periodNote: string;
  monthlyBudget: number;
  totalIncome: number;
  totalSpent: number;
  availableBalance: number;
  onRegisterExpense: () => void;
  onRegisterIncome: () => void;
  onUpdateBudget: (newBudget: number) => void;
}

export function MonthlySummary({
  monthLabel,
  periodNote,
  monthlyBudget,
  totalIncome,
  totalSpent,
  availableBalance,
  onRegisterExpense,
  onRegisterIncome,
  onUpdateBudget,
}: MonthlySummaryProps) {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(monthlyBudget));
  const [budgetError, setBudgetError] = useState<string | null>(null);

  useEffect(() => {
    setBudgetInput(String(monthlyBudget));
    setIsEditingBudget(false);
    setBudgetError(null);
  }, [monthlyBudget, monthLabel]);

  const effectiveBudget = monthlyBudget + totalIncome;
  const rawSpentPercentage =
    effectiveBudget > 0
      ? (totalSpent / effectiveBudget) * 100
      : totalSpent > 0
        ? 100
        : 0;
  const clampedAvailablePercentage = Math.max(100 - rawSpentPercentage, 0);
  const isNegative = availableBalance < 0;

  const formattedBudget = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(monthlyBudget));

  const formattedSpent = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(totalSpent));

  const formattedAbsAvailable = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(Math.round(availableBalance)));

  const handleOpenEdit = () => {
    setBudgetInput(String(monthlyBudget));
    setBudgetError(null);
    setIsEditingBudget(true);
  };

  const handleCancelEdit = () => {
    setBudgetInput(String(monthlyBudget));
    setBudgetError(null);
    setIsEditingBudget(false);
  };

  const handleBudgetInputChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '');
    setBudgetInput(digitsOnly);
    if (budgetError) setBudgetError(null);
  };

  const handleSubmitBudget = (e: FormEvent) => {
    e.preventDefault();
    const numericValue = Number(budgetInput.replace(/\D/g, ''));
    if (!budgetInput || Number.isNaN(numericValue) || numericValue < 0) {
      setBudgetError('Ingresa un presupuesto válido en COP.');
      return;
    }
    if (numericValue > 100_000_000) {
      setBudgetError('El presupuesto máximo permitido es $100.000.000 COP.');
      return;
    }
    onUpdateBudget(numericValue);
    setIsEditingBudget(false);
    setBudgetError(null);
  };

  const formattedBudgetPreview =
    budgetInput !== ''
      ? new Intl.NumberFormat('es-CO').format(Number(budgetInput))
      : '';

  return (
    <section aria-labelledby="resumen-financiero-titulo">
      {/* Reorganized Page Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-sm text-[#5B6560] font-medium">
            Control mensual en pesos colombianos · {periodNote}
          </p>
          <h1
            id="resumen-financiero-titulo"
            className="mt-1 font-display text-3xl sm:text-[38px] font-semibold tracking-tight text-[#141917] leading-[1.12]"
          >
            {monthLabel}
          </h1>
        </div>

        {totalIncome > 0 && (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-300/60 bg-emerald-50/90 text-emerald-900 self-start sm:self-auto">
            <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span className="text-xs font-medium whitespace-nowrap">
              Ingresos del mes:{' '}
              <strong className="font-mono font-semibold text-emerald-700 tabular-nums">
                +{formatCOP(totalIncome)}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Three Top Summary Cards: Presupuesto, Total gastado, Saldo disponible */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {/* Card 1: Presupuesto mensual (editable) */}
        <div className="mockup-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between min-h-[168px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#5B6560]">
              Presupuesto mensual
            </span>
            <div className="flex items-center gap-1.5">
              {!isEditingBudget && (
                <button
                  type="button"
                  onClick={handleOpenEdit}
                  aria-label="Editar presupuesto mensual"
                  className="w-8 h-8 rounded-full bg-[#F3F2ED] hover:bg-[#E7E5DC] text-[#5B6560] hover:text-[#085E43] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <div className="w-8 h-8 rounded-full bg-[#F3F2ED] text-[#085E43] flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
          </div>

          {!isEditingBudget ? (
            <button
              type="button"
              onClick={handleOpenEdit}
              className="my-3 text-left group cursor-pointer"
              aria-label="Editar valor del presupuesto mensual"
            >
              <p className="font-display text-2xl sm:text-[32px] font-semibold tracking-tight text-[#141917] group-hover:text-[#085E43] transition-colors tabular-nums leading-none">
                ${formattedBudget}
                <span className="text-base sm:text-lg font-normal text-[#9AA39E] ml-1.5">
                  COP
                </span>
              </p>
            </button>
          ) : (
            <form onSubmit={handleSubmitBudget} className="my-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl border-2 border-[#085E43] bg-white">
                <span className="text-sm font-semibold text-[#5B6560]">$</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={formattedBudgetPreview}
                  onChange={(e) => handleBudgetInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') handleCancelEdit();
                  }}
                  aria-label="Nuevo presupuesto mensual en COP"
                  className="w-full min-w-0 text-base sm:text-lg font-mono font-semibold text-[#141917] tabular-nums bg-transparent focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Confirmar presupuesto"
                  className="w-7 h-7 rounded-full bg-[#085E43] hover:bg-[#064A35] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  aria-label="Cancelar edición de presupuesto"
                  className="w-7 h-7 rounded-full bg-[#F3F2ED] hover:bg-[#E5E3DC] text-[#4B5550] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              {budgetError && (
                <p className="text-xs font-medium text-rose-600">{budgetError}</p>
              )}
            </form>
          )}

          <p className="text-xs text-[#737D78] tabular-nums">
            {totalIncome > 0
              ? `Presupuesto disponible: ${formatCOP(effectiveBudget)}`
              : 'Tope mensual asignado · Toca para editar'}
          </p>
        </div>

        {/* Card 2: Total gastado */}
        <div className="mockup-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between min-h-[168px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#5B6560]">
              Total gastado
            </span>
            <div className="w-8 h-8 rounded-full bg-[#F3F2ED] text-[#5B6560] flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>

          <div className="my-3">
            <p className="font-display text-2xl sm:text-[32px] font-semibold tracking-tight text-[#141917] tabular-nums leading-none">
              ${formattedSpent}
              <span className="text-base sm:text-lg font-normal text-[#9AA39E] ml-1.5">
                COP
              </span>
            </p>
          </div>

          <p className="text-xs text-[#737D78] tabular-nums">
            {formatPercent(rawSpentPercentage)} del presupuesto utilizado
          </p>
        </div>

        {/* Card 3: Saldo disponible */}
        <div
          className={`relative overflow-hidden rounded-[24px] p-5 sm:p-6 text-white flex flex-col justify-between min-h-[168px] transition-colors duration-300 ${
            isNegative
              ? 'bg-gradient-to-br from-[#7F1D1D] via-[#B91C1C] to-[#DC2626] shadow-[0_20px_40px_-16px_rgba(185,28,28,0.48)]'
              : 'bg-gradient-to-br from-[#053F2D] via-[#0B6649] to-[#168A62] shadow-[0_20px_40px_-16px_rgba(6,78,59,0.45)]'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-12 w-56 h-72 rotate-25 bg-white/[0.06] rounded-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-14 -bottom-16 w-40 h-56 rotate-25 bg-black/[0.12] rounded-3xl"
          />

          <div className="relative z-10 flex items-center justify-between text-xs sm:text-sm font-medium">
            <span className={isNegative ? 'text-rose-100' : 'text-emerald-100/90'}>
              Saldo disponible
            </span>
            <span
              className={`tabular-nums ${
                isNegative ? 'text-rose-50' : 'text-emerald-50/95'
              }`}
            >
              {formatPercent(rawSpentPercentage)} gastado
            </span>
          </div>

          <div className="relative z-10 my-3">
            <p className="font-display text-2xl sm:text-[32px] font-semibold tracking-tight tabular-nums leading-none">
              {isNegative ? `-$${formattedAbsAvailable}` : `$${formattedAbsAvailable}`}
              <span
                className={`text-base sm:text-lg font-normal ml-1.5 ${
                  isNegative ? 'text-rose-100/80' : 'text-emerald-100/75'
                }`}
              >
                COP
              </span>
            </p>
          </div>

          <div className="relative z-10 flex">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tabular-nums ${
                isNegative
                  ? 'bg-white/15 text-white border border-white/30'
                  : 'bg-emerald-400/20 text-emerald-50 border border-emerald-300/25'
              }`}
            >
              {isNegative ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isNegative
                  ? 'Balance negativo'
                  : `Balance positivo · ${formatPercent(clampedAvailablePercentage)} disponible`}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Centered "Acciones rápidas" block (28px below the 3 top cards) */}
      <div className="mt-7 flex justify-center">
        <div
          role="region"
          aria-labelledby="acciones-rapidas-titulo"
          className="mockup-card w-full max-w-[520px] rounded-[22px] px-5 py-4 sm:px-6 sm:py-5"
        >
          <p
            id="acciones-rapidas-titulo"
            className="text-xs font-semibold text-[#5B6560] text-center mb-3.5"
          >
            Acciones rápidas
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onRegisterIncome}
              className="w-full h-12 px-5 rounded-full bg-[#085E43] hover:bg-[#064A35] active:scale-[0.98] text-white text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(8,94,67,0.5)] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <TrendingUp className="w-4 h-4 stroke-[2.25] shrink-0" aria-hidden="true" />
              <span>Registrar ingreso</span>
            </button>

            <button
              type="button"
              onClick={onRegisterExpense}
              className="w-full h-12 px-5 rounded-full bg-[#5B3DF5] hover:bg-[#492CE0] active:scale-[0.98] text-white text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(91,61,245,0.45)] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5] shrink-0" aria-hidden="true" />
              <span>Registrar gasto</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
