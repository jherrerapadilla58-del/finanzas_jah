import { ChevronRight } from 'lucide-react';
import {
  BudgetMovement,
  formatCOP,
  sortExpensesChronological,
} from '../data/budgetData';
import { CategoryIcon } from './CategoryIcon';

interface RecentMovementsProps {
  expenses: BudgetMovement[];
  onSelectExpense: (movement: BudgetMovement) => void;
  onViewAllMovements: () => void;
}

export function RecentMovements({
  expenses,
  onSelectExpense,
  onViewAllMovements,
}: RecentMovementsProps) {
  const recentFive = sortExpensesChronological(expenses).slice(0, 5);

  return (
    <section
      aria-labelledby="ultimos-movimientos-titulo"
      className="mockup-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2
              id="ultimos-movimientos-titulo"
              className="text-base font-semibold text-[#141917]"
            >
              Últimos movimientos
            </h2>
            <p className="text-xs text-[#737D78] mt-0.5">
              Toca un movimiento para ver su detalle
            </p>
          </div>

          <button
            type="button"
            onClick={onViewAllMovements}
            className="text-xs font-semibold text-[#085E43] hover:text-[#064A35] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ver todos ({expenses.length})
          </button>
        </div>

        <ul className="space-y-2.5">
          {recentFive.map((movement) => {
            const isIncome = movement.type === 'income';
            return (
              <li key={movement.id}>
                <button
                  type="button"
                  onClick={() => onSelectExpense(movement)}
                  className="w-full text-left flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-2xl bg-[#F6F5F0] hover:bg-[#ECEAE1] transition-colors px-3.5 py-3 cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-9 h-9 rounded-full shadow-xs flex items-center justify-center shrink-0 ${
                        isIncome ? 'bg-emerald-50' : 'bg-white'
                      }`}
                    >
                      <CategoryIcon
                        category={movement.category}
                        type={movement.type}
                        size="sm"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#141917] truncate">
                        {movement.description}
                      </p>
                      <p className="text-xs text-[#737D78] mt-0.5 tabular-nums">
                        {isIncome
                          ? `${movement.dateLabel} · Ingreso`
                          : `${movement.dateLabel} · ${movement.timeLabel}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                    <span
                      className={`hidden sm:inline-block px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${
                        isIncome
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-white text-[#4B5550]'
                      }`}
                    >
                      {movement.category}
                    </span>
                    <span
                      className={`text-sm font-semibold font-mono tabular-nums whitespace-nowrap ${
                        isIncome ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCOP(movement.amount)}
                    </span>
                    <ChevronRight
                      className="w-4 h-4 text-[#9AA39E] group-hover:text-[#141917] transition-colors shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
