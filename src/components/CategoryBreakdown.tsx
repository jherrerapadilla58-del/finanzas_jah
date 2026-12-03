import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import {
  ExpenseCategory,
  ExpenseItem,
  formatPercent,
} from '../data/budgetData';
import { CategoryIcon } from './CategoryIcon';

interface CategoryBreakdownProps {
  expenses: ExpenseItem[];
  totalSpent: number;
}

const ORDERED_CATEGORIES: ExpenseCategory[] = [
  'Alimentación',
  'Servicios públicos',
  'Ropa y compras personales',
  'Entretenimiento y ocio',
  'Transporte',
];

export function CategoryBreakdown({ expenses: allMovements, totalSpent }: CategoryBreakdownProps) {
  const expenses = allMovements.filter((m) => m.type === 'expense');
  const categoryRows = ORDERED_CATEGORIES.map((category) => {
    const items = expenses.filter((e) => e.category === category);
    const amount = items.reduce((sum, item) => sum + item.amount, 0);
    const share = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
    return {
      category,
      amount,
      count: items.length,
      share,
    };
  }).sort((a, b) => b.amount - a.amount);

  return (
    <section
      aria-labelledby="categorias-titulo"
      className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-full"
    >
      <h2 id="categorias-titulo" className="sr-only">
        Gastos por categoría
      </h2>

      {categoryRows.map((row, idx) => {
        const formattedAmount = new Intl.NumberFormat('es-CO', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(Math.round(row.amount));

        const isLastFullSpan = idx === categoryRows.length - 1;
        const isHighShare = row.share >= 25;

        return (
          <div
            key={row.category}
            className={`mockup-card rounded-[24px] p-5 flex flex-col justify-between gap-3 ${
              isLastFullSpan ? 'sm:col-span-2' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-[#2A332F] leading-snug">
                {row.category}
              </p>
              <div className="w-9 h-9 rounded-full bg-[#F3F2ED] flex items-center justify-center shrink-0">
                <CategoryIcon category={row.category} size="sm" />
              </div>
            </div>

            <div className={isLastFullSpan ? 'flex flex-wrap items-baseline justify-between gap-2' : ''}>
              <p className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-[#141917] tabular-nums leading-none">
                ${formattedAmount}
                <span className="text-sm font-normal text-[#9AA39E] ml-1">
                  COP
                </span>
              </p>

              <p
                className={`mt-2 inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                  isHighShare ? 'text-rose-600' : 'text-[#085E43]'
                }`}
              >
                {isHighShare ? (
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {formatPercent(row.share)} del total
                </span>
                <span className="text-[#9AA39E] font-normal ml-1">
                  · {row.count} {row.count === 1 ? 'gasto' : 'gastos'}
                </span>
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
}
