import { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Plus,
  TrendingUp,
  Search,
  Receipt,
} from 'lucide-react';
import {
  ALL_EXPENSE_CATEGORIES,
  BudgetMovement,
  formatCOP,
  sortExpensesChronological,
} from '../data/budgetData';
import { CategoryIcon } from './CategoryIcon';

interface MovimientosViewProps {
  monthLabel: string;
  expenses: BudgetMovement[];
  onSelectExpense: (movement: BudgetMovement) => void;
  onBackToDashboard: () => void;
  onRegisterExpense: () => void;
  onRegisterIncome: () => void;
}

type TypeFilter = 'Todos' | 'Gastos' | 'Ingresos';

export function MovimientosView({
  monthLabel,
  expenses: allMovements,
  onSelectExpense,
  onBackToDashboard,
  onRegisterExpense,
  onRegisterIncome,
}: MovimientosViewProps) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('Todos');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState('');

  const hasExpenses = useMemo(
    () => allMovements.some((item) => item.type === 'expense'),
    [allMovements]
  );

  const chronologicalMovements = useMemo(() => {
    const sorted = sortExpensesChronological(allMovements);
    return sorted.filter((item) => {
      const matchesType =
        typeFilter === 'Todos' ||
        (typeFilter === 'Gastos' && item.type === 'expense') ||
        (typeFilter === 'Ingresos' && item.type === 'income');

      const matchesCategory =
        selectedCategory === 'Todas' || item.category === selectedCategory;

      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        q === '' ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.dateLabel.toLowerCase().includes(q);

      return matchesType && matchesCategory && matchesQuery;
    });
  }, [allMovements, typeFilter, selectedCategory, searchQuery]);

  const netFilteredTotal = useMemo(() => {
    return chronologicalMovements.reduce(
      (sum, item) => (item.type === 'income' ? sum + item.amount : sum - item.amount),
      0
    );
  }, [chronologicalMovements]);

  if (!hasExpenses && allMovements.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#085E43] hover:text-[#064A35] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Volver al Dashboard</span>
          </button>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141917]">
            Movimientos de {monthLabel}
          </h1>
        </div>

        <section
          aria-labelledby="movimientos-vacio-titulo"
          className="mockup-card rounded-[24px] px-6 py-14 sm:py-16 text-center flex flex-col items-center justify-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#F3F2ED] text-[#5B3DF5] flex items-center justify-center mb-4">
            <Receipt className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2
            id="movimientos-vacio-titulo"
            className="font-display text-xl sm:text-2xl font-semibold text-[#141917]"
          >
            Tus gastos van a vivir aquí
          </h2>
          <p className="mt-2 text-sm text-[#5B6560] max-w-md">
            cada vez que pagues algo, lo registras y aparece en esta lista
          </p>
          <button
            type="button"
            onClick={onRegisterExpense}
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#5B3DF5] hover:bg-[#492CE0] active:scale-[0.98] text-white text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(91,61,245,0.45)] transition-all whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>Registrar gasto</span>
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#085E43] hover:text-[#064A35] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Volver al Dashboard</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#141917]">
            Movimientos de {monthLabel}
          </h1>
          <p className="text-sm text-[#5B6560] tabular-nums">
            Lista cronológica del mes · {chronologicalMovements.length}{' '}
            {chronologicalMovements.length === 1 ? 'movimiento' : 'movimientos'} · Balance filtrado:{' '}
            <strong
              className={`font-mono ${
                netFilteredTotal >= 0 ? 'text-emerald-700' : 'text-[#141917]'
              }`}
            >
              {netFilteredTotal >= 0 ? '+' : ''}
              {formatCOP(netFilteredTotal)}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onRegisterExpense}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#5B3DF5] hover:bg-[#492CE0] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>Registrar gasto</span>
          </button>
          <button
            type="button"
            onClick={onRegisterIncome}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#085E43] hover:bg-[#064A35] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <TrendingUp className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
            <span>Registrar ingreso</span>
          </button>
        </div>
      </div>

      {/* Filters & Chronological List Card */}
      <section className="mockup-card rounded-[24px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Type Filter */}
            <div className="inline-flex items-center p-1 rounded-full bg-[#F3F2ED] border border-[#E5E3DC]">
              {(['Todos', 'Gastos', 'Ingresos'] as TypeFilter[]).map((tf) => {
                const isActive = typeFilter === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => {
                      setTypeFilter(tf);
                      setSelectedCategory('Todas');
                    }}
                    className={`px-3.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#141917] shadow-xs'
                        : 'text-[#66706B] hover:text-[#141917]'
                    }`}
                  >
                    {tf}
                  </button>
                );
              })}
            </div>

            {/* Expense Category Quick Filter */}
            {typeFilter !== 'Ingresos' && (
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Filtrar por categoría"
              >
                {(['Todas', ...ALL_EXPENSE_CATEGORIES] as const).map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#085E43] text-white'
                          : 'bg-[#F3F2ED] text-[#4B5550] hover:bg-[#E7E5DC] hover:text-[#141917]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-64 shrink-0">
            <Search
              className="w-4 h-4 text-[#8E9893] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar movimiento..."
              aria-label="Buscar movimiento"
              className="w-full pl-9 pr-3.5 py-2 rounded-full bg-[#F6F5F0] border border-[#E5E3DC] text-sm text-[#141917] placeholder:text-[#8E9893] focus:outline-none focus:border-[#085E43]"
            />
          </div>
        </div>

        {chronologicalMovements.length > 0 ? (
          <ul className="space-y-2.5">
            {chronologicalMovements.map((movement) => {
              const isIncome = movement.type === 'income';
              return (
                <li key={movement.id}>
                  <button
                    type="button"
                    onClick={() => onSelectExpense(movement)}
                    className="w-full text-left flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-2xl bg-[#F6F5F0] hover:bg-[#ECEAE1] transition-colors px-4 py-3.5 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-full shadow-xs flex items-center justify-center shrink-0 ${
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

                    <div className="flex items-center gap-3 shrink-0 ml-auto">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                          isIncome
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-white text-[#4B5550]'
                        }`}
                      >
                        {movement.category}
                      </span>
                      <span
                        className={`text-sm sm:text-base font-semibold font-mono tabular-nums whitespace-nowrap ${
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
        ) : (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-medium text-[#141917]">
              No hay movimientos que coincidan con tu filtro.
            </p>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('Todos');
                setSelectedCategory('Todas');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-[#085E43] hover:underline cursor-pointer"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
