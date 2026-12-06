import React from 'react';
import { X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginView } from './components/auth/LoginView';
import { StudentPortal } from './components/student/StudentPortal';
import { CanteenDashboard } from './components/canteen/CanteenDashboard';

const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg border text-xs font-medium ${
            t.type === 'success'
              ? 'bg-stone-900 text-white border-stone-800'
              : t.type === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : 'bg-white text-stone-900 border-stone-200'
          }`}
        >
          <span>{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="opacity-70 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

const AppShell: React.FC = () => {
  const { currentUser } = useApp();

  return (
    <>
      {!currentUser ? (
        <LoginView />
      ) : currentUser.role === 'student' ? (
        <StudentPortal />
      ) : (
        <CanteenDashboard />
      )}
      <ToastContainer />
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
