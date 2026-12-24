import { useCallback, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLogin } from './components/AdminLogin';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { EntryFormModal } from './components/EntryFormModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppMode, Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PublicDashboard } from './components/PublicDashboard';
import { auth, googleProvider, testConnection } from './firebase/config';
import {
  createLedgerEntry,
  deleteLedgerEntry,
  subscribeToEntries,
  updateLedgerEntry,
  verifyAdminAccess,
} from './firebase/ledgerService';
import { downloadCsvFile, entriesToCsv, getTodayDateString } from './lib/ledger';
import { EntryFormData, EntryType, MessEntry } from './types/ledger';

function readInitialMode(): AppMode {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  if (hash === '#/admin' || hash === '#admin' || path === '/admin') {
    return 'admin';
  }
  return 'public';
}

function DashboardApp() {
  const [mode, setMode] = useState<AppMode>(readInitialMode);
  const [activeSection, setActiveSection] = useState<string>('summary');

  const [entries, setEntries] = useState<MessEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<MessEntry | null>(null);
  const [defaultFormType, setDefaultFormType] = useState<EntryType>('income');
  const [savingEntry, setSavingEntry] = useState(false);

  const [deletingTarget, setDeletingTarget] = useState<MessEntry | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(
    null,
  );
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Verify Firestore connectivity on startup
  useEffect(() => {
    void testConnection();
  }, []);

  // Track browser hash changes for clean #/ <-> #/admin routing
  useEffect(() => {
    const onHashChange = () => {
      setMode(readInitialMode());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Subscribe to Firebase Auth state and verify admin access
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthError(null);
      if (!currentUser) {
        setIsAdminVerified(false);
        setAuthLoading(false);
        setCheckingRole(false);
        return;
      }

      setCheckingRole(true);
      const allowed = await verifyAdminAccess(currentUser);
      setIsAdminVerified(allowed);
      setCheckingRole(false);
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  // Live bounded subscription to the public read-only Balaji Mess ledger
  useEffect(() => {
    setEntriesLoading(true);
    setLoadError(null);
    const unsubscribe = subscribeToEntries(
      (data) => {
        setEntries(data);
        setEntriesLoading(false);
      },
      (err) => {
        console.error('Failed to subscribe to ledger entries:', err);
        setLoadError('Unable to sync live records right now. Please refresh.');
        setEntriesLoading(false);
      },
    );
    return unsubscribe;
  }, []);

  const navigateMode = useCallback((nextMode: AppMode) => {
    setMode(nextMode);
    if (nextMode === 'admin') {
      window.location.hash = '#/admin';
      setActiveSection('admin-ledger');
    } else {
      window.location.hash = '';
      setActiveSection('summary');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSectionClick = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.includes('popup-closed-by-user')) {
        return;
      }
      setAuthError('Google sign-in could not be completed. Please try again.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      showToast('Signed out');
    } catch {
      showToast('Could not sign out', 'error');
    }
  }, [showToast]);

  const handleOpenAdd = useCallback((type: EntryType = 'income') => {
    setEditingEntry(null);
    setDefaultFormType(type);
    setFormOpen(true);
  }, []);

  const handleOpenEdit = useCallback((entry: MessEntry) => {
    setEditingEntry(entry);
    setDefaultFormType(entry.type);
    setFormOpen(true);
  }, []);

  const handleSubmitForm = useCallback(
    async (form: EntryFormData) => {
      if (!user || !isAdminVerified) {
        throw new Error('Admin sign-in is required to save entries.');
      }
      setSavingEntry(true);
      try {
        if (editingEntry) {
          await updateLedgerEntry(editingEntry.id, form);
          showToast('Entry updated');
        } else {
          await createLedgerEntry(form, user);
          showToast('Entry saved');
        }
        setFormOpen(false);
        setEditingEntry(null);
      } finally {
        setSavingEntry(false);
      }
    },
    [user, isAdminVerified, editingEntry, showToast],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingTarget || !isAdminVerified) return;
    setDeletingBusy(true);
    try {
      await deleteLedgerEntry(deletingTarget.id);
      setDeletingTarget(null);
      showToast('Entry deleted');
    } catch {
      showToast('Could not delete entry', 'error');
    } finally {
      setDeletingBusy(false);
    }
  }, [deletingTarget, isAdminVerified, showToast]);

  const handleExportCsv = useCallback(
    (listToExport?: MessEntry[]) => {
      const target = listToExport ?? entries;
      if (target.length === 0) {
        showToast('No records to export', 'error');
        return;
      }
      const csv = entriesToCsv(target);
      downloadCsvFile(csv, `balaji-mess-ledger-${getTodayDateString()}.csv`);
      showToast(`Exported ${target.length} ${target.length === 1 ? 'record' : 'records'} to CSV`);
    },
    [entries, showToast],
  );

  const handleCopyPublicLink = useCallback(async () => {
    const publicUrl = `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(publicUrl);
      showToast('Public dashboard URL copied');
    } catch {
      showToast('Copy failed — share the main URL without #/admin', 'error');
    }
  }, [showToast]);

  const showAdminDashboard = mode === 'admin' && isAdminVerified && Boolean(user);

  return (
    <div className="min-h-screen bg-[#0B1610] text-[#F4F1E8] flex flex-col">
      <Header
        mode={mode}
        isAdminVerified={isAdminVerified}
        onNavigateMode={navigateMode}
        onOpenAdd={showAdminDashboard ? () => handleOpenAdd('income') : undefined}
        activeSection={activeSection}
        onSectionClick={handleSectionClick}
      />

      <div className="flex-1">
        {mode === 'public' ? (
          <PublicDashboard
            entries={entries}
            loading={entriesLoading}
            loadError={loadError}
          />
        ) : showAdminDashboard ? (
          <AdminDashboard
            entries={entries}
            loading={entriesLoading}
            onAddEntry={handleOpenAdd}
            onEditEntry={handleOpenEdit}
            onDeleteEntry={setDeletingTarget}
            onExportCsv={handleExportCsv}
            onCopyPublicLink={() => void handleCopyPublicLink()}
            onSignOut={handleSignOut}
          />
        ) : (
          <AdminLogin
            user={user}
            authLoading={authLoading}
            checkingRole={checkingRole}
            isUnauthorized={Boolean(user) && !isAdminVerified}
            authError={authError}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onBackToPublic={() => navigateMode('public')}
          />
        )}
      </div>

      <MobileBottomNav
        mode={mode}
        isAdminVerified={isAdminVerified}
        activeSection={activeSection}
        onSectionClick={handleSectionClick}
        onNavigateMode={navigateMode}
        onOpenAdd={() => handleOpenAdd('income')}
        onExportCsv={() => handleExportCsv(entries)}
      />

      {showAdminDashboard && (
        <>
          <EntryFormModal
            open={formOpen}
            editingEntry={editingEntry}
            defaultType={defaultFormType}
            saving={savingEntry}
            onClose={() => {
              if (!savingEntry) {
                setFormOpen(false);
                setEditingEntry(null);
              }
            }}
            onSubmit={handleSubmitForm}
          />
          <ConfirmDeleteModal
            entry={deletingTarget}
            deleting={deletingBusy}
            onCancel={() => {
              if (!deletingBusy) setDeletingTarget(null);
            }}
            onConfirm={handleConfirmDelete}
          />
        </>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium shadow-lg border whitespace-nowrap ${
            toast.tone === 'error'
              ? 'bg-[#3A1E1B] border-[#783932] text-[#F7C2BC]'
              : 'bg-[#152A1E] border-[#E5C158]/50 text-[#F4F1E8]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DashboardApp />
    </ErrorBoundary>
  );
}
