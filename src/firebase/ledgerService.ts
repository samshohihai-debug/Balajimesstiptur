import { User } from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { isValidDateString, roundMoney } from '../lib/ledger';
import {
  EntryFormData,
  FIELD_LIMITS,
  MEAL_TYPE_OPTIONS,
  MealType,
  MessEntry,
} from '../types/ledger';
import { OperationType, db, handleFirestoreError } from './config';

const ENTRIES_COLLECTION = 'mess_entries';
const ADMINS_COLLECTION = 'admins';
const PRIMARY_ADMIN_EMAIL = 'samshohihai@gmail.com';
const MAX_LEDGER_LIMIT = 1000;

const VALID_MEAL_VALUES = new Set<MealType>(MEAL_TYPE_OPTIONS.map((m) => m.value));

function parseTimestamp(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function mapDocToEntry(id: string, data: Record<string, unknown>): MessEntry | null {
  const type = data.type;
  if (type !== 'income' && type !== 'expense') return null;

  const amount = typeof data.amount === 'number' ? data.amount : Number(data.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const date = typeof data.date === 'string' ? data.date : '';
  if (!isValidDateString(date)) return null;

  const mealRaw = typeof data.mealType === 'string' ? (data.mealType as MealType) : undefined;
  const mealType = mealRaw && VALID_MEAL_VALUES.has(mealRaw) ? mealRaw : undefined;

  return {
    id,
    type,
    amount: roundMoney(amount),
    date,
    category: typeof data.category === 'string' && data.category.trim() ? data.category.trim() : undefined,
    description:
      typeof data.description === 'string' && data.description.trim()
        ? data.description.trim()
        : undefined,
    mealType,
    paymentMethod:
      typeof data.paymentMethod === 'string' && data.paymentMethod.trim()
        ? data.paymentMethod.trim()
        : undefined,
    notes: typeof data.notes === 'string' && data.notes.trim() ? data.notes.trim() : undefined,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdAt: parseTimestamp(data.createdAt),
    updatedAt: parseTimestamp(data.updatedAt),
  };
}

function sortEntries(entries: MessEntry[]): MessEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    const ta = a.createdAt?.getTime() ?? 0;
    const tb = b.createdAt?.getTime() ?? 0;
    if (ta !== tb) return tb - ta;
    return b.id.localeCompare(a.id);
  });
}

/** Validate and sanitize entry form input against firebase-blueprint.json bounds. */
export function validateEntryForm(form: EntryFormData): {
  valid: boolean;
  error?: string;
  sanitized?: {
    type: 'income' | 'expense';
    amount: number;
    date: string;
    category?: string;
    description?: string;
    mealType?: MealType;
    paymentMethod?: string;
    notes?: string;
  };
} {
  const cleanedAmount = form.amount.replace(/,/g, '').trim();
  if (!cleanedAmount) {
    return { valid: false, error: 'Please enter an amount.' };
  }
  const amountNum = Number(cleanedAmount);
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    return { valid: false, error: 'Amount must be a number greater than 0.' };
  }
  if (amountNum > FIELD_LIMITS.amountMax) {
    return { valid: false, error: 'Amount exceeds the maximum allowed limit.' };
  }

  const dateStr = form.date.trim();
  if (!isValidDateString(dateStr)) {
    return { valid: false, error: 'Please pick a valid date (YYYY-MM-DD).' };
  }

  const category = form.category.trim().slice(0, FIELD_LIMITS.categoryMax);
  const description = form.description.trim().slice(0, FIELD_LIMITS.descriptionMax);
  const paymentMethod = form.paymentMethod.trim().slice(0, FIELD_LIMITS.paymentMethodMax);
  const notes = form.notes.trim().slice(0, FIELD_LIMITS.notesMax);
  const mealType =
    form.mealType && VALID_MEAL_VALUES.has(form.mealType) ? form.mealType : undefined;

  return {
    valid: true,
    sanitized: {
      type: form.type,
      amount: roundMoney(amountNum),
      date: dateStr,
      category: category || undefined,
      description: description || undefined,
      mealType,
      paymentMethod: paymentMethod || undefined,
      notes: notes || undefined,
    },
  };
}

/** Verify whether the signed-in Google account has admin authorization. */
export async function verifyAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === PRIMARY_ADMIN_EMAIL) {
    return true;
  }

  const path = `${ADMINS_COLLECTION}/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch (error) {
    console.warn('Admin membership check returned non-admin for path:', path, error);
    return false;
  }
}

/** Live read-only subscription to the bounded Balaji Mess ledger. */
export function subscribeToEntries(
  onData: (entries: MessEntry[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(
    collection(db, ENTRIES_COLLECTION),
    where('type', 'in', ['income', 'expense']),
    limit(MAX_LEDGER_LIMIT),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped: MessEntry[] = [];
      snapshot.forEach((docSnap) => {
        const entry = mapDocToEntry(docSnap.id, docSnap.data());
        if (entry) mapped.push(entry);
      });
      onData(sortEntries(mapped));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ENTRIES_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

/** Create a new ledger entry (enforced server-side by Firestore security rules). */
export async function createLedgerEntry(form: EntryFormData, user: User): Promise<string> {
  const check = validateEntryForm(form);
  if (!check.valid || !check.sanitized) {
    throw new Error(check.error ?? 'Invalid entry details.');
  }

  const s = check.sanitized;
  const payload: Record<string, unknown> = {
    type: s.type,
    amount: s.amount,
    date: s.date,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (s.category) payload.category = s.category;
  if (s.description) payload.description = s.description;
  if (s.mealType) payload.mealType = s.mealType;
  if (s.paymentMethod) payload.paymentMethod = s.paymentMethod;
  if (s.notes) payload.notes = s.notes;

  try {
    const ref = await addDoc(collection(db, ENTRIES_COLLECTION), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, ENTRIES_COLLECTION);
  }
}

/** Update an existing ledger entry (removes cleared optional fields cleanly). */
export async function updateLedgerEntry(entryId: string, form: EntryFormData): Promise<void> {
  const check = validateEntryForm(form);
  if (!check.valid || !check.sanitized) {
    throw new Error(check.error ?? 'Invalid entry details.');
  }

  const s = check.sanitized;
  const payload: Record<string, unknown> = {
    type: s.type,
    amount: s.amount,
    date: s.date,
    category: s.category ? s.category : deleteField(),
    description: s.description ? s.description : deleteField(),
    mealType: s.mealType ? s.mealType : deleteField(),
    paymentMethod: s.paymentMethod ? s.paymentMethod : deleteField(),
    notes: s.notes ? s.notes : deleteField(),
    updatedAt: serverTimestamp(),
  };

  const docPath = `${ENTRIES_COLLECTION}/${entryId}`;
  try {
    await updateDoc(doc(db, ENTRIES_COLLECTION, entryId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

/** Permanently delete a ledger entry (enforced server-side by Firestore security rules). */
export async function deleteLedgerEntry(entryId: string): Promise<void> {
  const docPath = `${ENTRIES_COLLECTION}/${entryId}`;
  try {
    await deleteDoc(doc(db, ENTRIES_COLLECTION, entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
