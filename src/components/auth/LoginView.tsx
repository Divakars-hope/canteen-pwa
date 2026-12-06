import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChefHat,
  GraduationCap,
  ShieldAlert,
  UtensilsCrossed,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DEMO_ACCOUNTS } from '../../data/seedData';
import { UserRole } from '../../types';
import { InstallPwaButton } from '../common/InstallPwaButton';

export const LoginView: React.FC = () => {
  const { login } = useApp();
  const [role, setRole] = useState<UserRole>('student');
  const [identifier, setIdentifier] = useState('student@campus.edu');
  const [password, setPassword] = useState('student123');
  const [error, setError] = useState<string | null>(null);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setError(null);
    const sample = DEMO_ACCOUNTS.find((a) => a.role === nextRole);
    if (sample) {
      setIdentifier(sample.email);
      setPassword(sample.password);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password.trim()) {
      setError('Please enter both your email/ID and password.');
      return;
    }
    const res = login(role, identifier, password);
    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
    }
  };

  const roleAccounts = DEMO_ACCOUNTS.filter((a) => a.role === role);

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-stone-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-600 text-white flex items-center justify-center">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-stone-900 tracking-tight block leading-none">
                CampusBite
              </span>
              <span className="text-[11px] text-stone-500">Central College Canteen</span>
            </div>
          </div>
          <InstallPwaButton />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Editorial Left Column */}
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-brand-700 border border-orange-200">
              Campus Food Service · PWA Prototype
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight leading-tight">
              Skip the recess rush. Pre-order for your exact break slot.
            </h1>
            <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
              CampusBite connects students directly with the central college kitchen. Browse live
              meal-window menus, reserve capacity-managed pickup slots, and track preparation from
              order confirmation to counter collection.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-white border border-stone-200 rounded-xl p-4">
                <p className="text-xs font-medium text-stone-500">Operating Hours</p>
                <p className="text-sm font-semibold text-stone-900 mt-1">08:00 AM – 05:00 PM</p>
                <p className="text-xs text-stone-500 mt-0.5">4 structured meal windows</p>
              </div>
              <div className="bg-white border border-stone-200 rounded-xl p-4">
                <p className="text-xs font-medium text-stone-500">Pickup Scheduling</p>
                <p className="text-sm font-semibold text-stone-900 mt-1">15-Min Slot Windows</p>
                <p className="text-xs text-stone-500 mt-0.5">Live slot capacity limits</p>
              </div>
            </div>
          </div>

          {/* Login Card */}
          <div className="lg:col-span-6">
            <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 sm:p-8">
              {/* Role Selector */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl mb-6">
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('student')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition ${
                    role === 'student'
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Student Portal</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('canteen')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition ${
                    role === 'canteen'
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <ChefHat className="w-4 h-4" />
                  <span>Canteen Admin</span>
                </button>
              </div>

              <div className="mb-5">
                <h2 className="text-lg font-semibold text-stone-900">
                  {role === 'student' ? 'Sign in to Student Portal' : 'Canteen Staff & Admin Login'}
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  {role === 'student'
                    ? 'Order meals, pick your collection slot, and track live status.'
                    : 'Manage incoming orders, menu stock, and operating schedules.'}
                </p>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-id"
                    className="block text-xs font-medium text-stone-700 mb-1.5"
                  >
                    {role === 'student' ? 'College Email or Roll Number' : 'Staff Email or Staff ID'}
                  </label>
                  <input
                    id="login-id"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={role === 'student' ? 'student@campus.edu' : 'canteen@campus.edu'}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-stone-700 mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
                >
                  <span>
                    {role === 'student' ? 'Enter Student Dashboard' : 'Open Canteen Operations'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Demo Credentials Box */}
              <div className="mt-6 pt-5 border-t border-stone-200">
                <p className="text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2.5">
                  Demo Credentials (Click to fill)
                </p>
                <div className="space-y-2">
                  {roleAccounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        setIdentifier(acc.email);
                        setPassword(acc.password);
                        setError(null);
                      }}
                      className="w-full text-left p-3 rounded-lg border border-stone-200 bg-stone-50 hover:bg-orange-50/60 hover:border-orange-200 transition flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs font-semibold text-stone-900">
                          {acc.name}{' '}
                          <span className="font-normal text-stone-500">({acc.identifier})</span>
                        </p>
                        <p className="text-[11px] text-stone-600 mt-0.5 font-mono">
                          {acc.email} / {acc.password}
                        </p>
                      </div>
                      <span className="text-[11px] font-medium text-brand-600 shrink-0">
                        Use account
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex items-start gap-2 text-[11px] text-stone-500 bg-stone-50 rounded-lg p-2.5 border border-stone-200">
                  <ShieldAlert className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                  <span>
                    Frontend-only demo authentication stored in browser localStorage. Not intended
                    for production security or real payment processing.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
