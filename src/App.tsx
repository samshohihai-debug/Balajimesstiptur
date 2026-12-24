import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { EntryFormModal } from './components/EntryFormModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppMode, Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PublicDashboard } from './components/PublicDashboard';
import { testConnection } from './firebase/config';
import {
  createLedgerEntry,
  deleteLedgerEntry,
  subscribeToEntries,
  updateLedgerEntry,
} from './firebase/ledgerService';
import { downloadCsvFile, entriesToCsv, getTodayDateString } from './lib/ledger';
import { EntryFormData, EntryType, MessEntry } from './types/ledger';

function readInitialMode(): AppMode {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  if (
    hash === '#/admin' ||
    hash === '#admin' ||
    path === '/admin' ||
    path.endsWith('/admin')
  ) {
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

  // Track browser history (/admin <-> /) and hash changes (#/admin)
  useEffect(() => {
    const syncRoute = () => {
      setMode(readInitialMode());
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Live bounded subscription to the Balaji Mess ledger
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
    const normalizedPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    if (nextMode === 'admin') {
      if (normalizedPath !== '/admin') {
        window.history.pushState(null, '', '/admin');
      }
      setActiveSection('admin-ledger');
    } else {
      if (normalizedPath !== '' || window.location.hash) {
        window.history.pushState(null, '', '/');
      }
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
      setSavingEntry(true);
      try {
        if (editingEntry) {
          await updateLedgerEntry(editingEntry.id, form);
          showToast('Entry updated');
        } else {
          await createLedgerEntry(form);
          showToast('Entry saved');
        }
        setFormOpen(false);
        setEditingEntry(null);
      } finally {
        setSavingEntry(false);
      }
    },
    [editingEntry, showToast],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingTarget) return;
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
  }, [deletingTarget, showToast]);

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
    const cleanPath = window.location.pathname.replace(/\/admin\/?$/i, '/') || '/';
    const publicUrl = `${window.location.origin}${cleanPath}`;
    try {
      await navigator.clipboard.writeText(publicUrl);
      showToast('Public dashboard URL copied');
    } catch {
      showToast('Copy failed — share the main URL without /admin', 'error');
    }
  }, [showToast]);

  const isAdminMode = mode === 'admin';

  return (
    <div className="min-h-screen bg-[#0B1610] text-[#F4F1E8] flex flex-col">
      <Header
        mode={mode}
        onNavigateMode={navigateMode}
        onOpenAdd={isAdminMode ? () => handleOpenAdd('income') : undefined}
        activeSection={activeSection}
        onSectionClick={handleSectionClick}
      />

      <div className="flex-1">
        {isAdminMode ? (
          <AdminDashboard
            entries={entries}
            loading={entriesLoading}
            onAddEntry={handleOpenAdd}
            onEditEntry={handleOpenEdit}
            onDeleteEntry={setDeletingTarget}
            onExportCsv={handleExportCsv}
            onCopyPublicLink={() => void handleCopyPublicLink()}
          />
        ) : (
          <PublicDashboard
            entries={entries}
            loading={entriesLoading}
            loadError={loadError}
          />
        )}
      </div>

      <MobileBottomNav
        mode={mode}
        activeSection={activeSection}
        onSectionClick={handleSectionClick}
        onNavigateMode={navigateMode}
        onOpenAdd={() => handleOpenAdd('income')}
        onExportCsv={() => handleExportCsv(entries)}
      />

      {isAdminMode && (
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
