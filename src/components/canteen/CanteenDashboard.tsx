import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  Check,
  ChefHat,
  ClipboardList,
  Edit3,
  Layers,
  List,
  LogOut,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MENU_CATEGORIES } from '../../data/seedData';
import {
  CanteenSchedule,
  MealPeriodId,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
} from '../../types';
import {
  formatCurrency,
  formatTime12h,
  generatePickupSlots,
  getAvailableDates,
} from '../../utils/scheduling';
import { ClockBar } from '../common/ClockBar';
import { InstallPwaButton } from '../common/InstallPwaButton';
import { StatusBadge } from '../common/StatusBadge';

type AdminTab = 'overview' | 'orders' | 'menu' | 'schedule';

const EMPTY_MENU_FORM: Omit<MenuItem, 'id'> = {
  name: '',
  description: '',
  category: 'Snacks',
  price: 40,
  image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
  isVeg: true,
  isPopular: false,
  available: true,
  stock: 20,
  prepTimeMinutes: 5,
  availablePeriods: ['morning_snacks', 'evening_snacks'],
};

export const CanteenDashboard: React.FC = () => {
  const {
    currentUser,
    menu,
    orders,
    schedule,
    simulatedTime,
    currentDate,
    logout,
    updateOrderStatus,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleMenuAvailability,
    adjustMenuStock,
    updateSchedule,
    toggleBlockSlot,
    resetDemoData,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Orders state
  const [orderView, setOrderView] = useState<'grouped' | 'list'>('grouped');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');

  // Menu state
  const [menuSearch, setMenuSearch] = useState('');
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [menuForm, setMenuForm] = useState<Omit<MenuItem, 'id'>>(EMPTY_MENU_FORM);

  // Schedule state
  const [scheduleDraft, setScheduleDraft] = useState<CanteenSchedule>(schedule);
  const availableDates = useMemo(() => getAvailableDates(), []);
  const [slotAdminDate, setSlotAdminDate] = useState<string>(availableDates[0].value);

  // Sync draft when schedule changes externally
  React.useEffect(() => {
    setScheduleDraft(schedule);
  }, [schedule]);

  // Metrics
  const stats = useMemo(() => {
    const validSalesOrders = orders.filter(
      (o) => o.status !== 'Cancelled' && o.status !== 'Rejected'
    );
    const revenue = validSalesOrders.reduce((s, o) => s + o.totalAmount, 0);
    return {
      revenue,
      total: orders.length,
      pending: orders.filter((o) => o.status === 'Pending').length,
      accepted: orders.filter((o) => o.status === 'Accepted').length,
      preparing: orders.filter((o) => o.status === 'Preparing').length,
      ready: orders.filter((o) => o.status === 'Ready for Pickup').length,
      completed: orders.filter((o) => o.status === 'Completed').length,
      cancelled: orders.filter((o) => o.status === 'Cancelled' || o.status === 'Rejected').length,
    };
  }, [orders]);

  // Category revenue analytics
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const o of orders) {
      if (o.status === 'Cancelled' || o.status === 'Rejected') continue;
      for (const oi of o.items) {
        const m = menu.find((x) => x.id === oi.menuItemId);
        const cat = m?.category || 'Other';
        map[cat] = (map[cat] || 0) + oi.price * oi.quantity;
      }
    }
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    const maxVal = Math.max(1, ...entries.map((e) => e[1]));
    return entries.map(([category, amount]) => ({
      category,
      amount,
      pct: Math.round((amount / maxVal) * 100),
    }));
  }, [orders, menu]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => (statusFilter === 'All' ? true : o.status === statusFilter));
  }, [orders, statusFilter]);

  // Grouped orders by pickup slot
  const groupedOrders = useMemo(() => {
    const groups: Record<string, { key: string; date: string; slot: string; label: string; items: Order[] }> = {};
    for (const o of filteredOrders) {
      const key = `${o.pickupDate}_${o.pickupSlot}`;
      if (!groups[key]) {
        groups[key] = {
          key,
          date: o.pickupDate,
          slot: o.pickupSlot,
          label: `${o.pickupDate === currentDate ? 'Today' : o.pickupDate} · ${o.pickupLabel}`,
          items: [],
        };
      }
      groups[key].items.push(o);
    }
    return Object.values(groups).sort((a, b) => a.key.localeCompare(b.key));
  }, [filteredOrders, currentDate]);

  // Filtered menu
  const filteredMenu = useMemo(() => {
    if (!menuSearch.trim()) return menu;
    const q = menuSearch.toLowerCase();
    return menu.filter(
      (m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
    );
  }, [menu, menuSearch]);

  // Admin slots preview for blocking/unblocking
  const adminSlots = useMemo(() => {
    return generatePickupSlots(slotAdminDate, currentDate, simulatedTime, schedule, orders, []);
  }, [slotAdminDate, currentDate, simulatedTime, schedule, orders]);

  const openAddMenuModal = () => {
    setEditingItem(null);
    setMenuForm(EMPTY_MENU_FORM);
    setMenuModalOpen(true);
  };

  const openEditMenuModal = (item: MenuItem) => {
    setEditingItem(item);
    const { id: _id, ...rest } = item;
    setMenuForm(rest);
    setMenuModalOpen(true);
  };

  const handleSaveMenuForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuForm.name.trim() || menuForm.price <= 0) return;
    if (menuForm.availablePeriods.length === 0) return;

    if (editingItem) {
      updateMenuItem({ ...menuForm, id: editingItem.id });
    } else {
      addMenuItem(menuForm);
    }
    setMenuModalOpen(false);
  };

  const toggleFormPeriod = (pid: MealPeriodId) => {
    setMenuForm((prev) => {
      const exists = prev.availablePeriods.includes(pid);
      const next = exists
        ? prev.availablePeriods.filter((p) => p !== pid)
        : [...prev.availablePeriods, pid];
      return { ...prev, availablePeriods: next };
    });
  };

  const renderOrderActions = (order: Order) => {
    switch (order.status) {
      case 'Pending':
        return (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'Accepted')}
              className="px-2.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'Rejected', 'Item unavailable for this slot')}
              className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
            >
              Reject
            </button>
          </div>
        );
      case 'Accepted':
        return (
          <button
            type="button"
            onClick={() => updateOrderStatus(order.id, 'Preparing')}
            className="px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold"
          >
            Start Preparing
          </button>
        );
      case 'Preparing':
        return (
          <button
            type="button"
            onClick={() => updateOrderStatus(order.id, 'Ready for Pickup')}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            Mark Ready
          </button>
        );
      case 'Ready for Pickup':
        return (
          <button
            type="button"
            onClick={() => updateOrderStatus(order.id, 'Completed')}
            className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold"
          >
            Mark Collected
          </button>
        );
      default:
        return <span className="text-xs text-stone-400">Closed</span>;
    }
  };

  const navItems: { id: AdminTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'orders', label: 'Order Queue', icon: ClipboardList, badge: stats.pending + stats.preparing },
    { id: 'menu', label: 'Menu & Stock', icon: Utensils },
    { id: 'schedule', label: 'Schedule & Slots', icon: CalendarClock },
  ];

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <ClockBar />

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-stone-200 shrink-0">
          <div className="h-16 px-5 border-b border-stone-200 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-stone-900 text-white flex items-center justify-center">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-stone-900 block leading-none">CampusBite</span>
              <span className="text-[11px] text-stone-500">Canteen Admin</span>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? 'bg-orange-50 text-brand-700'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-brand-600 text-white text-[11px] font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-stone-200 space-y-3">
            <InstallPwaButton />
            <div className="text-xs">
              <p className="font-semibold text-stone-900">{currentUser?.name}</p>
              <p className="text-stone-500">{currentUser?.designation}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetDemoData}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 text-xs font-medium"
                title="Reset demo data"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile/Tablet Top Bar */}
        <header className="lg:hidden bg-white border-b border-stone-200 sticky top-0 z-30">
          <div className="px-4 h-14 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-stone-900 text-white flex items-center justify-center">
                <ChefHat className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-stone-900">Canteen Operations</span>
            </div>
            <div className="flex items-center gap-2">
              <InstallPwaButton compact />
              <button
                type="button"
                onClick={logout}
                className="p-2 rounded-lg border border-stone-200 text-stone-600"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  activeTab === item.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                {item.label}
                {item.badge ? ` (${item.badge})` : ''}
              </button>
            ))}
          </div>
        </header>

        {/* Main Panel */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-stone-900">Operations Overview</h1>
                  <p className="text-sm text-stone-500">
                    Live demo telemetry for Central College Canteen.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                >
                  Manage Incoming Orders ({stats.pending} Pending)
                </button>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <p className="text-xs text-stone-500 font-medium">Today&apos;s Sales</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {formatCurrency(stats.revenue)}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-1">{stats.total} total orders</p>
                </div>
                <div className="bg-white border border-amber-200 rounded-2xl p-4">
                  <p className="text-xs text-amber-800 font-medium">Pending Approval</p>
                  <p className="text-2xl font-bold text-amber-900 mt-1">{stats.pending}</p>
                  <p className="text-[11px] text-amber-700/80 mt-1">Awaiting staff action</p>
                </div>
                <div className="bg-white border border-orange-200 rounded-2xl p-4">
                  <p className="text-xs text-brand-700 font-medium">In Kitchen / Ready</p>
                  <p className="text-2xl font-bold text-brand-900 mt-1">
                    {stats.preparing + stats.accepted} / {stats.ready}
                  </p>
                  <p className="text-[11px] text-stone-500 mt-1">Preparing / Ready</p>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <p className="text-xs text-stone-500 font-medium">Completed / Cancelled</p>
                  <p className="text-2xl font-bold text-stone-900 mt-1">
                    {stats.completed} / {stats.cancelled}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-1">Fulfilled today</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Category Revenue Breakdown */}
                <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-5">
                  <h2 className="text-sm font-semibold text-stone-900 mb-4">
                    Sales by Category
                  </h2>
                  {categoryBreakdown.length === 0 ? (
                    <p className="text-xs text-stone-500">No sales recorded yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {categoryBreakdown.map((row) => (
                        <div key={row.category} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-stone-700">{row.category}</span>
                            <span className="font-semibold text-stone-900">
                              {formatCurrency(row.amount)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-brand-600"
                              style={{ width: `${row.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Active Orders */}
                <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-semibold text-stone-900">Latest Orders</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                    >
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-stone-900">
                              {o.id}
                            </span>
                            <StatusBadge status={o.status} />
                          </div>
                          <p className="text-xs text-stone-600 truncate mt-0.5">
                            {o.studentName} · {o.pickupLabel}
                          </p>
                        </div>
                        <div className="shrink-0">{renderOrderActions(o)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-stone-900">Order Management</h1>
                  <p className="text-sm text-stone-500">
                    Process incoming student orders grouped by scheduled pickup slots.
                  </p>
                </div>

                <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setOrderView('grouped')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      orderView === 'grouped'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>By Pickup Slot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderView('list')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      orderView === 'list'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>All Orders</span>
                  </button>
                </div>
              </div>

              {/* Status Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {(
                  [
                    'All',
                    'Pending',
                    'Accepted',
                    'Preparing',
                    'Ready for Pickup',
                    'Completed',
                    'Cancelled',
                    'Rejected',
                  ] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap ${
                      statusFilter === st
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
                  <p className="text-sm font-semibold text-stone-900">No orders in this status</p>
                </div>
              ) : orderView === 'grouped' ? (
                <div className="space-y-4">
                  {groupedOrders.map((group) => (
                    <div
                      key={group.key}
                      className="bg-white border border-stone-200 rounded-2xl overflow-hidden"
                    >
                      <div className="px-5 py-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CalendarClock className="w-4 h-4 text-brand-600" />
                          <span className="text-sm font-bold text-stone-900">{group.label}</span>
                        </div>
                        <span className="text-xs font-semibold text-stone-600">
                          {group.items.length} order(s)
                        </span>
                      </div>
                      <div className="divide-y divide-stone-100">
                        {group.items.map((o) => (
                          <div
                            key={o.id}
                            className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-sm text-stone-900">
                                  {o.id}
                                </span>
                                <StatusBadge status={o.status} />
                                <span className="text-xs text-stone-500">
                                  {o.studentName} ({o.studentRollNo})
                                </span>
                              </div>
                              <p className="text-xs text-stone-700">
                                {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                              </p>
                              {o.notes && (
                                <p className="text-[11px] text-amber-800 bg-amber-50 inline-block px-2 py-0.5 rounded">
                                  Note: {o.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-4">
                              <span className="text-sm font-bold text-stone-900">
                                {formatCurrency(o.totalAmount)}
                              </span>
                              {renderOrderActions(o)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-stone-200 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead>
                      <tr className="border-b border-stone-200 bg-stone-50 text-[11px] uppercase tracking-wider text-stone-500">
                        <th className="py-3 px-4">Order</th>
                        <th className="py-3 px-4">Student</th>
                        <th className="py-3 px-4">Items</th>
                        <th className="py-3 px-4">Pickup Slot</th>
                        <th className="py-3 px-4">Total</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-xs">
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-stone-50/70">
                          <td className="py-3.5 px-4 font-mono font-bold text-stone-900">{o.id}</td>
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-stone-900">{o.studentName}</p>
                            <p className="text-stone-500">{o.studentRollNo}</p>
                          </td>
                          <td className="py-3.5 px-4 text-stone-700 max-w-xs">
                            {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-stone-800 whitespace-nowrap">
                            {o.pickupLabel}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-stone-900">
                            {formatCurrency(o.totalAmount)}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={o.status} />
                          </td>
                          <td className="py-3.5 px-4 text-right">{renderOrderActions(o)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* MENU & STOCK TAB */}
          {activeTab === 'menu' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-stone-900">Menu &amp; Inventory</h1>
                  <p className="text-sm text-stone-500">
                    Updates immediately reflect on the Student ordering portal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddMenuModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Menu Item</span>
                </button>
              </div>

              <div className="relative max-w-sm">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Filter menu items..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[720px]">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-[11px] uppercase tracking-wider text-stone-500">
                      <th className="py-3 px-4">Item</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Price</th>
                      <th className="py-3 px-4">Stock</th>
                      <th className="py-3 px-4">Availability</th>
                      <th className="py-3 px-4 text-right">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-xs">
                    {filteredMenu.map((item) => (
                      <tr key={item.id} className="hover:bg-stone-50/70">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-10 h-10 rounded-lg object-cover bg-stone-100 shrink-0"
                            />
                            <div>
                              <p className="font-semibold text-stone-900">{item.name}</p>
                              <p className="text-[11px] text-stone-500">
                                {item.isVeg ? 'Veg' : 'Non-Veg'} · {item.prepTimeMinutes}m prep
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-stone-600">{item.category}</td>
                        <td className="py-3 px-4 font-bold text-stone-900">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="inline-flex items-center rounded-lg border border-stone-200 bg-white">
                            <button
                              type="button"
                              onClick={() => adjustMenuStock(item.id, -5)}
                              className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-l-lg"
                              title="Decrease stock by 5"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 font-bold text-stone-900">{item.stock}</span>
                            <button
                              type="button"
                              onClick={() => adjustMenuStock(item.id, 5)}
                              className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-r-lg"
                              title="Increase stock by 5"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => toggleMenuAvailability(item.id)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                              item.available && item.stock > 0
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-stone-100 text-stone-500 border-stone-200'
                            }`}
                          >
                            {item.available && item.stock > 0 ? 'Available' : 'Paused / Out'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditMenuModal(item)}
                              className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                              title="Edit item"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMenuItem(item.id)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Delete item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SCHEDULE & SLOTS TAB */}
          {activeTab === 'schedule' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-stone-900">Operating Hours &amp; Pickup Slots</h1>
                <p className="text-sm text-stone-500">
                  Configure canteen hours, meal windows, slot capacities, and manual slot blocks.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Configuration Form */}
                <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5 space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-stone-100">
                    <div>
                      <p className="text-sm font-semibold text-stone-900">Accepting Online Orders</p>
                      <p className="text-xs text-stone-500">
                        Pause immediately during campus emergencies or maintenance.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setScheduleDraft((s) => ({ ...s, isOpenOverride: !s.isOpenOverride }))
                      }
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                        scheduleDraft.isOpenOverride
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      {scheduleDraft.isOpenOverride ? 'Active' : 'Paused'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">
                        Opening Time
                      </label>
                      <input
                        type="time"
                        value={scheduleDraft.openingTime}
                        onChange={(e) =>
                          setScheduleDraft((s) => ({ ...s, openingTime: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">
                        Closing Time
                      </label>
                      <input
                        type="time"
                        value={scheduleDraft.closingTime}
                        onChange={(e) =>
                          setScheduleDraft((s) => ({ ...s, closingTime: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">
                        Slot Interval (min)
                      </label>
                      <select
                        value={scheduleDraft.slotDurationMinutes}
                        onChange={(e) =>
                          setScheduleDraft((s) => ({
                            ...s,
                            slotDurationMinutes: Number(e.target.value),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                      >
                        <option value={15}>15 mins</option>
                        <option value={20}>20 mins</option>
                        <option value={30}>30 mins</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">
                        Max Orders / Slot
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={scheduleDraft.maxOrdersPerSlot}
                        onChange={(e) =>
                          setScheduleDraft((s) => ({
                            ...s,
                            maxOrdersPerSlot: Math.max(1, Number(e.target.value)),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">
                        Prep Buffer (min)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={scheduleDraft.prepBufferMinutes}
                        onChange={(e) =>
                          setScheduleDraft((s) => ({
                            ...s,
                            prepBufferMinutes: Math.max(0, Number(e.target.value)),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                      />
                    </div>
                  </div>

                  {/* Meal Windows */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Meal Service Windows
                    </h3>
                    {scheduleDraft.periods.map((period, idx) => (
                      <div
                        key={period.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200"
                      >
                        <label className="flex items-center gap-2 text-xs font-semibold text-stone-900">
                          <input
                            type="checkbox"
                            checked={period.enabled}
                            onChange={(e) => {
                              const next = [...scheduleDraft.periods];
                              next[idx] = { ...period, enabled: e.target.checked };
                              setScheduleDraft((s) => ({ ...s, periods: next }));
                            }}
                            className="rounded text-brand-600"
                          />
                          <span>{period.label}</span>
                        </label>
                        <div className="flex items-center gap-2 text-xs">
                          <input
                            type="time"
                            value={period.startTime}
                            onChange={(e) => {
                              const next = [...scheduleDraft.periods];
                              next[idx] = { ...period, startTime: e.target.value };
                              setScheduleDraft((s) => ({ ...s, periods: next }));
                            }}
                            className="px-2 py-1 rounded border border-stone-300 bg-white"
                          />
                          <span className="text-stone-400">to</span>
                          <input
                            type="time"
                            value={period.endTime}
                            onChange={(e) => {
                              const next = [...scheduleDraft.periods];
                              next[idx] = { ...period, endTime: e.target.value };
                              setScheduleDraft((s) => ({ ...s, periods: next }));
                            }}
                            className="px-2 py-1 rounded border border-stone-300 bg-white"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => updateSchedule(scheduleDraft)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                    >
                      <Check className="w-4 h-4" />
                      <span>Save Schedule Changes</span>
                    </button>
                  </div>
                </div>

                {/* Live Slot Blocker */}
                <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">Pickup Slot Control</h2>
                      <p className="text-xs text-stone-500">Click any slot to close or reopen it.</p>
                    </div>
                    <select
                      value={slotAdminDate}
                      onChange={(e) => setSlotAdminDate(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs bg-white font-medium"
                    >
                      {availableDates.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label} ({d.sublabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2 max-h-[420px] overflow-y-auto pr-1">
                    {adminSlots.map((slot) => {
                      const manuallyBlocked = (schedule.blockedSlots[slotAdminDate] || []).includes(
                        slot.time
                      );
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          onClick={() => toggleBlockSlot(slotAdminDate, slot.time)}
                          className={`p-2.5 rounded-xl border text-left transition ${
                            manuallyBlocked
                              ? 'bg-rose-50 border-rose-200 text-rose-900'
                              : 'bg-stone-50 border-stone-200 hover:border-stone-300 text-stone-900'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">{formatTime12h(slot.time)}</span>
                            <span className="text-[10px] font-semibold">
                              {slot.bookedCount}/{slot.capacity}
                            </span>
                          </div>
                          <p className="text-[10px] mt-0.5 text-stone-500">
                            {manuallyBlocked ? 'Blocked by staff' : slot.periodLabel}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add/Edit Menu Item Modal */}
      {menuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="px-5 h-14 border-b border-stone-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-stone-900">
                {editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}
              </h2>
              <button
                type="button"
                onClick={() => setMenuModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMenuForm} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block font-medium text-stone-700 mb-1">Item Name</label>
                  <input
                    required
                    type="text"
                    value={menuForm.name}
                    onChange={(e) => setMenuForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-medium text-stone-700 mb-1">Description</label>
                  <textarea
                    required
                    rows={2}
                    value={menuForm.description}
                    onChange={(e) => setMenuForm((f) => ({ ...f, description: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Category</label>
                  <select
                    value={menuForm.category}
                    onChange={(e) =>
                      setMenuForm((f) => ({ ...f, category: e.target.value as MenuCategory }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Price (₹)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={menuForm.price}
                    onChange={(e) => setMenuForm((f) => ({ ...f, price: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Stock Quantity</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={menuForm.stock}
                    onChange={(e) => setMenuForm((f) => ({ ...f, stock: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Prep Time (min)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={menuForm.prepTimeMinutes}
                    onChange={(e) =>
                      setMenuForm((f) => ({ ...f, prepTimeMinutes: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-medium text-stone-700 mb-1">Image URL</label>
                  <input
                    type="url"
                    value={menuForm.image}
                    onChange={(e) => setMenuForm((f) => ({ ...f, image: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <p className="font-medium text-stone-700 mb-2">Available Meal Windows</p>
                <div className="flex flex-wrap gap-2">
                  {schedule.periods.map((p) => {
                    const checked = menuForm.availablePeriods.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleFormPeriod(p.id)}
                        className={`px-3 py-1.5 rounded-lg border font-semibold ${
                          checked
                            ? 'bg-orange-50 border-brand-600 text-brand-700'
                            : 'bg-white border-stone-200 text-stone-600'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-5 pt-1">
                <label className="flex items-center gap-2 font-medium text-stone-700">
                  <input
                    type="checkbox"
                    checked={menuForm.isVeg}
                    onChange={(e) => setMenuForm((f) => ({ ...f, isVeg: e.target.checked }))}
                  />
                  <span>Vegetarian</span>
                </label>
                <label className="flex items-center gap-2 font-medium text-stone-700">
                  <input
                    type="checkbox"
                    checked={menuForm.isPopular}
                    onChange={(e) => setMenuForm((f) => ({ ...f, isPopular: e.target.checked }))}
                  />
                  <span>Mark as Popular</span>
                </label>
                <label className="flex items-center gap-2 font-medium text-stone-700">
                  <input
                    type="checkbox"
                    checked={menuForm.available}
                    onChange={(e) => setMenuForm((f) => ({ ...f, available: e.target.checked }))}
                  />
                  <span>Available Now</span>
                </label>
              </div>

              <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMenuModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-stone-200 text-stone-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold"
                >
                  {editingItem ? 'Save Changes' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
