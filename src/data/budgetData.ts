export type ExpenseCategory =
  | 'Alimentación'
  | 'Transporte'
  | 'Servicios públicos'
  | 'Ropa y compras personales'
  | 'Entretenimiento y ocio';

export type IncomeCategory =
  | 'Salario'
  | 'Trabajo independiente'
  | 'Negocio'
  | 'Inversiones'
  | 'Regalo'
  | 'Bonificación'
  | 'Reembolso'
  | 'Otro';

export type PaymentMethod =
  | 'Efectivo'
  | 'Cuenta bancaria'
  | 'Nequi'
  | 'Daviplata'
  | 'Tarjeta'
  | 'Otro';

export const ALL_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Alimentación',
  'Transporte',
  'Servicios públicos',
  'Ropa y compras personales',
  'Entretenimiento y ocio',
];

export const ALL_CATEGORIES = ALL_EXPENSE_CATEGORIES;

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salario',
  'Trabajo independiente',
  'Negocio',
  'Inversiones',
  'Regalo',
  'Bonificación',
  'Reembolso',
  'Otro',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Efectivo',
  'Cuenta bancaria',
  'Nequi',
  'Daviplata',
  'Tarjeta',
  'Otro',
];

export interface BudgetMovement {
  id: string;
  type: 'expense' | 'income';
  day: number;
  dateLabel: string;
  fullDateISO?: string;
  timeLabel: string;
  category: ExpenseCategory | IncomeCategory;
  description: string;
  amount: number;
  paymentMethod?: PaymentMethod;
  notes?: string;
  order?: number;
}

export type ExpenseItem = BudgetMovement;

export interface MonthlyBudgetData {
  id: string;
  label: string;
  shortLabel: string;
  monthAbbrev: string;
  year: number;
  monthNumber: number;
  periodNote: string;
  totalDays: number;
  elapsedDays: number;
  monthlyBudget: number;
  expenses: BudgetMovement[];
}

export const CATEGORY_STYLES: Record<
  ExpenseCategory,
  {
    bgTint: string;
    iconColor: string;
    barColor: string;
  }
> = {
  Alimentación: {
    bgTint: 'bg-emerald-50',
    iconColor: 'text-emerald-700',
    barColor: 'bg-emerald-600',
  },
  Transporte: {
    bgTint: 'bg-sky-50',
    iconColor: 'text-sky-700',
    barColor: 'bg-sky-600',
  },
  'Servicios públicos': {
    bgTint: 'bg-amber-50',
    iconColor: 'text-amber-700',
    barColor: 'bg-amber-500',
  },
  'Ropa y compras personales': {
    bgTint: 'bg-slate-100',
    iconColor: 'text-slate-700',
    barColor: 'bg-slate-700',
  },
  'Entretenimiento y ocio': {
    bgTint: 'bg-teal-50',
    iconColor: 'text-teal-700',
    barColor: 'bg-teal-600',
  },
};

export function formatCOP(amount: number): string {
  const formatted = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `$${formatted} COP`;
}

