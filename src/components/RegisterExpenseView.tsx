import { useState, FormEvent } from 'react';
import { ArrowLeft, Check, AlertCircle } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ExpenseCategory,
  formatCOP,
} from '../data/budgetData';
import { CategoryIcon } from './CategoryIcon';

interface RegisterExpenseViewProps {
  monthLabel: string;
  monthAbbrev: string;
  year: number;
  totalDays: number;
  defaultDay: number;
  availableBalance: number;
  onSaveExpense: (payload: {
    amount: number;
    category: ExpenseCategory;
    description: string;
    day: number;
  }) => void;
  onCancel: () => void;
}

const QUICK_AMOUNTS = [10_000, 20_000, 50_000, 100_000];

const QUICK_DESCRIPTIONS: Record<ExpenseCategory, string[]> = {
  Alimentación: ['Almuerzo', 'Café y panadería', 'Mercado rápido'],
  Transporte: ['Pasaje urbano', 'Carrera taxi / app', 'Recarga transporte'],
  'Servicios públicos': ['Factura de energía', 'Factura de agua', 'Plan internet'],
  'Ropa y compras personales': ['Compra personal', 'Prenda de vestir', 'Farmacia / aseo'],
  'Entretenimiento y ocio': ['Salida a cine', 'Plan con amigos', 'Suscripción digital'],
};

interface FormErrors {
  amount?: string;
  category?: string;
  description?: string;
  day?: string;
}

