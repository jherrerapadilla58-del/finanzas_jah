import { CheckCircle2, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { formatCOP, formatPercent } from '../data/budgetData';

interface BudgetProgressCardProps {
  monthlyBudget: number;
  totalIncome: number;
  totalSpent: number;
  availableBalance: number;
}

export function BudgetProgressCard({
  monthlyBudget,
  totalIncome,
  totalSpent,
  availableBalance,
}: BudgetProgressCardProps) {
  const effectiveBudget = monthlyBudget + totalIncome;
  const rawSpentPercentage =
    effectiveBudget > 0
      ? (totalSpent / effectiveBudget) * 100
      : totalSpent > 0
        ? 100
        : 0;
  const barSpentWidth = Math.min(Math.max(rawSpentPercentage, 0), 100);
  const availablePercentage = Math.max(100 - rawSpentPercentage, 0);
  const isNegative = availableBalance < 0;

  return (
    <section
      aria-labelledby="progreso-presupuesto-titulo"
      className="mockup-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2
            id="progreso-presupuesto-titulo"
            className="text-base font-semibold text-[#141917]"
          >
            Progreso del presupuesto
          </h2>
          <span className="text-xs font-medium text-[#6B7570] whitespace-nowrap">
            Estado de cuenta
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-display text-3xl sm:text-[36px] font-semibold tracking-tight text-[#141917] tabular-nums leading-none">
            {formatPercent(rawSpentPercentage)}
            <span className="text-xl font-normal text-[#9AA39E] ml-2">
              gastado
            </span>
          </p>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full ${
              isNegative
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-emerald-50 text-[#085E43] border border-emerald-200/70'
            }`}
          >
            {isNegative ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            {isNegative ? 'Balance negativo' : 'Balance positivo'}
          </span>
        </div>

        {/* Dual-segment visual progress bar */}
        <div className="mt-5">
          <div
            className={`w-full h-3.5 rounded-full overflow-hidden flex ${
              isNegative ? 'bg-rose-100' : 'bg-[#DCE9E2]'
            }`}
            role="progressbar"
            aria-valuenow={Math.round(barSpentWidth)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Gastado ${formatPercent(rawSpentPercentage)} frente a ${formatPercent(availablePercentage)} disponible`}
          >
            <div
              className={`h-full transition-all duration-300 ${
                isNegative ? 'bg-rose-600' : 'bg-[#085E43]'
              }`}
              style={{ width: `${barSpentWidth}%` }}
            />
            {!isNegative && (
              <div
                className="h-full bg-[#A7D3BE] transition-all duration-300"
                style={{ width: `${availablePercentage}%` }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Stepped comparison columns */}
      <div className="mt-6 pt-5 border-t border-[#EFECE4] grid grid-cols-3 divide-x divide-[#EFECE4] items-end gap-2">
        <div className="pr-2">
          <p className="text-[11px] text-[#737D78]">
            {totalIncome > 0 ? 'Presup. + Ingresos' : 'Presupuesto'}
          </p>
          <p className="mt-1 text-xs sm:text-sm font-semibold font-mono text-[#141917] tabular-nums">
            {formatCOP(effectiveBudget)}
          </p>
          <div className="mt-3 h-1.5 w-full rounded-full bg-[#141917]" />
        </div>

        <div className="px-2">
          <p className="text-[11px] text-[#737D78]">
            Gastado ({formatPercent(rawSpentPercentage)})
          </p>
          <p className="mt-1 text-xs sm:text-sm font-semibold font-mono text-[#141917] tabular-nums">
            {formatCOP(totalSpent)}
          </p>
          <div
            className={`mt-3 h-1.5 w-full rounded-full ${
              isNegative ? 'bg-rose-600' : 'bg-[#085E43]'
            }`}
          />
        </div>

        <div className="pl-2 flex flex-col justify-end">
          <div className="mb-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-white text-[11px] font-medium font-mono tabular-nums ${
                isNegative ? 'bg-rose-600' : 'bg-[#141917]'
              }`}
            >
              {isNegative ? (
                <AlertTriangle className="w-3 h-3 text-white" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="w-3 h-3 text-emerald-300" aria-hidden="true" />
              )}
              {isNegative ? 'Excedido' : formatPercent(availablePercentage)}
            </span>
          </div>
          <p className="text-[11px] text-[#737D78]">Disponible</p>
          <p
            className={`mt-0.5 text-xs sm:text-sm font-semibold font-mono tabular-nums ${
              isNegative ? 'text-rose-600' : 'text-[#085E43]'
            }`}
          >
            {formatCOP(availableBalance)}
          </p>
          <div
            className={`mt-2 h-1.5 w-full rounded-full ${
              isNegative ? 'bg-rose-300' : 'bg-[#A7D3BE]'
            }`}
          />
        </div>
      </div>
    </section>
  );
}
