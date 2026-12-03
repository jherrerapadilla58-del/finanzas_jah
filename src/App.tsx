/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  LogOut,
  Plus,
  ReceiptText,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BudgetMovement,
  ExpenseCategory,
  IncomeCategory,
  PaymentMethod,
  formatCOP,
} from './data/budgetData';
import { MonthlySummary } from './components/MonthlySummary';
import { DailyExpensesChart } from './components/DailyExpensesChart';
import { CategoryBreakdown } from './components/CategoryBreakdown';
import { RecentMovements } from './components/RecentMovements';
import { BudgetProgressCard } from './components/BudgetProgressCard';
import { MovimientosView } from './components/MovimientosView';
import { ExpenseDetailView } from './components/ExpenseDetailView';
import { RegisterExpenseView } from './components/RegisterExpenseView';
import { RegisterIncomeView } from './components/RegisterIncomeView';
import {
  AssistantChatMessage,
  AssistantDrawer,
} from './components/AssistantDrawer';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingBudgetView } from './components/OnboardingBudgetView';
import {
  deriveDisplayName,
  useUserBudgetStore,
} from './hooks/useUserBudgetStore';

type ScreenView =
  | 'dashboard'
  | 'movements'
  | 'detail'
  | 'register'
  | 'register-income';

const MONTH_ABBREVS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const INITIAL_ASSISTANT_MESSAGE: AssistantChatMessage = {
  id: 'welcome-assistant',
  role: 'assistant',
  text: '¡Hola! Soy tu asistente financiero. Dime qué pagaste en lenguaje natural, envíame una foto de tu recibo o graba una nota de voz, o pregúntame cuánto dinero te queda disponible.',
};

