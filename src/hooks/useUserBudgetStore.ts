import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, updateProfile, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BLUEPRINT_LIMITS,
  db,
  handleFirestoreError,
  OperationType,
  sanitizeText,
} from '../firebase';
import {
  BudgetMovement,
  buildEmptyMonthTemplate,
  createDefaultEmptyMonths,
  ExpenseCategory,
  IncomeCategory,
  MonthlyBudgetData,
  PaymentMethod,
} from '../data/budgetData';

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  onboardingCompleted: boolean;
  defaultMonthlyBudget: number;
}

function getCurrentMonthId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function buildValidISODate(monthId: string, day: number): string {
  const [yStr, mStr] = monthId.split('-');
  const dPadded = String(Math.min(Math.max(Math.trunc(day), 1), 31)).padStart(2, '0');
  const candidate = `${yStr}-${mStr}-${dPadded}`;
  return BLUEPRINT_LIMITS.ISO_DATE_PATTERN.test(candidate)
    ? candidate
    : `${getCurrentMonthId()}-01`;
}

export function deriveDisplayName(user: User | null): string {
  if (!user) return 'Usuario';
  const raw =
    user.displayName?.trim() ||
    user.email?.split('@')[0]?.trim() ||
    'Usuario';
  return sanitizeText(raw, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) || 'Usuario';
}