export function RegisterExpenseView({
  monthLabel,
  monthAbbrev,
  year,
  totalDays,
  defaultDay,
  availableBalance,
  onSaveExpense,
  onCancel,
}: RegisterExpenseViewProps) {
  const [amountInput, setAmountInput] = useState<string>('');
  const [category, setCategory] = useState<ExpenseCategory>('Alimentación');
  const [description, setDescription] = useState<string>('');
  const [day, setDay] = useState<number>(defaultDay);
  const [errors, setErrors] = useState<FormErrors>({});

  const parsedAmount = Number(amountInput.replace(/\D/g, '')) || 0;
  const projectedBalance = availableBalance - parsedAmount;

  const handleAmountChange = (rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, '');
    setAmountInput(digitsOnly);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const handleQuickAddAmount = (delta: number) => {
    const next = parsedAmount + delta;
    setAmountInput(String(next));
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    const validationErrors: FormErrors = {};
    if (parsedAmount <= 0) {
      validationErrors.amount = 'Ingresa un monto mayor a $0 COP.';
    } else if (parsedAmount > 50_000_000) {
      validationErrors.amount = 'El monto ingresado supera el límite permitido.';
    }

    if (!ALL_CATEGORIES.includes(category)) {
      validationErrors.category = 'Selecciona una categoría válida.';
    }

    const cleanDescription = description.trim();
    if (cleanDescription.length < 2) {
      validationErrors.description =
        'Escribe una descripción corta (mínimo 2 caracteres).';
    }

    if (!Number.isInteger(day) || day < 1 || day > totalDays) {
      validationErrors.day = `El día debe estar entre 1 y ${totalDays}.`;
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSaveExpense({
      amount: parsedAmount,
      category,
      description: cleanDescription,
      day,
    });
  };

  const formattedInputPreview =
    parsedAmount > 0
      ? new Intl.NumberFormat('es-CO').format(parsedAmount)
      : '';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Top Bar Back Action */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 hover:bg-white border border-[#E5E3DC] text-sm font-medium text-[#141917] transition-colors whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al Dashboard</span>
        </button>

        <span className="text-xs font-medium text-[#5B6560] tabular-nums">
          Registro rápido · {monthLabel}
        </span>
      </div>

      {/* Fast <30s Registration Form Card */}
      <section
        aria-labelledby="registrar-gasto-titulo"
        className="mockup-card rounded-[24px] p-6 sm:p-8"
      >
        <div className="pb-5 border-b border-[#EFECE4]">
          <h1
            id="registrar-gasto-titulo"
            className="font-display text-2xl font-semibold tracking-tight text-[#141917]"
          >
            Registrar nuevo gasto
          </h1>
          <p className="text-sm text-[#5B6560] mt-1">
            Ingresa el valor que acabas de pagar y la categoría para actualizar tu saldo al instante.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
          {/* 1. Monto en COP */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <label
                htmlFor="monto-gasto"
                className="block text-sm font-semibold text-[#141917]"
              >
                1. ¿Cuánto pagaste? (COP)
              </label>
              {parsedAmount > 0 && (
                <button
                  type="button"
                  onClick={() => setAmountInput('')}
                  className="text-xs font-medium text-[#6B7570] hover:text-[#141917] cursor-pointer"
                >
                  Limpiar monto
                </button>
              )}
            </div>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display text-2xl font-semibold text-[#6B7570] pointer-events-none">
                $
              </span>
              <input
                id="monto-gasto"
                type="text"
                inputMode="numeric"
                autoFocus
                value={formattedInputPreview}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0"
                aria-invalid={Boolean(errors.amount)}
                className={`w-full pl-10 pr-16 py-4 rounded-2xl bg-[#F6F5F0] border text-2xl sm:text-3xl font-display font-semibold font-mono text-[#141917] placeholder:text-[#B5BDB8] tabular-nums focus:outline-none transition-colors ${
                  errors.amount
                    ? 'border-rose-500 focus:border-rose-600'
                    : 'border-[#E5E3DC] focus:border-[#085E43]'
                }`}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#737D78] pointer-events-none">
                COP
              </span>
            </div>

            {errors.amount && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-rose-600">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {errors.amount}
              </p>
            )}

            {/* Quick Tap Presets */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {QUICK_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleQuickAddAmount(preset)}
                  className="px-3.5 py-1.5 rounded-full bg-[#F3F2ED] hover:bg-[#E4EAE6] text-xs font-mono font-medium text-[#141917] transition-colors whitespace-nowrap cursor-pointer"
                >
                  +${new Intl.NumberFormat('es-CO').format(preset)}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Categoría (1-tap selection) */}
          <div>
            <span className="block text-sm font-semibold text-[#141917] mb-2.5">
              2. Categoría
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_CATEGORIES.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      if (errors.category) {
                        setErrors((prev) => ({ ...prev, category: undefined }));
                      }
                    }}
                    className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#E9F3EE] border-[#085E43] text-[#085E43]'
                        : 'bg-[#F6F5F0] border-[#E5E3DC] text-[#141917] hover:bg-[#ECEAE1]'
                    }`}
                  >
                    <CategoryIcon category={cat} size="sm" />
                    <span className="text-xs sm:text-sm font-medium flex-1">
                      {cat}
                    </span>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#085E43] shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
            {errors.category && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-rose-600">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {errors.category}
              </p>
            )}
          </div>

          {/* 3. Descripción y Día del mes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="descripcion-gasto"
                className="block text-sm font-semibold text-[#141917] mb-2"
              >
                3. Descripción corta
              </label>
              <input
                id="descripcion-gasto"
                type="text"
                maxLength={60}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                placeholder="Ej. Almuerzo del día"
                aria-invalid={Boolean(errors.description)}
                className={`w-full px-4 py-3 rounded-2xl bg-[#F6F5F0] border text-sm text-[#141917] placeholder:text-[#8E9893] focus:outline-none transition-colors ${
                  errors.description
                    ? 'border-rose-500 focus:border-rose-600'
                    : 'border-[#E5E3DC] focus:border-[#085E43]'
                }`}
              />
              {errors.description && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-rose-600">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {errors.description}
                </p>
              )}

              {/* 1-tap description chips */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_DESCRIPTIONS[category].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setDescription(suggestion);
                      if (errors.description) {
                        setErrors((prev) => ({ ...prev, description: undefined }));
                      }
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#F3F2ED] hover:bg-[#E4EAE6] text-[11px] font-medium text-[#4B5550] transition-colors cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="dia-gasto"
                className="block text-sm font-semibold text-[#141917] mb-2"
              >
                4. Día del mes
              </label>
              <select
                id="dia-gasto"
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
                className="w-full px-3.5 py-3 rounded-2xl bg-[#F6F5F0] border border-[#E5E3DC] text-sm font-medium text-[#141917] focus:outline-none focus:border-[#085E43] tabular-nums"
              >
                {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {String(d).padStart(2, '0')} {monthAbbrev} {year}
                  </option>
                ))}
              </select>
              {errors.day && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.day}
                </p>
              )}
            </div>
          </div>

          {/* Live Available Balance Preview */}
          <div className="rounded-2xl bg-[#F6F5F0] border border-[#E5E3DC] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#6B7570]">
                Saldo disponible tras guardar este gasto
              </p>
              <p
                className={`text-base sm:text-lg font-semibold font-mono tabular-nums mt-0.5 ${
                  projectedBalance < 0 ? 'text-rose-600' : 'text-[#085E43]'
                }`}
              >
                {formatCOP(projectedBalance)}
              </p>
            </div>
            <span className="text-xs text-[#6B7570] tabular-nums">
              Saldo actual: {formatCOP(availableBalance)}
            </span>
          </div>

          {/* Submit Row: Botón Guardar gasto */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto px-6 py-3 rounded-full border border-[#D8D5CC] text-sm font-medium text-[#3F4844] hover:bg-[#F3F2ED] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#085E43] hover:bg-[#064A35] text-white text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(8,94,67,0.55)] transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>Guardar gasto</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
