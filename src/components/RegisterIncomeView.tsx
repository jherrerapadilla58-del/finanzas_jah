import { useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, AlertCircle } from 'lucide-react';
import {
  INCOME_CATEGORIES,
  IncomeCategory,
  PAYMENT_METHODS,
  PaymentMethod,
  formatCOP,
} from '../data/budgetData';

interface RegisterIncomeViewProps {
  monthLabel: string;
  defaultDateISO: string;
  availableBalance: number;
  onSaveIncome: (payload: {
    amount: number;
    description: string;
    category: IncomeCategory;
    dateISO: string;
    paymentMethod: PaymentMethod;
    notes: string;
  }) => void;
  onCancel: () => void;
}

const INCOME_DESCRIPTION_EXAMPLES = [
  'Salario',
  'Freelance',
  'Venta de computador',
  'Bonificación',
  'Reembolso',
];

interface IncomeFormErrors {
  amount?: string;
  description?: string;
  category?: string;
  dateISO?: string;
  paymentMethod?: string;
}

export function RegisterIncomeView({
  monthLabel,
  defaultDateISO,
  availableBalance,
  onSaveIncome,
  onCancel,
}: RegisterIncomeViewProps) {
  const [amountInput, setAmountInput] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<IncomeCategory>('Salario');
  const [dateISO, setDateISO] = useState<string>(defaultDateISO);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cuenta bancaria');
  const [notes, setNotes] = useState<string>('');
  const [errors, setErrors] = useState<IncomeFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const parsedAmount = Number(amountInput.replace(/\D/g, '')) || 0;
  const projectedBalance = availableBalance + parsedAmount;

  const handleAmountChange = (rawValue: string) => {
    // Allow only digits; ignore negative signs or non-numeric chars
    const digitsOnly = rawValue.replace(/\D/g, '');
    setAmountInput(digitsOnly);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const formattedInputPreview =
    parsedAmount > 0
      ? new Intl.NumberFormat('es-CO').format(parsedAmount)
      : '';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    const validationErrors: IncomeFormErrors = {};

    if (!amountInput || parsedAmount <= 0) {
      validationErrors.amount =
        'Por favor ingresa un valor mayor que cero en pesos colombianos.';
    } else if (parsedAmount > 500_000_000) {
      validationErrors.amount =
        'El valor ingresado supera el límite máximo permitido.';
    }

    const cleanDescription = description.trim();
    if (cleanDescription.length < 2) {
      validationErrors.description =
        'Ingresa una descripción para identificar el ingreso (ej. Salario, Freelance).';
    }

    if (!INCOME_CATEGORIES.includes(category)) {
      validationErrors.category = 'Selecciona una categoría válida.';
    }

    if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
      validationErrors.dateISO = 'Selecciona una fecha válida.';
    }

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      validationErrors.paymentMethod = 'Selecciona un medio de pago válido.';
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    setTimeout(() => {
      onSaveIncome({
        amount: parsedAmount,
        description: cleanDescription,
        category,
        dateISO,
        paymentMethod,
        notes: notes.trim(),
      });
    }, 260);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Top Bar Back Link */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 hover:bg-white border border-[#E5E3DC] text-sm font-medium text-[#141917] transition-all whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al Dashboard</span>
        </button>

        <span className="text-xs font-medium text-[#5B6560] tabular-nums">
          Nuevo ingreso · {monthLabel}
        </span>
      </div>

      {/* Main Card matching existing dashboard rounded-card style + #5B3DF5 accent */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        aria-labelledby="registrar-ingreso-titulo"
        className="mockup-card rounded-[24px] p-6 sm:p-8"
      >
        <div className="pb-5 border-b border-[#EFECE4]">
          <h1
            id="registrar-ingreso-titulo"
            className="font-display text-2xl font-semibold tracking-tight text-[#141917]"
          >
            Registrar Nuevo Ingreso
          </h1>
          <p className="text-sm text-[#5B6560] mt-1">
            Registra el dinero recibido durante el mes para aumentar automáticamente tu presupuesto disponible.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          {/* 💰 Valor del ingreso (obligatorio) */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <label
                htmlFor="valor-ingreso"
                className="block text-sm font-semibold text-[#141917]"
              >
                💰 Valor del ingreso <span className="text-rose-600">*</span>
              </label>
              {parsedAmount > 0 && (
                <span className="text-xs font-mono font-semibold text-[#5B3DF5] tabular-nums">
                  {formatCOP(parsedAmount)}
                </span>
              )}
            </div>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display text-2xl font-semibold text-[#6B7570] pointer-events-none">
                $
              </span>
              <input
                id="valor-ingreso"
                type="text"
                inputMode="numeric"
                autoFocus
                value={formattedInputPreview}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="850.000"
                aria-invalid={Boolean(errors.amount)}
                className={`w-full pl-10 pr-16 py-4 rounded-2xl bg-[#F6F5F0] border text-2xl sm:text-3xl font-display font-semibold font-mono text-[#141917] placeholder:text-[#B5BDB8] tabular-nums focus:outline-none transition-colors ${
                  errors.amount
                    ? 'border-rose-500 focus:border-rose-600'
                    : 'border-[#E5E3DC] focus:border-[#5B3DF5]'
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
          </div>

          {/* 📝 Descripción */}
          <div>
            <label
              htmlFor="descripcion-ingreso"
              className="block text-sm font-semibold text-[#141917] mb-2"
            >
              📝 Descripción <span className="text-rose-600">*</span>
            </label>
            <input
              id="descripcion-ingreso"
              type="text"
              maxLength={80}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) {
                  setErrors((prev) => ({ ...prev, description: undefined }));
                }
              }}
              placeholder="Ej. Salario, Freelance, Venta de computador"
              aria-invalid={Boolean(errors.description)}
              className={`w-full px-4 py-3 rounded-2xl bg-[#F6F5F0] border text-sm text-[#141917] placeholder:text-[#8E9893] focus:outline-none transition-colors ${
                errors.description
                  ? 'border-rose-500 focus:border-rose-600'
                  : 'border-[#E5E3DC] focus:border-[#5B3DF5]'
              }`}
            />
            {errors.description && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-rose-600">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {errors.description}
              </p>
            )}

            <div className="mt-2 flex flex-wrap gap-1.5">
              {INCOME_DESCRIPTION_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    setDescription(example);
                    if (errors.description) {
                      setErrors((prev) => ({ ...prev, description: undefined }));
                    }
                  }}
                  className="px-3 py-1 rounded-full bg-[#F3F2ED] hover:bg-[#EAE7FA] hover:text-[#5B3DF5] text-xs font-medium text-[#4B5550] transition-colors cursor-pointer"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          {/* 📂 Categoría & 📅 Fecha del ingreso */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="categoria-ingreso"
                className="block text-sm font-semibold text-[#141917] mb-2"
              >
                📂 Categoría <span className="text-rose-600">*</span>
              </label>
              <select
                id="categoria-ingreso"
                value={category}
                onChange={(e) => setCategory(e.target.value as IncomeCategory)}
                className="w-full px-4 py-3 rounded-2xl bg-[#F6F5F0] border border-[#E5E3DC] text-sm font-medium text-[#141917] focus:outline-none focus:border-[#5B3DF5]"
              >
                {INCOME_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="fecha-ingreso"
                className="block text-sm font-semibold text-[#141917] mb-2"
              >
                📅 Fecha del ingreso <span className="text-rose-600">*</span>
              </label>
              <input
                id="fecha-ingreso"
                type="date"
                value={dateISO}
                onChange={(e) => {
                  setDateISO(e.target.value);
                  if (errors.dateISO) {
                    setErrors((prev) => ({ ...prev, dateISO: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.dateISO)}
                className={`w-full px-4 py-3 rounded-2xl bg-[#F6F5F0] border text-sm font-medium text-[#141917] tabular-nums focus:outline-none ${
                  errors.dateISO
                    ? 'border-rose-500 focus:border-rose-600'
                    : 'border-[#E5E3DC] focus:border-[#5B3DF5]'
                }`}
              />
              {errors.dateISO && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.dateISO}
                </p>
              )}
            </div>
          </div>

          {/* 🏦 Medio de pago */}
          <div>
            <label
              htmlFor="medio-pago-ingreso"
              className="block text-sm font-semibold text-[#141917] mb-2"
            >
              🏦 Medio de pago <span className="text-rose-600">*</span>
            </label>
            <select
              id="medio-pago-ingreso"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-4 py-3 rounded-2xl bg-[#F6F5F0] border border-[#E5E3DC] text-sm font-medium text-[#141917] focus:outline-none focus:border-[#5B3DF5]"
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>

          {/* 📝 Observaciones (opcional) */}
          <div>
            <label
              htmlFor="observaciones-ingreso"
              className="block text-sm font-semibold text-[#141917] mb-2"
            >
              📝 Observaciones{' '}
              <span className="text-xs font-normal text-[#737D78]">(opcional)</span>
            </label>
            <textarea
              id="observaciones-ingreso"
              rows={3}
              maxLength={240}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Agrega detalles adicionales si lo deseas..."
              className="w-full px-4 py-3 rounded-2xl bg-[#F6F5F0] border border-[#E5E3DC] text-sm text-[#141917] placeholder:text-[#8E9893] focus:outline-none focus:border-[#5B3DF5] resize-none"
            />
          </div>

          {/* Live Impact Preview */}
          <div className="rounded-2xl bg-[#F4F2FE] border border-[#5B3DF5]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#5B6560]">
                Nuevo saldo disponible estimado
              </p>
              <p className="text-base sm:text-lg font-semibold font-mono text-[#085E43] tabular-nums mt-0.5">
                {formatCOP(projectedBalance)}
              </p>
            </div>
            <span className="text-xs text-[#5B6560] tabular-nums">
              Saldo actual: {formatCOP(availableBalance)}
            </span>
          </div>

          {/* Buttons: Guardar ingreso (morado #5B3DF5) & Cancelar (gris) */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={onCancel}
              disabled={isSaving}
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-800 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
            >
              Cancelar
            </motion.button>

            <motion.button
              type="submit"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              disabled={isSaving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#5B3DF5] hover:bg-[#492CE0] text-white text-sm font-semibold shadow-[0_12px_24px_-8px_rgba(91,61,245,0.5)] transition-colors cursor-pointer disabled:opacity-75"
            >
              <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>{isSaving ? 'Guardando...' : 'Guardar ingreso'}</span>
            </motion.button>
          </div>
        </form>
      </motion.section>
    </div>
  );
}
