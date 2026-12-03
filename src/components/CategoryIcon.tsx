import {
  Utensils,
  Bus,
  Lightbulb,
  ShoppingBag,
  Clapperboard,
} from 'lucide-react';
import {
  CATEGORY_STYLES,
  ExpenseCategory,
  IncomeCategory,
} from '../data/budgetData';

interface CategoryIconProps {
  category: ExpenseCategory | IncomeCategory;
  type?: 'expense' | 'income';
  size?: 'sm' | 'md';
}

export function CategoryIcon({
  category,
  type = 'expense',
  size = 'md',
}: CategoryIconProps) {
  const boxClass = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-lg';
  const iconClass = size === 'sm' ? 'w-4 h-4' : 'w-4.5 h-4.5';

  if (type === 'income') {
    return (
      <div
        className={`${boxClass} bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 text-base leading-none`}
        aria-hidden="true"
      >
        <span role="img" aria-label="Ingreso">
          💰
        </span>
      </div>
    );
  }

  const expenseCategory = category as ExpenseCategory;
  const style = CATEGORY_STYLES[expenseCategory] ?? {
    bgTint: 'bg-slate-100',
    iconColor: 'text-slate-700',
  };

  return (
    <div
      className={`${boxClass} ${style.bgTint} ${style.iconColor} flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {expenseCategory === 'Alimentación' && <Utensils className={iconClass} />}
      {expenseCategory === 'Transporte' && <Bus className={iconClass} />}
      {expenseCategory === 'Servicios públicos' && <Lightbulb className={iconClass} />}
      {expenseCategory === 'Ropa y compras personales' && <ShoppingBag className={iconClass} />}
      {expenseCategory === 'Entretenimiento y ocio' && <Clapperboard className={iconClass} />}
    </div>
  );
}
