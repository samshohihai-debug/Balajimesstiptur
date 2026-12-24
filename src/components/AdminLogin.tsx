import { ArrowLeft, LogOut, ShieldCheck } from 'lucide-react';
import { User } from 'firebase/auth';

interface AdminLoginProps {
  user: User | null;
  authLoading: boolean;
  checkingRole: boolean;
  isUnauthorized: boolean;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToPublic: () => void;
}

export function AdminLogin({
  user,
  authLoading,
  checkingRole,
  isUnauthorized,
  authError,
  onSignIn,
  onSignOut,
  onBackToPublic,
}: AdminLoginProps) {
  return (
    <main className="max-w-md mx-auto px-4 py-12 md:py-20 pb-28">
      <div className="bg-[#102017] border border-[#243E2F] rounded-3xl p-6 sm:p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#0B1610] border border-[#2B4937] flex items-center justify-center mx-auto mb-5">
          <ShieldCheck className="w-6 h-6 text-[#E5C158]" />
        </div>

        <h1 className="font-display text-2xl sm:text-3xl text-[#F4F1E8] tracking-tight">
          Admin Access
        </h1>

        {authLoading || checkingRole ? (
          <div className="mt-6 space-y-3 animate-pulse">
            <div className="h-4 bg-[#1A3024] rounded w-3/4 mx-auto" />
            <div className="h-12 bg-[#1A3024] rounded-xl w-full" />
          </div>
        ) : isUnauthorized && user ? (
          <div className="mt-4">
            <p className="text-sm text-[#F28E82] font-medium mb-2">
              Access not authorized
            </p>
            <p className="text-sm text-[#A3B3A8] leading-relaxed mb-6">
              The signed-in Google account does not have permission to edit the Balaji Mess ledger. Switch to the authorized admin account or return to the public dashboard.
            </p>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-[#E5C158] text-[#0B1610] font-semibold text-sm hover:bg-[#EFD37D] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out &amp; Switch Account
              </button>
              <button
                type="button"
                onClick={onBackToPublic}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl border border-[#2A4736] bg-[#0B1610] text-[#F4F1E8] text-sm font-medium hover:bg-[#15291E] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Public Dashboard
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-sm text-[#A3B3A8] leading-relaxed mb-6">
              Sign in with the authorized Google account to add, edit, delete, or export Balaji Mess records.
            </p>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-[#3A1E1B]/60 border border-[#6E3630] text-xs text-[#F5ACA3] text-left">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={() => void onSignIn()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 rounded-xl bg-[#E5C158] text-[#0B1610] font-semibold text-sm hover:bg-[#EFD37D] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EFD37D]"
            >
              Sign in with Google
            </button>

            <button
              type="button"
              onClick={onBackToPublic}
              className="mt-4 w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl text-xs font-medium text-[#A3B3A8] hover:text-[#F4F1E8] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Public View
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