export default function App() {
  const {
    authUser,
    authReady,
    profile,
    profileLoading,
    monthsList,
    activeMonth,
    setSelectedMonthId,
    fatalError,
    completeOnboarding,
    updateDisplayName,
    updateMonthBudget,
    addMovement,
    logout,
  } = useUserBudgetStore();

  if (fatalError) {
    throw fatalError;
  }

  const [activeScreen, setActiveScreen] = useState<ScreenView>('dashboard');
  const [selectedMovementId, setSelectedMovementId] = useState<string | null>(null);
  const [detailOrigin, setDetailOrigin] = useState<'dashboard' | 'movements'>('dashboard');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState<AssistantChatMessage[]>([
    INITIAL_ASSISTANT_MESSAGE,
  ]);

  // Reset UI navigation & chat state whenever the signed-in account changes
  useEffect(() => {
    setActiveScreen('dashboard');
    setSelectedMovementId(null);
    setSavedNotice(null);
    setIsAssistantOpen(false);
    setAssistantMessages([INITIAL_ASSISTANT_MESSAGE]);
  }, [authUser?.uid]);

  const userName = useMemo(() => {
    return profile?.displayName || deriveDisplayName(authUser);
  }, [profile?.displayName, authUser]);

  const hasExpenses = useMemo(() => {
    return activeMonth.expenses.some((m) => m.type === 'expense');
  }, [activeMonth]);

  const totalSpent = useMemo(() => {
    return activeMonth.expenses
      .filter((m) => m.type === 'expense')
      .reduce((sum, item) => sum + item.amount, 0);
  }, [activeMonth]);

  const totalIncome = useMemo(() => {
    return activeMonth.expenses
      .filter((m) => m.type === 'income')
      .reduce((sum, item) => sum + item.amount, 0);
  }, [activeMonth]);

  const effectiveBudget = activeMonth.monthlyBudget + totalIncome;
  const availableBalance = effectiveBudget - totalSpent;
  const monthShortName = activeMonth.label.split(' ')[0].toLowerCase();

  const selectedMovement = useMemo(() => {
    if (!selectedMovementId) return null;
    return activeMonth.expenses.find((e) => e.id === selectedMovementId) ?? null;
  }, [activeMonth.expenses, selectedMovementId]);

  const handleOpenDetail = (
    movement: BudgetMovement,
    origin: 'dashboard' | 'movements'
  ) => {
    setSelectedMovementId(movement.id);
    setDetailOrigin(origin);
    setActiveScreen('detail');
  };

  const handleSaveNewExpense = async (payload: {
    amount: number;
    category: ExpenseCategory;
    description: string;
    day: number;
  }) => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const dayPadded = String(payload.day).padStart(2, '0');
    const monthPadded = String(activeMonth.monthNumber).padStart(2, '0');

    await addMovement(activeMonth, {
      type: 'expense',
      day: payload.day,
      dateLabel: `${dayPadded} ${activeMonth.monthAbbrev} ${activeMonth.year}`,
      fullDateISO: `${activeMonth.year}-${monthPadded}-${dayPadded}`,
      timeLabel: `${hours}:${minutes}`,
      category: payload.category,
      description: payload.description,
      amount: payload.amount,
      order: Date.now(),
    });

    setSavedNotice(
      `Gasto guardado: ${formatCOP(payload.amount)} en ${payload.category} (${payload.description}).`
    );
    setActiveScreen('dashboard');
  };

  const handleRegisterExpenseFromAssistant = (payload: {
    amount: number;
    date: string;
    description: string;
    category: ExpenseCategory;
  }) => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const parts = payload.date.split('-');
    const parsedDay = Math.min(
      Math.max(Number(parts[2]) || activeMonth.elapsedDays, 1),
      activeMonth.totalDays
    );
    const dayPadded = String(parsedDay).padStart(2, '0');

    void addMovement(activeMonth, {
      type: 'expense',
      day: parsedDay,
      dateLabel: `${dayPadded} ${activeMonth.monthAbbrev} ${activeMonth.year}`,
      fullDateISO: payload.date,
      timeLabel: `${hours}:${minutes}`,
      category: payload.category,
      description: payload.description,
      amount: payload.amount,
      order: Date.now(),
    });

    setSavedNotice(
      `¡Listo, ${userName}! Gasto registrado por el asistente: ${formatCOP(payload.amount)} en ${payload.category}.`
    );
  };

  const handleSaveNewIncome = async (payload: {
    amount: number;
    description: string;
    category: IncomeCategory;
    dateISO: string;
    paymentMethod: PaymentMethod;
    notes: string;
  }) => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');

    const [yStr, mStr, dStr] = payload.dateISO.split('-');
    const parsedDay = Math.min(Math.max(Number(dStr) || 1, 1), activeMonth.totalDays);
    const parsedMonthIdx = Math.min(Math.max((Number(mStr) || 1) - 1, 0), 11);
    const isToday = payload.dateISO === getTodayISO();

    const dateLabel = isToday
      ? 'Hoy'
      : `${String(parsedDay).padStart(2, '0')} ${MONTH_ABBREVS[parsedMonthIdx]} ${yStr}`;

    await addMovement(activeMonth, {
      type: 'income',
      day: parsedDay,
      dateLabel,
      fullDateISO: payload.dateISO,
      timeLabel: `${hours}:${minutes}`,
      category: payload.category,
      description: payload.description,
      amount: payload.amount,
      paymentMethod: payload.paymentMethod,
      notes: payload.notes || undefined,
      order: Date.now(),
    });

    setSavedNotice('✅ Ingreso registrado correctamente.');
    setActiveScreen('dashboard');
  };

  const handleSelectMonth = (monthId: string) => {
    setSelectedMonthId(monthId);
    setSelectedMovementId(null);
    setSavedNotice(null);
    if (activeScreen === 'detail') {
      setActiveScreen('dashboard');
    }
  };

  const handleUpdateBudget = (newBudget: number) => {
    void updateMonthBudget(activeMonth, newBudget);
    setSavedNotice(
      `Presupuesto de ${activeMonth.label} actualizado a ${formatCOP(newBudget)}.`
    );
  };

  if (!authReady || (authUser && profileLoading)) {
    return (
      <div className="min-h-screen bg-[#f6f4ec] text-[#141917] flex flex-col items-center justify-center p-6">
        <div className="w-10 h-10 rounded-full border-3 border-[#DCE9E1] border-t-[#085E43] animate-spin mb-4" />
        <p className="text-sm font-medium text-[#4B5550]">
          Cargando tu presupuesto...
        </p>
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen />;
  }

  if (!profile?.onboardingCompleted) {
    return (
      <OnboardingBudgetView
        userName={userName}
        userEmail={authUser.email ?? ''}
        monthLabel={activeMonth.label}
        onConfirmBudget={completeOnboarding}
        onSignOut={logout}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[#f6f4ec] text-[#141917] flex flex-col overflow-x-hidden">
      {/* Subtle organic botanical sage backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-24 -right-24 w-[620px] h-[620px] rounded-full bg-[#DCE9E1]/55 blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-[420px] h-[420px] rounded-full bg-[#E5EDE4]/60 blur-3xl" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-10 bg-white/80 backdrop-blur-md border-b border-white/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between gap-4">
          {/* Left Brand Mark */}
          <button
            type="button"
            onClick={() => setActiveScreen('dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
          >
            <svg
              width="28"
              height="24"
              viewBox="0 0 28 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-7 h-6 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M3 21L10.5 4.5L15.5 14L19 9L25 21H19.8L18.5 17.5L14.5 21H10.8L13.2 15.2L10.3 9.8L6.2 21H3Z"
                fill="#085E43"
              />
            </svg>
            <span className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#141917] whitespace-nowrap">
              Mi Presupuesto Mensual
            </span>
          </button>

          {/* Center Screen Navigation */}
          <nav
            className="hidden md:flex items-center gap-1.5"
            aria-label="Navegación principal"
          >
            <button
              type="button"
              onClick={() => setActiveScreen('dashboard')}
              className={`px-4 py-2 text-sm font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScreen === 'dashboard'
                  ? 'bg-[#085E43] text-white shadow-xs'
                  : 'text-[#3F4844] hover:text-[#141917] hover:bg-black/[0.04]'
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('movements')}
              className={`px-4 py-2 text-sm font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScreen === 'movements'
                  ? 'bg-[#085E43] text-white shadow-xs'
                  : 'text-[#3F4844] hover:text-[#141917] hover:bg-black/[0.04]'
              }`}
            >
              Movimientos
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('detail')}
              className={`px-4 py-2 text-sm font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScreen === 'detail'
                  ? 'bg-[#085E43] text-white shadow-xs'
                  : 'text-[#3F4844] hover:text-[#141917] hover:bg-black/[0.04]'
              }`}
            >
              Detalle
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('register')}
              className={`px-4 py-2 text-sm font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScreen === 'register'
                  ? 'bg-[#5B3DF5] text-white shadow-xs'
                  : 'text-[#3F4844] hover:text-[#5B3DF5] hover:bg-[#5B3DF5]/[0.06]'
              }`}
            >
              Registrar gasto
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('register-income')}
              className={`px-4 py-2 text-sm font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScreen === 'register-income'
                  ? 'bg-[#085E43] text-white shadow-xs'
                  : 'text-[#3F4844] hover:text-[#085E43] hover:bg-[#085E43]/[0.06]'
              }`}
            >
              Registrar ingreso
            </button>
          </nav>

          {/* Right Month Selector + Assistant + Account Logout */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsAssistantOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#5B3DF5]/10 hover:bg-[#5B3DF5]/20 text-[#5B3DF5] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Asistente</span>
            </button>

            <label htmlFor="selector-mes" className="sr-only">
              Mes activo
            </label>
            <select
              id="selector-mes"
              value={activeMonth.id}
              onChange={(e) => handleSelectMonth(e.target.value)}
              className="px-3 py-1.5 rounded-full bg-[#F3F2ED] border border-[#E5E3DC] text-xs sm:text-sm font-medium text-[#141917] focus:outline-none focus:border-[#085E43] cursor-pointer"
            >
              {monthsList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

            <div
              className="hidden lg:flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-full bg-[#F3F2ED] border border-[#E5E3DC]"
              title={authUser.email ?? userName}
            >
              <span className="w-6 h-6 rounded-full bg-[#085E43] text-white text-xs font-semibold flex items-center justify-center uppercase shrink-0">
                {userName.charAt(0)}
              </span>
              <span className="text-xs font-medium text-[#141917] max-w-[96px] truncate">
                {userName}
              </span>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="p-1.5 rounded-full hover:bg-black/[0.06] text-[#4B5550] hover:text-rose-700 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Cerrar sesión"
              title={`Cerrar sesión (${authUser.email ?? userName})`}
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F3F2ED] hover:bg-rose-50 text-[#4B5550] hover:text-rose-700 border border-[#E5E3DC] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile Screen Navigation Row */}
        <div className="md:hidden px-4 pb-3 flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveScreen('dashboard')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeScreen === 'dashboard'
                ? 'bg-[#085E43] text-white'
                : 'bg-white/70 text-[#3F4844] border border-slate-200/70'
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('movements')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeScreen === 'movements'
                ? 'bg-[#085E43] text-white'
                : 'bg-white/70 text-[#3F4844] border border-slate-200/70'
            }`}
          >
            Movimientos
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('detail')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeScreen === 'detail'
                ? 'bg-[#085E43] text-white'
                : 'bg-white/70 text-[#3F4844] border border-slate-200/70'
            }`}
          >
            Detalle
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('register')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeScreen === 'register'
                ? 'bg-[#5B3DF5] text-white'
                : 'bg-white/70 text-[#3F4844] border border-slate-200/70'
            }`}
          >
            Registrar gasto
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('register-income')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeScreen === 'register-income'
                ? 'bg-[#085E43] text-white'
                : 'bg-white/70 text-[#3F4844] border border-slate-200/70'
            }`}
          >
            Registrar ingreso
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
        {/* Confirmation Banner */}
        <AnimatePresence>
          {savedNotice && activeScreen === 'dashboard' && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              role="status"
              className="mb-6 rounded-2xl bg-[#E7F4ED] border border-[#085E43]/25 px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#064A35]"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#085E43] shrink-0" aria-hidden="true" />
                <span className="font-medium">{savedNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setSavedNotice(null)}
                aria-label="Cerrar aviso"
                className="p-1 rounded-full hover:bg-[#085E43]/10 text-[#064A35] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {/* Screen 1: Dashboard */}
          {activeScreen === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="space-y-6"
            >
              <MonthlySummary
                monthLabel={activeMonth.label}
                periodNote={activeMonth.periodNote}
                monthlyBudget={activeMonth.monthlyBudget}
                totalIncome={totalIncome}
                totalSpent={totalSpent}
                availableBalance={availableBalance}
                onRegisterExpense={() => {
                  setSavedNotice(null);
                  setActiveScreen('register');
                }}
                onRegisterIncome={() => {
                  setSavedNotice(null);
                  setActiveScreen('register-income');
                }}
                onUpdateBudget={handleUpdateBudget}
              />

              {hasExpenses ? (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    <div className="lg:col-span-7 flex">
                      <div className="w-full flex flex-col [&>section]:flex-1">
                        <DailyExpensesChart
                          expenses={activeMonth.expenses}
                          totalDays={activeMonth.totalDays}
                          elapsedDays={activeMonth.elapsedDays}
                          monthlyBudget={effectiveBudget}
                          monthShortName={monthShortName}
                        />
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      <CategoryBreakdown
                        expenses={activeMonth.expenses}
                        totalSpent={totalSpent}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    <div className="lg:col-span-7 flex">
                      <div className="w-full flex flex-col [&>section]:flex-1">
                        <RecentMovements
                          expenses={activeMonth.expenses}
                          onSelectExpense={(exp) => handleOpenDetail(exp, 'dashboard')}
                          onViewAllMovements={() => setActiveScreen('movements')}
                        />
                      </div>
                    </div>

                    <div className="lg:col-span-5 flex">
                      <div className="w-full flex flex-col [&>section]:flex-1">
                        <BudgetProgressCard
                          monthlyBudget={activeMonth.monthlyBudget}
                          totalIncome={totalIncome}
                          totalSpent={totalSpent}
                          availableBalance={availableBalance}
                        />
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <section
                  aria-labelledby="dashboard-vacio-titulo"
                  className="mockup-card rounded-[24px] px-6 py-12 sm:py-14 text-center flex flex-col items-center justify-center"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#F3F2ED] text-[#5B3DF5] flex items-center justify-center mb-4">
                    <ReceiptText className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h2
                    id="dashboard-vacio-titulo"
                    className="font-display text-xl sm:text-2xl font-semibold text-[#141917]"
                  >
                    Aún no hay gastos este mes
                  </h2>
                  <p className="mt-2 text-sm text-[#5B6560] max-w-md">
                    Registra el primero y empieza a ver en qué se va la plata
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSavedNotice(null);
                      setActiveScreen('register');
                    }}
                    className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#5B3DF5] hover:bg-[#492CE0] active:scale-[0.98] text-white text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(91,61,245,0.45)] transition-all whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                    <span>Registrar tu primer gasto</span>
                  </button>
                </section>
              )}
            </motion.div>
          )}

          {/* Screen 2: Movimientos */}
          {activeScreen === 'movements' && (
            <motion.div
              key="movements"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <MovimientosView
                monthLabel={activeMonth.label}
                expenses={activeMonth.expenses}
                onSelectExpense={(exp) => handleOpenDetail(exp, 'movements')}
                onBackToDashboard={() => setActiveScreen('dashboard')}
                onRegisterExpense={() => setActiveScreen('register')}
                onRegisterIncome={() => setActiveScreen('register-income')}
              />
            </motion.div>
          )}

          {/* Screen 3: Detalle */}
          {activeScreen === 'detail' && (
            <motion.div
              key="detail"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <ExpenseDetailView
                expense={selectedMovement}
                monthLabel={activeMonth.label}
                monthlyBudget={activeMonth.monthlyBudget}
                totalSpent={totalSpent}
                onBack={() => setActiveScreen(detailOrigin)}
              />
            </motion.div>
          )}

          {/* Screen 4: Registrar nuevo gasto */}
          {activeScreen === 'register' && (
            <motion.div
              key="register"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <RegisterExpenseView
                monthLabel={activeMonth.label}
                monthAbbrev={activeMonth.monthAbbrev}
                year={activeMonth.year}
                totalDays={activeMonth.totalDays}
                defaultDay={activeMonth.elapsedDays}
                availableBalance={availableBalance}
                onSaveExpense={handleSaveNewExpense}
                onCancel={() => setActiveScreen('dashboard')}
              />
            </motion.div>
          )}

          {/* Screen 5: Registrar nuevo ingreso */}
          {activeScreen === 'register-income' && (
            <motion.div
              key="register-income"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <RegisterIncomeView
                monthLabel={activeMonth.label}
                defaultDateISO={getTodayISO()}
                availableBalance={availableBalance}
                onSaveIncome={handleSaveNewIncome}
                onCancel={() => setActiveScreen('dashboard')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Persistent Floating Assistant Button when Drawer is Closed */}
      {!isAssistantOpen && (
        <button
          type="button"
          onClick={() => setIsAssistantOpen(true)}
          aria-label="Abrir asistente financiero"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#5B3DF5] hover:bg-[#492CE0] text-white text-sm font-semibold shadow-[0_14px_28px_-8px_rgba(91,61,245,0.55)] transition-all cursor-pointer"
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Asistente</span>
        </button>
      )}

      {/* Assistant Drawer */}
      <AssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        userName={userName}
        onChangeUserName={(nextName) => {
          void updateDisplayName(nextName);
        }}
        messages={assistantMessages}
        onAddMessage={(msg) =>
          setAssistantMessages((prev) => [...prev, msg])
        }
        budgetContext={{
          monthLabel: activeMonth.label,
          monthlyBudget: activeMonth.monthlyBudget,
          totalIncome,
          totalSpent,
          availableBalance,
          todayISO: getTodayISO(),
        }}
        onRegisterExpense={handleRegisterExpenseFromAssistant}
      />
    </div>
  );
}
