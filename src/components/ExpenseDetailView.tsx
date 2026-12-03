import {
  ArrowLeft,
  Pencil,
  Calendar,
  Clock,
  Tag,
  Hash,
  PieChart,
  Landmark,
  FileText,
} from 'lucide-react';
import {
  BudgetMovement,
  formatCOP,
  formatPercent,
} from '../data/budgetData';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseDetailViewProps {
  expense: BudgetMovement | null;
  monthLabel: string;
  monthlyBudget: number;
  totalSpent: number;
  onBack: () => void;
}

export function ExpenseDetailView({
  expense: movement,
  monthLabel,
  monthlyBudget,
  totalSpent,
  onBack,
}: ExpenseDetailViewProps) {
  if (!movement) {
    return (
      <div className="max-w-2xl mx-auto">
        <section
          aria-label="Detalle vacío"
          className="mockup-card rounded-[24px] px-6 py-16 text-center"
        >
          <p className="text-sm sm:text-base text-[#737D78]">
            Selecciona un gasto en Movimientos para ver el detalle
          </p>
        </section>
      </div>
    );
  }

  const isIncome = movement.type === 'income';
  const budgetImpact =
    monthlyBudget > 0 ? (movement.amount / monthlyBudget) * 100 : 0;
  const spentImpact = totalSpent > 0 ? (movement.amount / totalSpent) * 100 : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Top Action Row: Volver & Editar (sin funcionalidad) */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 hover:bg-white border border-[#E5E3DC] text-sm font-medium text-[#141917] transition-colors whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver</span>
        </button>

        {/* Botón Editar sin funcionalidad */}
        <button
          type="button"
          aria-disabled="true"
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[#085E43]/35 bg-white/75 text-sm font-medium text-[#085E43] opacity-85 cursor-default whitespace-nowrap"
        >
          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Editar</span>
        </button>
      </div>

      {/* Main Detail Card */}
      <section
        aria-labelledby="detalle-gasto-titulo"
        className="mockup-card rounded-[24px] p-6 sm:p-8 space-y-7"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EFECE4]">
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                isIncome ? 'bg-emerald-50' : 'bg-[#F3F2ED]'
              }`}
            >
              <CategoryIcon category={movement.category} type={movement.type} />
            </div>
            <div>
              <p className="text-xs font-medium text-[#6B7570]">
                {isIncome ? 'Detalle del ingreso' : 'Detalle del gasto'} · {monthLabel}
              </p>
              <h1
                id="detalle-gasto-titulo"
                className="font-display text-xl sm:text-2xl font-semibold text-[#141917] mt-0.5"
              >
                {movement.description}
              </h1>
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-xs text-[#6B7570]">
              {isIncome ? 'Ingreso registrado' : 'Monto registrado'}
            </p>
            <p
              className={`font-display text-2xl sm:text-3xl font-semibold font-mono tabular-nums mt-0.5 ${
                isIncome ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {isIncome ? '+' : '-'}
              {formatCOP(movement.amount)}
            </p>
          </div>
        </div>

        {/* Complete Structured Details */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#F6F5F0] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-[#6B7570]">
              <Tag className="w-3.5 h-3.5 text-[#085E43]" aria-hidden="true" />
              <span>Categoría</span>
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-[#141917]">
              {movement.category}
            </dd>
          </div>

          <div className="rounded-2xl bg-[#F6F5F0] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-[#6B7570]">
              <Calendar className="w-3.5 h-3.5 text-[#085E43]" aria-hidden="true" />
              <span>Fecha</span>
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-[#141917] tabular-nums">
              {movement.dateLabel} (Día {movement.day} del mes)
            </dd>
          </div>

          <div className="rounded-2xl bg-[#F6F5F0] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-[#6B7570]">
              <Clock className="w-3.5 h-3.5 text-[#085E43]" aria-hidden="true" />
              <span>Hora registrada</span>
            </dt>
            <dd className="mt-1.5 text-sm font-semibold font-mono text-[#141917] tabular-nums">
              {movement.timeLabel}
            </dd>
          </div>

          {movement.paymentMethod ? (
            <div className="rounded-2xl bg-[#F6F5F0] p-4">
              <dt className="flex items-center gap-2 text-xs font-medium text-[#6B7570]">
                <Landmark className="w-3.5 h-3.5 text-[#5B3DF5]" aria-hidden="true" />
                <span>Medio de pago</span>
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[#141917]">
                {movement.paymentMethod}
              </dd>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#F6F5F0] p-4">
              <dt className="flex items-center gap-2 text-xs font-medium text-[#6B7570]">
                <Hash className="w-3.5 h-3.5 text-[#085E43]" aria-hidden="true" />
                <span>Referencia interna</span>
              </dt>
              <dd className="mt-1.5 text-sm font-semibold font-mono text-[#141917]">
                {movement.id.toUpperCase()}
              </dd>
            </div>
          )}

          {movement.notes && (
            <div className="sm:col-span-2 rounded-2xl bg-[#F6F5F0] p-4">
              <dt className="flex items-center gap-2 text-xs font-medium text-[#6B7570]">
                <FileText className="w-3.5 h-3.5 text-[#5B3DF5]" aria-hidden="true" />
                <span>Observaciones</span>
              </dt>
              <dd className="mt-1.5 text-sm text-[#141917] whitespace-pre-line">
                {movement.notes}
              </dd>
            </div>
          )}

          <div className="sm:col-span-2 rounded-2xl bg-[#F6F5F0] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-[#6B7570]">
              <PieChart
                className={`w-3.5 h-3.5 ${isIncome ? 'text-[#5B3DF5]' : 'text-[#085E43]'}`}
                aria-hidden="true"
              />
              <span>Impacto en tu presupuesto mensual</span>
            </dt>
            <dd className="mt-1.5 text-sm text-[#141917] tabular-nums">
              {isIncome ? (
                <>
                  Este ingreso incrementó tu presupuesto disponible en{' '}
                  <strong className="font-mono text-emerald-700">
                    +{formatCOP(movement.amount)}
                  </strong>{' '}
                  (equivale al{' '}
                  <strong className="font-mono text-[#5B3DF5]">
                    {formatPercent(budgetImpact)}
                  </strong>{' '}
                  de tu presupuesto base de {formatCOP(monthlyBudget)}).
                </>
              ) : (
                <>
                  Este gasto representa el{' '}
                  <strong className="font-mono text-[#085E43]">
                    {formatPercent(budgetImpact)}
                  </strong>{' '}
                  de tu presupuesto base ({formatCOP(monthlyBudget)}) y el{' '}
                  <strong className="font-mono text-[#141917]">
                    {formatPercent(spentImpact)}
                  </strong>{' '}
                  del total gastado en el mes.
                </>
              )}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