export function useUserBudgetStore() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [storedMonths, setStoredMonths] = useState<Record<string, MonthlyBudgetData>>({});
  const [activeMovements, setActiveMovements] = useState<BudgetMovement[]>([]);
  const [selectedMonthId, setSelectedMonthId] = useState<string>(getCurrentMonthId);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // 1. Auth listener — reset all user state immediately when user changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      setProfile(null);
      setStoredMonths({});
      setActiveMovements([]);
      setSelectedMonthId(getCurrentMonthId());
      setFatalError(null);
      setProfileLoading(Boolean(user));
    });
    return () => unsubscribe();
  }, []);

  // 2. Profile listener (only when authenticated)
  useEffect(() => {
    if (!authReady || !authUser) {
      setProfileLoading(false);
      return;
    }

    const uid = authUser.uid;
    const profilePath = `users/${uid}`;
    const profileRef = doc(db, 'users', uid);

    const unsubscribe = onSnapshot(
      profileRef,
      (snap) => {
        if (!snap.exists()) {
          setProfile(null);
        } else {
          const data = snap.data();
          setProfile({
            uid: String(data.uid ?? uid),
            displayName: String(data.displayName ?? deriveDisplayName(authUser)),
            email: String(data.email ?? authUser.email ?? ''),
            onboardingCompleted: Boolean(data.onboardingCompleted),
            defaultMonthlyBudget: Number(data.defaultMonthlyBudget ?? 0),
          });
        }
        setProfileLoading(false);
      },
      (error) => {
        setProfileLoading(false);
        handleFirestoreError(error, OperationType.GET, profilePath);
      }
    );

    return () => unsubscribe();
  }, [authReady, authUser]);

  // 3. Months collection listener (only after onboarding is completed)
  useEffect(() => {
    if (!authReady || !authUser || !profile?.onboardingCompleted) {
      return;
    }

    const uid = authUser.uid;
    const monthsPath = `users/${uid}/months`;
    const q = query(collection(db, 'users', uid, 'months'), where('userId', '==', uid));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const nextMap: Record<string, MonthlyBudgetData> = {};
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          const monthId = String(d.monthId ?? docSnap.id);
          nextMap[monthId] = {
            id: monthId,
            label: String(d.label ?? monthId),
            shortLabel: String(d.shortLabel ?? monthId),
            monthAbbrev: String(d.monthAbbrev ?? ''),
            year: Number(d.year ?? new Date().getFullYear()),
            monthNumber: Number(d.monthNumber ?? 1),
            periodNote: String(d.periodNote ?? ''),
            totalDays: Number(d.totalDays ?? 30),
            elapsedDays: Number(d.elapsedDays ?? 1),
            monthlyBudget: Number(d.monthlyBudget ?? 0),
            expenses: [],
          };
        });
        setStoredMonths(nextMap);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, monthsPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, authUser, profile?.onboardingCompleted]);

  // 4. Active month movements listener (only after onboarding is completed)
  useEffect(() => {
    if (!authReady || !authUser || !profile?.onboardingCompleted) {
      setActiveMovements([]);
      return;
    }

    const uid = authUser.uid;
    const movementsPath = `users/${uid}/months/${selectedMonthId}/movements`;
    const q = query(
      collection(db, 'users', uid, 'months', selectedMonthId, 'movements'),
      where('userId', '==', uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: BudgetMovement[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          const type: 'expense' | 'income' =
            d.type === 'income' ? 'income' : 'expense';
          items.push({
            id: docSnap.id,
            type,
            day: Number(d.day ?? 1),
            dateLabel: String(d.dateLabel ?? ''),
            fullDateISO: String(d.fullDateISO ?? ''),
            timeLabel: String(d.timeLabel ?? '00:00'),
            category: String(d.category ?? 'Alimentación') as
              | ExpenseCategory
              | IncomeCategory,
            description: String(d.description ?? ''),
            amount: Number(d.amount ?? 0),
            paymentMethod: d.paymentMethod
              ? (String(d.paymentMethod) as PaymentMethod)
              : undefined,
            notes: d.notes ? String(d.notes) : undefined,
            order: Number(d.order ?? 0),
          });
        });
        setActiveMovements(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, movementsPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, authUser, profile?.onboardingCompleted, selectedMonthId]);

  const monthsList = useMemo(() => {
    const fallbackBudget = profile?.defaultMonthlyBudget ?? 0;
    const templates = createDefaultEmptyMonths(fallbackBudget);
    const mergedMap = new Map<string, MonthlyBudgetData>();

    for (const tpl of templates) {
      mergedMap.set(tpl.id, tpl);
    }
    for (const [id, stored] of Object.entries(storedMonths)) {
      mergedMap.set(id, stored);
    }

    return Array.from(mergedMap.values()).sort((a, b) =>
      b.id.localeCompare(a.id)
    );
  }, [profile?.defaultMonthlyBudget, storedMonths]);

  const activeMonth = useMemo(() => {
    const base =
      monthsList.find((m) => m.id === selectedMonthId) ??
      monthsList[0] ??
      buildEmptyMonthTemplate(selectedMonthId, profile?.defaultMonthlyBudget ?? 0);
    return {
      ...base,
      expenses: activeMovements,
    };
  }, [monthsList, selectedMonthId, activeMovements, profile?.defaultMonthlyBudget]);

  const ensureMonthDocument = useCallback(
    async (
      uid: string,
      monthData: MonthlyBudgetData,
      budgetOverride?: number
    ) => {
      const monthId = monthData.id;
      if (storedMonths[monthId]) return;

      const monthPath = `users/${uid}/months/${monthId}`;
      const monthRef = doc(db, 'users', uid, 'months', monthId);
      try {
        const existingSnap = await getDoc(monthRef);
        if (existingSnap.exists()) return;

        await setDoc(monthRef, {
          userId: uid,
          monthId,
          label: sanitizeText(monthData.label, BLUEPRINT_LIMITS.LABEL_MAX),
          shortLabel: sanitizeText(
            monthData.shortLabel,
            BLUEPRINT_LIMITS.SHORT_LABEL_MAX
          ),
          monthAbbrev: sanitizeText(
            monthData.monthAbbrev,
            BLUEPRINT_LIMITS.MONTH_ABBREV_MAX
          ),
          year: Math.trunc(monthData.year),
          monthNumber: Math.trunc(monthData.monthNumber),
          periodNote: sanitizeText(
            monthData.periodNote,
            BLUEPRINT_LIMITS.PERIOD_NOTE_MAX
          ),
          totalDays: Math.trunc(monthData.totalDays),
          elapsedDays: Math.trunc(monthData.elapsedDays),
          monthlyBudget: Math.min(
            Math.max(Number(budgetOverride ?? monthData.monthlyBudget), 0),
            BLUEPRINT_LIMITS.AMOUNT_MAX
          ),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, monthPath);
      }
    },
    [storedMonths]
  );

  const completeOnboarding = useCallback(
    async (initialBudget: number) => {
      if (!authUser) return;
      const uid = authUser.uid;
      const cleanBudget = Math.min(
        Math.max(Math.round(initialBudget), 0),
        BLUEPRINT_LIMITS.AMOUNT_MAX
      );
      const displayName = deriveDisplayName(authUser);
      const email = sanitizeText(
        authUser.email ?? '',
        BLUEPRINT_LIMITS.EMAIL_MAX
      );

      const profilePath = `users/${uid}`;
      const profileRef = doc(db, 'users', uid);

      try {
        if (profile) {
          await updateDoc(profileRef, {
            displayName,
            onboardingCompleted: true,
            defaultMonthlyBudget: cleanBudget,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(profileRef, {
            uid,
            displayName,
            email,
            onboardingCompleted: true,
            defaultMonthlyBudget: cleanBudget,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, profilePath);
      }

      const currentMonthId = getCurrentMonthId();
      const monthTpl = buildEmptyMonthTemplate(currentMonthId, cleanBudget);
      const monthPath = `users/${uid}/months/${currentMonthId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'months', currentMonthId), {
          userId: uid,
          monthId: currentMonthId,
          label: sanitizeText(monthTpl.label, BLUEPRINT_LIMITS.LABEL_MAX),
          shortLabel: sanitizeText(
            monthTpl.shortLabel,
            BLUEPRINT_LIMITS.SHORT_LABEL_MAX
          ),
          monthAbbrev: sanitizeText(
            monthTpl.monthAbbrev,
            BLUEPRINT_LIMITS.MONTH_ABBREV_MAX
          ),
          year: monthTpl.year,
          monthNumber: monthTpl.monthNumber,
          periodNote: sanitizeText(
            monthTpl.periodNote,
            BLUEPRINT_LIMITS.PERIOD_NOTE_MAX
          ),
          totalDays: monthTpl.totalDays,
          elapsedDays: monthTpl.elapsedDays,
          monthlyBudget: cleanBudget,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, monthPath);
      }
    },
    [authUser, profile]
  );

  const updateDisplayName = useCallback(
    async (newName: string) => {
      if (!authUser) return;
      const cleanName = sanitizeText(newName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
      if (cleanName.length < 1) return;

      const uid = authUser.uid;
      const profilePath = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          displayName: cleanName,
          updatedAt: serverTimestamp(),
        });
        await updateProfile(authUser, { displayName: cleanName }).catch(() => {});
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, profilePath);
      }
    },
    [authUser]
  );

  const updateMonthBudget = useCallback(
    async (monthData: MonthlyBudgetData, newBudget: number) => {
      if (!authUser) return;
      const uid = authUser.uid;
      const cleanBudget = Math.min(
        Math.max(Math.round(newBudget), 0),
        BLUEPRINT_LIMITS.AMOUNT_MAX
      );
      const monthId = monthData.id;
      const monthPath = `users/${uid}/months/${monthId}`;
      const monthRef = doc(db, 'users', uid, 'months', monthId);

      try {
        if (!storedMonths[monthId]) {
          const snap = await getDoc(monthRef);
          if (!snap.exists()) {
            await ensureMonthDocument(uid, monthData, cleanBudget);
            return;
          }
        }
        await updateDoc(monthRef, {
          monthlyBudget: cleanBudget,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, monthPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    },
    [authUser, storedMonths, ensureMonthDocument]
  );

  const addMovement = useCallback(
    async (monthData: MonthlyBudgetData, movement: Omit<BudgetMovement, 'id'>) => {
      if (!authUser) return;
      const uid = authUser.uid;
      const monthId = monthData.id;

      await ensureMonthDocument(uid, monthData);

      const safeDay = Math.min(
        Math.max(Math.trunc(movement.day), 1),
        Math.trunc(monthData.totalDays)
      );
      const movementId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const movementPath = `users/${uid}/months/${monthId}/movements/${movementId}`;
      const fullDateISO =
        movement.fullDateISO &&
        BLUEPRINT_LIMITS.ISO_DATE_PATTERN.test(movement.fullDateISO)
          ? movement.fullDateISO
          : buildValidISODate(monthId, safeDay);

      const cleanAmount = Math.min(
        Math.max(Number(movement.amount), 1),
        BLUEPRINT_LIMITS.AMOUNT_MAX
      );

      try {
        await setDoc(doc(db, 'users', uid, 'months', monthId, 'movements', movementId), {
          userId: uid,
          monthId,
          type: movement.type === 'income' ? 'income' : 'expense',
          day: safeDay,
          dateLabel:
            sanitizeText(movement.dateLabel, BLUEPRINT_LIMITS.LABEL_MAX) ||
            fullDateISO,
          fullDateISO,
          timeLabel:
            sanitizeText(movement.timeLabel, BLUEPRINT_LIMITS.TIME_LABEL_MAX) ||
            '12:00',
          category:
            sanitizeText(movement.category, BLUEPRINT_LIMITS.CATEGORY_MAX) ||
            'Alimentación',
          description:
            sanitizeText(
              movement.description,
              BLUEPRINT_LIMITS.DESCRIPTION_MAX
            ) || 'Movimiento',
          amount: cleanAmount,
          paymentMethod: sanitizeText(
            movement.paymentMethod ?? '',
            BLUEPRINT_LIMITS.PAYMENT_METHOD_MAX
          ),
          notes: sanitizeText(movement.notes ?? '', BLUEPRINT_LIMITS.NOTES_MAX),
          order: Number.isFinite(movement.order) ? Number(movement.order) : Date.now(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, movementPath);
      }

      if (movement.type === 'expense' && safeDay > monthData.elapsedDays) {
        const monthPath = `users/${uid}/months/${monthId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'months', monthId), {
            elapsedDays: safeDay,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, monthPath);
        }
      }
    },
    [authUser, ensureMonthDocument]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  return {
    authUser,
    authReady,
    profile,
    profileLoading,
    monthsList,
    activeMonth,
    selectedMonthId,
    setSelectedMonthId,
    fatalError,
    completeOnboarding,
    updateDisplayName,
    updateMonthBudget,
    addMovement,
    logout,
  };
}
