import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  History,
  LogOut,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MENU_CATEGORIES } from '../../data/seedData';
import { MenuCategory, MenuItem, Order } from '../../types';
import {
  formatCurrency,
  formatTime12h,
  generatePickupSlots,
  getAvailableDates,
  isCanteenCurrentlyOpen,
} from '../../utils/scheduling';
import { ClockBar } from '../common/ClockBar';
import { InstallPwaButton } from '../common/InstallPwaButton';
import { StatusBadge } from '../common/StatusBadge';

type StudentTab = 'menu' | 'tracking' | 'history' | 'profile';

const TRACKING_STEPS = ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup'] as const;

export const StudentPortal: React.FC = () => {
  const {
    currentUser,
    menu,
    orders,
    schedule,
    cart,
    simulatedTime,
    currentDate,
    logout,
    addToCart,
    updateCartQty,
    removeFromCart,
    placeOrder,
    cancelStudentOrder,
    reorderFromOrder,
  } = useApp();

  const [activeTab, setActiveTab] = useState<StudentTab>('menu');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);

  // Cart & Checkout state
  const [cartOpen, setCartOpen] = useState(false);
  const availableDates = useMemo(() => getAvailableDates(), []);
  const [pickupDate, setPickupDate] = useState<string>(availableDates[0].value);
  const [pickupSlot, setPickupSlot] = useState<string>('');
  const [orderNotes, setOrderNotes] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const canteenStatus = isCanteenCurrentlyOpen(simulatedTime, schedule);

  // Resolve cart items with live menu data
  const resolvedCart = useMemo(() => {
    return cart
      .map((c) => {
        const item = menu.find((m) => m.id === c.menuItemId);
        return item ? { ...c, item } : null;
      })
      .filter((x): x is { menuItemId: string; quantity: number; item: MenuItem } => x !== null);
  }, [cart, menu]);

  const cartItemCount = resolvedCart.reduce((sum, c) => sum + c.quantity, 0);
  const cartSubtotal = resolvedCart.reduce((sum, c) => sum + c.item.price * c.quantity, 0);

  // Compute valid pickup slots for current cart
  const pickupSlots = useMemo(() => {
    return generatePickupSlots(
      pickupDate,
      currentDate,
      simulatedTime,
      schedule,
      orders,
      resolvedCart.map((c) => c.item)
    );
  }, [pickupDate, currentDate, simulatedTime, schedule, orders, resolvedCart]);

  // Filter menu items
  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.isVeg) return false;
      if (availableOnly && (!item.available || item.stock <= 0)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menu, selectedCategory, vegOnly, availableOnly, search]);

  const popularItems = useMemo(
    () => menu.filter((m) => m.isPopular && m.available && m.stock > 0).slice(0, 5),
    [menu]
  );

  // Student orders
  const myOrders = useMemo(
    () => orders.filter((o) => o.studentId === currentUser?.id),
    [orders, currentUser]
  );

  const activeOrders = useMemo(
    () =>
      myOrders.filter(
        (o) =>
          o.status === 'Pending' ||
          o.status === 'Accepted' ||
          o.status === 'Preparing' ||
          o.status === 'Ready for Pickup'
      ),
    [myOrders]
  );

  const pastOrders = useMemo(
    () =>
      myOrders.filter(
        (o) =>
          o.status === 'Completed' || o.status === 'Cancelled' || o.status === 'Rejected'
      ),
    [myOrders]
  );

  const getCartQty = (id: string) => cart.find((c) => c.menuItemId === id)?.quantity || 0;

  const getPeriodLabels = (item: MenuItem) => {
    return item.availablePeriods
      .map((pid) => schedule.periods.find((p) => p.id === pid)?.label)
      .filter(Boolean)
      .join(' · ');
  };

  const handlePlaceOrder = () => {
    setCheckoutError(null);
    if (!pickupSlot) {
      setCheckoutError('Please select an available pickup time slot before confirming.');
      return;
    }
    const result = placeOrder(pickupDate, pickupSlot, orderNotes);
    if (!result.ok) {
      setCheckoutError(result.error || 'Could not place order.');
      return;
    }
    setConfirmedOrder(result.order || null);
    setPickupSlot('');
    setOrderNotes('');
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col pb-20 md:pb-8">
      <ClockBar />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-9 h-9 rounded-lg bg-brand-600 text-white flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-stone-900 tracking-tight block leading-none">
                  CampusBite
                </span>
                <span className="text-[11px] text-stone-500">Student Portal</span>
              </div>
            </button>

            <nav className="hidden md:flex items-center gap-1" aria-label="Student navigation">
              {(
                [
                  { id: 'menu', label: 'Menu' },
                  { id: 'tracking', label: 'Active Orders', badge: activeOrders.length },
                  { id: 'history', label: 'Order History' },
                  { id: 'profile', label: 'Profile' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                    activeTab === tab.id
                      ? 'bg-orange-50 text-brand-700'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  {'badge' in tab && tab.badge > 0 && (
                    <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-brand-600 text-white leading-none">
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <InstallPwaButton compact />
            </div>

            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                setCheckoutError(null);
                setCartOpen(true);
              }}
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              {cartItemCount > 0 && (
                <span className="px-1.5 py-0.5 text-xs font-bold rounded-md bg-white text-brand-700 leading-none">
                  {cartItemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={logout}
              title="Sign out"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-100 text-sm font-medium transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {activeTab === 'menu' && (
          <div className="space-y-8">
            {/* Welcome & Schedule Summary */}
            <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                  Welcome back, {currentUser?.name}
                </p>
                <h1 className="text-2xl font-bold text-stone-900 mt-1">
                  Today&apos;s Canteen Menu
                </h1>
                <p className="text-sm text-stone-600 mt-1">
                  Order ahead for your break and collect directly at Counter 2 with your Order ID.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {schedule.periods
                  .filter((p) => p.enabled)
                  .map((p) => {
                    const isCurrent = canteenStatus.activePeriod?.id === p.id;
                    return (
                      <div
                        key={p.id}
                        className={`px-3 py-2 rounded-xl border text-xs ${
                          isCurrent
                            ? 'bg-orange-50 border-orange-300 text-brand-900'
                            : 'bg-stone-50 border-stone-200 text-stone-600'
                        }`}
                      >
                        <div className="font-semibold flex items-center gap-1.5">
                          {isCurrent && (
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-600" />
                          )}
                          <span>{p.label}</span>
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          {formatTime12h(p.startTime)} – {formatTime12h(p.endTime)}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>

            {/* Popular Strip */}
            {popularItems.length > 0 && !search && selectedCategory === 'All' && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-stone-900 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-brand-600" />
                    <span>Popular on Campus Today</span>
                  </h2>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                  {popularItems.map((item) => {
                    const qty = getCartQty(item.id);
                    return (
                      <div
                        key={item.id}
                        className="min-w-[230px] max-w-[230px] bg-white border border-stone-200 rounded-xl p-3 flex items-center gap-3 shrink-0"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-14 h-14 rounded-lg object-cover shrink-0 bg-stone-100"
                          loading="lazy"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-stone-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs font-bold text-stone-700 mt-0.5">
                            {formatCurrency(item.price)}
                          </p>
                          <button
                            type="button"
                            onClick={() => addToCart(item.id)}
                            className="mt-1.5 text-[11px] font-semibold text-brand-600 hover:text-brand-700"
                          >
                            {qty > 0 ? `In cart (${qty}) · + Add` : '+ Quick Add'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Search & Filters */}
            <section className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search dosa, biryani, chai, snacks..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVegOnly((v) => !v)}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition ${
                      vegOnly
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    Pure Veg Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvailableOnly((v) => !v)}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition ${
                      availableOnly
                        ? 'bg-stone-900 border-stone-900 text-white'
                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    In Stock Only
                  </button>
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {(['All', ...MENU_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                      selectedCategory === cat
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300 hover:text-stone-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </section>

            {/* Menu Grid */}
            <section>
              {filteredMenu.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
                  <p className="text-sm font-semibold text-stone-900">No menu items match your filters</p>
                  <p className="text-xs text-stone-500 mt-1">
                    Try clearing your search or switching category filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setSelectedCategory('All');
                      setVegOnly(false);
                      setAvailableOnly(false);
                    }}
                    className="mt-4 px-4 py-2 rounded-lg bg-stone-900 text-white text-xs font-semibold"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredMenu.map((item) => {
                    const qty = getCartQty(item.id);
                    const isOut = !item.available || item.stock <= 0;
                    return (
                      <article
                        key={item.id}
                        className={`bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col transition ${
                          isOut ? 'opacity-70' : 'hover:border-stone-300'
                        }`}
                      >
                        <div className="relative h-44 bg-stone-100">
                          <img
                            src={item.image}
                            alt={item.name}
                            className={`w-full h-full object-cover ${isOut ? 'grayscale' : ''}`}
                            loading="lazy"
                          />
                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span
                              className={`w-4 h-4 rounded-sm bg-white border flex items-center justify-center ${
                                item.isVeg ? 'border-emerald-600' : 'border-rose-600'
                              }`}
                              title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                                }`}
                              />
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white/95 text-[11px] font-medium text-stone-700">
                              {item.category}
                            </span>
                          </div>
                          {isOut ? (
                            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-stone-900/90 text-white text-[11px] font-semibold">
                              Sold Out
                            </span>
                          ) : item.stock <= 6 ? (
                            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 text-[11px] font-semibold">
                              Only {item.stock} left
                            </span>
                          ) : null}
                        </div>

                        <div className="p-4 flex-1 flex flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-stone-900 leading-snug">
                              {item.name}
                            </h3>
                            <span className="text-sm font-bold text-stone-900 shrink-0">
                              {formatCurrency(item.price)}
                            </span>
                          </div>

                          <p className="text-xs text-stone-500 mt-1.5 line-clamp-2 flex-1">
                            {item.description}
                          </p>

                          <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                            <div className="text-[11px] text-stone-500 truncate">
                              <Clock className="w-3 h-3 inline mr-1 -mt-0.5" />
                              {getPeriodLabels(item)}
                            </div>

                            {isOut ? (
                              <button
                                type="button"
                                disabled
                                className="px-3 py-1.5 rounded-lg bg-stone-100 text-stone-400 text-xs font-semibold cursor-not-allowed"
                              >
                                Unavailable
                              </button>
                            ) : qty > 0 ? (
                              <div className="inline-flex items-center rounded-lg border border-brand-200 bg-orange-50">
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.id, -1)}
                                  className="p-1.5 text-brand-700 hover:bg-orange-100 rounded-l-lg"
                                  aria-label={`Decrease ${item.name}`}
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-2.5 text-xs font-bold text-brand-900">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.id, 1)}
                                  className="p-1.5 text-brand-700 hover:bg-orange-100 rounded-r-lg"
                                  aria-label={`Increase ${item.name}`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addToCart(item.id)}
                                className="px-3.5 py-1.5 rounded-lg bg-stone-900 hover:bg-brand-600 text-white text-xs font-semibold transition"
                              >
                                Add
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Active Order Tracking Tab */}
        {activeTab === 'tracking' && (
          <div className="space-y-5 max-w-4xl mx-auto">
            <div>
              <h1 className="text-xl font-bold text-stone-900">Active Orders</h1>
              <p className="text-sm text-stone-500">
                Real-time status synced with the canteen kitchen dashboard.
              </p>
            </div>

            {activeOrders.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
                <PackageCheck className="w-10 h-10 text-stone-300 mx-auto" />
                <p className="text-sm font-semibold text-stone-900 mt-3">No active orders right now</p>
                <p className="text-xs text-stone-500 mt-1">
                  Browse the menu and reserve a pickup slot for your next break.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className="mt-4 px-4 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {activeOrders.map((order) => {
                  const currentStepIdx = TRACKING_STEPS.indexOf(
                    order.status as (typeof TRACKING_STEPS)[number]
                  );
                  return (
                    <div
                      key={order.id}
                      className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-base font-bold text-stone-900 font-mono">
                              {order.id}
                            </span>
                            <StatusBadge status={order.status} />
                          </div>
                          <p className="text-xs text-stone-500 mt-1">
                            Placed {new Date(order.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>

                        <div className="bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-2 text-right">
                          <p className="text-[11px] font-medium text-brand-700 uppercase tracking-wide">
                            Scheduled Pickup
                          </p>
                          <p className="text-sm font-bold text-brand-900">
                            {order.pickupDate === currentDate ? 'Today' : order.pickupDate} ·{' '}
                            {order.pickupLabel}
                          </p>
                        </div>
                      </div>

                      {/* Progress Stepper */}
                      <div className="grid grid-cols-4 gap-2 pt-1">
                        {TRACKING_STEPS.map((step, idx) => {
                          const completed = idx <= currentStepIdx;
                          return (
                            <div key={step} className="space-y-1.5">
                              <div
                                className={`h-1.5 rounded-full transition ${
                                  completed ? 'bg-brand-600' : 'bg-stone-200'
                                }`}
                              />
                              <p
                                className={`text-[11px] font-medium ${
                                  completed ? 'text-stone-900' : 'text-stone-400'
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      {/* Ordered Items */}
                      <div className="border-t border-stone-100 pt-4 space-y-2">
                        {order.items.map((oi) => (
                          <div
                            key={oi.menuItemId}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="text-stone-700">
                              <span className="font-semibold text-stone-900">{oi.quantity}×</span>{' '}
                              {oi.name}
                            </span>
                            <span className="font-medium text-stone-900">
                              {formatCurrency(oi.price * oi.quantity)}
                            </span>
                          </div>
                        ))}
                        {order.notes && (
                          <p className="text-xs text-stone-500 bg-stone-50 rounded-lg px-3 py-2 mt-2">
                            Note: {order.notes}
                          </p>
                        )}
                      </div>

                      <div className="border-t border-stone-100 pt-4 flex items-center justify-between">
                        <div>
                          <span className="text-xs text-stone-500">Total Payable at Counter</span>
                          <p className="text-base font-bold text-stone-900">
                            {formatCurrency(order.totalAmount)}
                          </p>
                        </div>
                        {order.status === 'Pending' && schedule.allowStudentCancelPending && (
                          <button
                            type="button"
                            onClick={() => cancelStudentOrder(order.id)}
                            className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition"
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Order History Tab */}
        {activeTab === 'history' && (
          <div className="space-y-5 max-w-4xl mx-auto">
            <div>
              <h1 className="text-xl font-bold text-stone-900">Order History</h1>
              <p className="text-sm text-stone-500">
                Completed, cancelled, and past campus orders.
              </p>
            </div>

            {pastOrders.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
                <History className="w-10 h-10 text-stone-300 mx-auto" />
                <p className="text-sm font-semibold text-stone-900 mt-3">No past orders yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pastOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-bold text-sm text-stone-900">
                          {order.id}
                        </span>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="text-xs text-stone-600">
                        {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Pickup: {order.pickupDate} · {order.pickupLabel}
                      </p>
                      {order.rejectionReason && (
                        <p className="text-xs text-rose-700">Reason: {order.rejectionReason}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                      <span className="text-sm font-bold text-stone-900">
                        {formatCurrency(order.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          reorderFromOrder(order);
                          setCartOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reorder</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && currentUser && (
          <div className="max-w-2xl mx-auto space-y-5">
            <div className="bg-white border border-stone-200 rounded-2xl p-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-200 text-brand-700 flex items-center justify-center font-bold text-xl">
                  {currentUser.name.charAt(0)}
                </div>
                <div>
                  <h1 className="text-lg font-bold text-stone-900">{currentUser.name}</h1>
                  <p className="text-sm text-stone-600">{currentUser.department}</p>
                  <p className="text-xs text-stone-500 font-mono mt-0.5">
                    Roll No: {currentUser.identifier} · {currentUser.email}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-stone-100">
                <div className="bg-stone-50 rounded-xl p-3.5">
                  <p className="text-xs text-stone-500">Total Orders</p>
                  <p className="text-xl font-bold text-stone-900 mt-1">{myOrders.length}</p>
                </div>
                <div className="bg-stone-50 rounded-xl p-3.5">
                  <p className="text-xs text-stone-500">Active Now</p>
                  <p className="text-xl font-bold text-brand-600 mt-1">{activeOrders.length}</p>
                </div>
                <div className="bg-stone-50 rounded-xl p-3.5">
                  <p className="text-xs text-stone-500">Total Spent</p>
                  <p className="text-xl font-bold text-stone-900 mt-1">
                    {formatCurrency(
                      myOrders
                        .filter((o) => o.status !== 'Cancelled' && o.status !== 'Rejected')
                        .reduce((s, o) => s + o.totalAmount, 0)
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                <InstallPwaButton />
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200 grid grid-cols-4 h-16"
        aria-label="Mobile navigation"
      >
        {(
          [
            { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
            { id: 'tracking', label: 'Track', icon: PackageCheck, badge: activeOrders.length },
            { id: 'history', label: 'History', icon: History },
            { id: 'profile', label: 'Profile', icon: User },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                active ? 'text-brand-600' : 'text-stone-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
              {'badge' in tab && tab.badge > 0 && (
                <span className="absolute top-2 right-5 px-1.5 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-bold leading-none">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Slide-over Cart & Scheduling Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-stone-950/50">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="px-5 h-16 border-b border-stone-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-bold text-stone-900">
                  {confirmedOrder ? 'Order Confirmed' : 'Your Order & Pickup Slot'}
                </h2>
                {!confirmedOrder && (
                  <p className="text-xs text-stone-500">{cartItemCount} item(s) selected</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {confirmedOrder ? (
                <div className="py-6 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                      Sent to Canteen Kitchen
                    </p>
                    <h3 className="text-2xl font-bold text-stone-900 font-mono mt-1">
                      {confirmedOrder.id}
                    </h3>
                  </div>

                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-left space-y-1">
                    <p className="text-xs font-semibold text-brand-700">Scheduled Pickup Window</p>
                    <p className="text-sm font-bold text-brand-900">
                      {confirmedOrder.pickupDate === currentDate
                        ? 'Today'
                        : confirmedOrder.pickupDate}{' '}
                      · {confirmedOrder.pickupLabel}
                    </p>
                    <p className="text-xs text-stone-600 pt-1">
                      Total: <strong>{formatCurrency(confirmedOrder.totalAmount)}</strong> (Pay at
                      pickup counter)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      setActiveTab('tracking');
                    }}
                    className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
                  >
                    Track Live Order Status
                  </button>
                </div>
              ) : resolvedCart.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="w-10 h-10 text-stone-300 mx-auto" />
                  <p className="text-sm font-semibold text-stone-900 mt-3">Your cart is empty</p>
                  <p className="text-xs text-stone-500 mt-1">
                    Add food or snacks from the menu to schedule a pickup slot.
                  </p>
                </div>
              ) : (
                <>
                  {/* Cart Items */}
                  <div className="space-y-3">
                    {resolvedCart.map(({ item, quantity }) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-stone-200 bg-stone-50/50"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-stone-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-stone-500">
                            {formatCurrency(item.price)} × {quantity} ={' '}
                            <strong className="text-stone-800">
                              {formatCurrency(item.price * quantity)}
                            </strong>
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="inline-flex items-center rounded-lg border border-stone-200 bg-white">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, -1)}
                              className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-l-lg"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-bold">{quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, 1)}
                              className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-r-lg"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            className="p-1.5 text-stone-400 hover:text-rose-600"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Date Picker */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-brand-600" />
                      <span>1. Select Pickup Date</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {availableDates.map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => {
                            setPickupDate(d.value);
                            setPickupSlot('');
                            setCheckoutError(null);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition ${
                            pickupDate === d.value
                              ? 'border-brand-600 bg-orange-50'
                              : 'border-stone-200 hover:border-stone-300'
                          }`}
                        >
                          <p className="text-xs font-bold text-stone-900">{d.label}</p>
                          <p className="text-[11px] text-stone-500">{d.sublabel}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Slot Picker */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-brand-600" />
                        <span>2. Select Pickup Time Slot</span>
                      </label>
                      <span className="text-[11px] text-stone-500">
                        {schedule.prepBufferMinutes}m prep buffer
                      </span>
                    </div>

                    {pickupSlots.filter((s) => s.isSelectable).length === 0 && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                        No eligible slots left for this date &amp; item combination. Try switching
                        to <strong>Tomorrow</strong> or adjusting items from different meal windows.
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                      {pickupSlots.map((slot) => {
                        const selected = pickupSlot === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!slot.isSelectable}
                            onClick={() => {
                              setPickupSlot(slot.time);
                              setCheckoutError(null);
                            }}
                            title={slot.reason || `${slot.bookedCount}/${slot.capacity} booked`}
                            className={`p-2.5 rounded-xl border text-left transition ${
                              selected
                                ? 'border-brand-600 bg-brand-600 text-white'
                                : slot.isSelectable
                                ? 'border-stone-200 bg-white hover:border-brand-300 text-stone-900'
                                : 'border-stone-100 bg-stone-50 text-stone-400 cursor-not-allowed'
                            }`}
                          >
                            <div className="text-xs font-bold">{formatTime12h(slot.time)}</div>
                            <div
                              className={`text-[10px] mt-0.5 truncate ${
                                selected ? 'text-orange-100' : 'text-stone-500'
                              }`}
                            >
                              {slot.isSelectable
                                ? `${slot.periodLabel} · ${slot.capacity - slot.bookedCount} left`
                                : slot.reason}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="space-y-1.5">
                    <label htmlFor="order-notes" className="text-xs font-semibold text-stone-800">
                      Kitchen Note (Optional)
                    </label>
                    <input
                      id="order-notes"
                      type="text"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="e.g. Less spicy, pack separately..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-brand-600"
                    />
                  </div>

                  {checkoutError && (
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{checkoutError}</span>
                    </div>
                  )}
                </>
              )}
            </div>

            {!confirmedOrder && resolvedCart.length > 0 && (
              <div className="p-5 border-t border-stone-200 bg-stone-50 space-y-3 shrink-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">Order Total</span>
                  <span className="text-lg font-bold text-stone-900">
                    {formatCurrency(cartSubtotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
                >
                  Confirm &amp; Schedule Order
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