export function formatCompactCOP(amount: number): string {
  if (amount >= 1_000_000) {
    const millions = (amount / 1_000_000).toFixed(1).replace('.', ',');
    return `$${millions}M`;
  }
  if (amount >= 1_000) {
    return `$${Math.round(amount / 1_000)}k`;
  }
  return `$${amount}`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`;
}

export function sortExpensesChronological(movements: BudgetMovement[]): BudgetMovement[] {
  return [...movements].sort((a, b) => {
    if ((b.order ?? 0) !== (a.order ?? 0) && ((b.order ?? 0) > 1000 || (a.order ?? 0) > 1000)) {
      return (b.order ?? 0) - (a.order ?? 0);
    }
    if (b.day !== a.day) return b.day - a.day;
    return (b.order ?? 0) - (a.order ?? 0);
  });
}

const SPANISH_MONTHS = [
  { name: 'Enero', abbrev: 'ene', short: 'Ene' },
  { name: 'Febrero', abbrev: 'feb', short: 'Feb' },
  { name: 'Marzo', abbrev: 'mar', short: 'Mar' },
  { name: 'Abril', abbrev: 'abr', short: 'Abr' },
  { name: 'Mayo', abbrev: 'may', short: 'May' },
  { name: 'Junio', abbrev: 'jun', short: 'Jun' },
  { name: 'Julio', abbrev: 'jul', short: 'Jul' },
  { name: 'Agosto', abbrev: 'ago', short: 'Ago' },
  { name: 'Septiembre', abbrev: 'sep', short: 'Sep' },
  { name: 'Octubre', abbrev: 'oct', short: 'Oct' },
  { name: 'Noviembre', abbrev: 'nov', short: 'Nov' },
  { name: 'Diciembre', abbrev: 'dic', short: 'Dic' },
];

export function buildEmptyMonthTemplate(
  monthId: string,
  monthlyBudget: number
): MonthlyBudgetData {
  const [yearStr, monthStr] = monthId.split('-');
  const year = Number(yearStr) || new Date().getFullYear();
  const monthNumber = Math.min(Math.max(Number(monthStr) || 1, 1), 12);
  const meta = SPANISH_MONTHS[monthNumber - 1];
  const totalDays = new Date(year, monthNumber, 0).getDate();
  const now = new Date();
  const isCurrentMonth =
    now.getFullYear() === year && now.getMonth() + 1 === monthNumber;
  const elapsedDays = isCurrentMonth ? Math.min(now.getDate(), totalDays) : totalDays;

  return {
    id: monthId,
    label: `${meta.name} ${year}`,
    shortLabel: `${meta.short} ${year}`,
    monthAbbrev: meta.abbrev,
    year,
    monthNumber,
    periodNote: isCurrentMonth
      ? `Del 1 al ${elapsedDays} de ${meta.name.toLowerCase()}`
      : `Mes · ${totalDays} días`,
    totalDays,
    elapsedDays,
    monthlyBudget,
    expenses: [],
  };
}

export function getRecentMonthIds(): string[] {
  const now = new Date();
  const ids: string[] = [];
  for (let offset = 0; offset < 3; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    ids.push(`${y}-${m}`);
  }
  return ids;
}

export function createDefaultEmptyMonths(
  defaultMonthlyBudget: number
): MonthlyBudgetData[] {
  return getRecentMonthIds().map((id) =>
    buildEmptyMonthTemplate(id, defaultMonthlyBudget)
  );
}

export const INITIAL_MONTHLY_BUDGETS: MonthlyBudgetData[] = [
  {
    id: '2026-12',
    label: 'Diciembre 2026',
    shortLabel: 'Dic 2026',
    monthAbbrev: 'dic',
    year: 2026,
    monthNumber: 12,
    periodNote: 'Del 1 al 2 de diciembre',
    totalDays: 31,
    elapsedDays: 2,
    monthlyBudget: 2_800_000,
    expenses: [],
  },
  {
    id: '2026-11',
    label: 'Noviembre 2026',
    shortLabel: 'Nov 2026',
    monthAbbrev: 'nov',
    year: 2026,
    monthNumber: 11,
    periodNote: 'Mes cerrado · 30 días',
    totalDays: 30,
    elapsedDays: 30,
    monthlyBudget: 2_150_000,
    expenses: [
      { id: 'n-01', type: 'expense', day: 1, dateLabel: '01 nov 2026', timeLabel: '10:00', category: 'Alimentación', description: 'Mercado inicio de mes', amount: 172_000, order: 1 },
      { id: 'n-02', type: 'expense', day: 2, dateLabel: '02 nov 2026', timeLabel: '07:30', category: 'Transporte', description: 'Recarga mensual de pasajes', amount: 45_000, order: 2 },
      { id: 'n-03', type: 'expense', day: 4, dateLabel: '04 nov 2026', timeLabel: '15:40', category: 'Servicios públicos', description: 'Factura de energía eléctrica', amount: 134_000, order: 3 },
      { id: 'n-04', type: 'expense', day: 5, dateLabel: '05 nov 2026', timeLabel: '12:50', category: 'Alimentación', description: 'Almuerzo corriente', amount: 19_500, order: 4 },
      { id: 'n-05', type: 'expense', day: 7, dateLabel: '07 nov 2026', timeLabel: '17:20', category: 'Ropa y compras personales', description: 'Artículos de cuidado personal', amount: 92_000, order: 5 },
      { id: 'n-06', type: 'expense', day: 8, dateLabel: '08 nov 2026', timeLabel: '20:15', category: 'Entretenimiento y ocio', description: 'Salida a restaurante y bolos', amount: 118_000, order: 6 },
      { id: 'n-07', type: 'expense', day: 10, dateLabel: '10 nov 2026', timeLabel: '11:10', category: 'Servicios públicos', description: 'Servicio de acueducto', amount: 82_000, order: 7 },
      { id: 'n-08', type: 'expense', day: 11, dateLabel: '11 nov 2026', timeLabel: '18:05', category: 'Transporte', description: 'Viaje en servicio especial', amount: 26_000, order: 8 },
      { id: 'n-09', type: 'expense', day: 13, dateLabel: '13 nov 2026', timeLabel: '16:35', category: 'Alimentación', description: 'Compra de granos y lácteos', amount: 88_000, order: 9 },
      { id: 'n-10', type: 'expense', day: 15, dateLabel: '15 nov 2026', timeLabel: '14:00', category: 'Servicios públicos', description: 'Plan de internet y telefonía', amount: 115_000, order: 10 },
      { id: 'n-11', type: 'expense', day: 16, dateLabel: '16 nov 2026', timeLabel: '11:45', category: 'Alimentación', description: 'Mercado quincenal completo', amount: 189_000, order: 11 },
      { id: 'n-12', type: 'expense', day: 18, dateLabel: '18 nov 2026', timeLabel: '08:00', category: 'Transporte', description: 'Recarga de transporte', amount: 36_000, order: 12 },
      { id: 'n-13', type: 'expense', day: 20, dateLabel: '20 nov 2026', timeLabel: '17:50', category: 'Ropa y compras personales', description: 'Chaqueta impermeable', amount: 195_000, order: 13 },
      { id: 'n-14', type: 'expense', day: 22, dateLabel: '22 nov 2026', timeLabel: '15:20', category: 'Entretenimiento y ocio', description: 'Entrada a museo y café', amount: 46_000, order: 14 },
      { id: 'n-15', type: 'expense', day: 24, dateLabel: '24 nov 2026', timeLabel: '10:30', category: 'Servicios públicos', description: 'Servicio de gas domiciliario', amount: 44_500, order: 15 },
      { id: 'n-16', type: 'expense', day: 25, dateLabel: '25 nov 2026', timeLabel: '13:15', category: 'Alimentación', description: 'Almuerzo de trabajo', amount: 28_000, order: 16 },
      { id: 'n-17', type: 'expense', day: 27, dateLabel: '27 nov 2026', timeLabel: '16:10', category: 'Ropa y compras personales', description: 'Accesorios de escritorio', amount: 68_000, order: 17 },
      { id: 'n-18', type: 'expense', day: 28, dateLabel: '28 nov 2026', timeLabel: '19:30', category: 'Entretenimiento y ocio', description: 'Teatro y cena ligera', amount: 154_000, order: 18 },
      { id: 'n-19', type: 'expense', day: 29, dateLabel: '29 nov 2026', timeLabel: '14:40', category: 'Transporte', description: 'Pasajes de fin de semana', amount: 22_000, order: 19 },
      { id: 'n-20', type: 'expense', day: 30, dateLabel: '30 nov 2026', timeLabel: '09:50', category: 'Alimentación', description: 'Frutas, pan y café', amount: 49_000, order: 20 },
    ],
  },
  {
    id: '2026-10',
    label: 'Octubre 2026',
    shortLabel: 'Oct 2026',
    monthAbbrev: 'oct',
    year: 2026,
    monthNumber: 10,
    periodNote: 'Mes cerrado · 31 días',
    totalDays: 31,
    elapsedDays: 31,
    monthlyBudget: 3_500_000,
    expenses: [
      { id: 'o-01', type: 'expense', day: 1, dateLabel: '01 oct 2026', timeLabel: '10:20', category: 'Alimentación', description: 'Mercado general del mes', amount: 190_000, order: 1 },
      { id: 'o-02', type: 'expense', day: 3, dateLabel: '03 oct 2026', timeLabel: '15:10', category: 'Servicios públicos', description: 'Factura de energía eléctrica', amount: 121_000, order: 2 },
      { id: 'o-03', type: 'expense', day: 4, dateLabel: '04 oct 2026', timeLabel: '07:40', category: 'Transporte', description: 'Recarga tarjeta transporte', amount: 40_000, order: 3 },
      { id: 'o-04', type: 'expense', day: 6, dateLabel: '06 oct 2026', timeLabel: '13:05', category: 'Alimentación', description: 'Almuerzo y jugo natural', amount: 21_000, order: 4 },
      { id: 'o-05', type: 'expense', day: 8, dateLabel: '08 oct 2026', timeLabel: '17:30', category: 'Ropa y compras personales', description: 'Pantalón de dril', amount: 138_000, order: 5 },
      { id: 'o-06', type: 'expense', day: 10, dateLabel: '10 oct 2026', timeLabel: '11:45', category: 'Servicios públicos', description: 'Servicio de agua y alcantarillado', amount: 79_000, order: 6 },
      { id: 'o-07', type: 'expense', day: 12, dateLabel: '12 oct 2026', timeLabel: '18:15', category: 'Entretenimiento y ocio', description: 'Tarde de cine en familia', amount: 74_000, order: 7 },
      { id: 'o-08', type: 'expense', day: 14, dateLabel: '14 oct 2026', timeLabel: '16:00', category: 'Alimentación', description: 'Compra de carnes y granos', amount: 148_000, order: 8 },
      { id: 'o-09', type: 'expense', day: 16, dateLabel: '16 oct 2026', timeLabel: '14:25', category: 'Servicios públicos', description: 'Plan de internet hogar', amount: 95_000, order: 9 },
      { id: 'o-10', type: 'expense', day: 18, dateLabel: '18 oct 2026', timeLabel: '09:10', category: 'Transporte', description: 'Viaje interurbano corto', amount: 52_000, order: 10 },
      { id: 'o-11', type: 'expense', day: 20, dateLabel: '20 oct 2026', timeLabel: '08:50', category: 'Alimentación', description: 'Desayuno y cafetería', amount: 19_500, order: 11 },
      { id: 'o-12', type: 'expense', day: 22, dateLabel: '22 oct 2026', timeLabel: '17:40', category: 'Ropa y compras personales', description: 'Camisa formal', amount: 112_000, order: 12 },
      { id: 'o-13', type: 'expense', day: 24, dateLabel: '24 oct 2026', timeLabel: '11:05', category: 'Servicios públicos', description: 'Servicio de gas natural', amount: 39_500, order: 13 },
      { id: 'o-14', type: 'expense', day: 26, dateLabel: '26 oct 2026', timeLabel: '18:30', category: 'Alimentación', description: 'Reposición de despensa', amount: 125_000, order: 14 },
      { id: 'o-15', type: 'expense', day: 28, dateLabel: '28 oct 2026', timeLabel: '20:20', category: 'Entretenimiento y ocio', description: 'Entrada concierto acústico', amount: 165_000, order: 15 },
      { id: 'o-16', type: 'expense', day: 29, dateLabel: '29 oct 2026', timeLabel: '07:55', category: 'Transporte', description: 'Recarga semanal de bus', amount: 24_000, order: 16 },
      { id: 'o-17', type: 'expense', day: 30, dateLabel: '30 oct 2026', timeLabel: '20:45', category: 'Alimentación', description: 'Cena de cierre de mes', amount: 92_000, order: 17 },
      { id: 'o-18', type: 'expense', day: 31, dateLabel: '31 oct 2026', timeLabel: '15:35', category: 'Entretenimiento y ocio', description: 'Libros y revista cultural', amount: 58_000, order: 18 },
    ],
  },
];
