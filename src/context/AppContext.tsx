import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  CanteenSchedule,
  CartItem,
  DemoAccount,
  MenuItem,
  Order,
  OrderStatus,
  ToastMessage,
  UserRole,
} from '../types';
import {
  createInitialOrders,
  DEFAULT_SCHEDULE,
  DEMO_ACCOUNTS,
  INITIAL_MENU,
} from '../data/seedData';
import {
  formatSlotRange,
  generatePickupSlots,
  getLocalDateString,
} from '../utils/scheduling';

const STORAGE_KEYS = {
  USER: 'campusbite_user_v1',
  MENU: 'campusbite_menu_v1',
  ORDERS: 'campusbite_orders_v1',
  SCHEDULE: 'campusbite_schedule_v1',
  CART: 'campusbite_cart_v1',
  CLOCK: 'campusbite_clock_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface PlaceOrderResult {
  ok: boolean;
  error?: string;
  order?: Order;
}

interface AppContextValue {
  currentUser: DemoAccount | null;
  menu: MenuItem[];
  orders: Order[];
  schedule: CanteenSchedule;
  cart: CartItem[];
  simulatedTime: string; // "HH:mm"
  currentDate: string;
  toasts: ToastMessage[];
  login: (role: UserRole, emailOrId: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  setSimulatedTime: (hhmm: string) => void;
  addToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  // Cart
  addToCart: (menuItemId: string) => void;
  updateCartQty: (menuItemId: string, delta: number) => void;
  removeFromCart: (menuItemId: string) => void;
  clearCart: () => void;
  reorderFromOrder: (order: Order) => void;
  // Orders
  placeOrder: (pickupDate: string, pickupSlot: string, notes?: string) => PlaceOrderResult;
  updateOrderStatus: (orderId: string, status: OrderStatus, rejectionReason?: string) => void;
  cancelStudentOrder: (orderId: string) => void;
  // Menu management
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (item: MenuItem) => void;
  deleteMenuItem: (id: string) => void;
  toggleMenuAvailability: (id: string) => void;
  adjustMenuStock: (id: string, delta: number) => void;
  // Schedule management
  updateSchedule: (next: CanteenSchedule) => void;
  toggleBlockSlot: (date: string, slotTime: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<DemoAccount | null>(() =>
    readStorage<DemoAccount | null>(STORAGE_KEYS.USER, null)
  );
  const [menu, setMenu] = useState<MenuItem[]>(() =>
    readStorage<MenuItem[]>(STORAGE_KEYS.MENU, INITIAL_MENU)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readStorage<Order[]>(STORAGE_KEYS.ORDERS, createInitialOrders())
  );
  const [schedule, setSchedule] = useState<CanteenSchedule>(() =>
    readStorage<CanteenSchedule>(STORAGE_KEYS.SCHEDULE, DEFAULT_SCHEDULE)
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.CART, [])
  );
  const [simulatedTime, setSimulatedTimeState] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.CLOCK, '11:45')
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const currentDate = getLocalDateString();

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(currentUser));
  }, [currentUser]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(menu));
  }, [menu]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }, [orders]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SCHEDULE, JSON.stringify(schedule));
  }, [schedule]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CLOCK, JSON.stringify(simulatedTime));
  }, [simulatedTime]);

  // Cross-tab synchronization so student & canteen tabs stay in sync live
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.MENU && e.newValue) setMenu(JSON.parse(e.newValue));
      if (e.key === STORAGE_KEYS.ORDERS && e.newValue) setOrders(JSON.parse(e.newValue));
      if (e.key === STORAGE_KEYS.SCHEDULE && e.newValue) setSchedule(JSON.parse(e.newValue));
      if (e.key === STORAGE_KEYS.CLOCK && e.newValue) setSimulatedTimeState(JSON.parse(e.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addToast = (type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setSimulatedTime = (hhmm: string) => {
    setSimulatedTimeState(hhmm);
    addToast('info', `Simulated campus clock set to ${hhmm}`);
  };

  const login = (role: UserRole, emailOrId: string, password: string) => {
    const clean = emailOrId.trim().toLowerCase();
    const account = DEMO_ACCOUNTS.find(
      (a) =>
        a.role === role &&
        (a.email.toLowerCase() === clean || a.identifier.toLowerCase() === clean) &&
        a.password === password
    );
    if (!account) {
      return {
        ok: false,
        error: `Invalid ${role === 'student' ? 'student' : 'canteen staff'} credentials. Use the demo account below.`,
      };
    }
    setCurrentUser(account);
    addToast('success', `Welcome back, ${account.name}`);
    return { ok: true };
  };

  const logout = () => {
    setCurrentUser(null);
    addToast('info', 'Signed out successfully');
  };

  const addToCart = (menuItemId: string) => {
    const item = menu.find((m) => m.id === menuItemId);
    if (!item || !item.available || item.stock <= 0) {
      addToast('error', 'This item is currently unavailable');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === menuItemId);
      if (existing) {
        if (existing.quantity >= item.stock) {
          addToast('error', `Only ${item.stock} left in stock for ${item.name}`);
          return prev;
        }
        return prev.map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menuItemId, quantity: 1 }];
    });
  };

  const updateCartQty = (menuItemId: string, delta: number) => {
    const item = menu.find((m) => m.id === menuItemId);
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.menuItemId !== menuItemId) return c;
          const nextQty = c.quantity + delta;
          if (item && nextQty > item.stock) {
            addToast('error', `Maximum available stock is ${item.stock}`);
            return c;
          }
          return { ...c, quantity: nextQty };
        })
        .filter((c) => c.quantity > 0)
    );
  };

  const removeFromCart = (menuItemId: string) => {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  };

  const clearCart = () => setCart([]);

  const reorderFromOrder = (order: Order) => {
    let added = 0;
    const nextCart: CartItem[] = [...cart];
    for (const oi of order.items) {
      const liveItem = menu.find((m) => m.id === oi.menuItemId);
      if (liveItem && liveItem.available && liveItem.stock > 0) {
        const existing = nextCart.find((c) => c.menuItemId === oi.menuItemId);
        const qtyToAdd = Math.min(oi.quantity, liveItem.stock);
        if (existing) {
          existing.quantity = Math.min(existing.quantity + qtyToAdd, liveItem.stock);
        } else {
          nextCart.push({ menuItemId: oi.menuItemId, quantity: qtyToAdd });
        }
        added++;
      }
    }
    setCart(nextCart);
    if (added > 0) {
      addToast('success', `Added ${added} available item(s) from ${order.id} to your cart`);
    } else {
      addToast('error', 'Items from this order are currently unavailable');
    }
  };

  const placeOrder = (pickupDate: string, pickupSlot: string, notes?: string): PlaceOrderResult => {
    if (!currentUser || currentUser.role !== 'student') {
      return { ok: false, error: 'Please sign in as a student to place an order.' };
    }
    if (cart.length === 0) {
      return { ok: false, error: 'Your cart is empty.' };
    }

    // Validate live item availability and stock
    const resolvedItems: MenuItem[] = [];
    for (const c of cart) {
      const m = menu.find((item) => item.id === c.menuItemId);
      if (!m || !m.available) {
        return { ok: false, error: `${m?.name || 'An item'} is no longer available.` };
      }
      if (m.stock < c.quantity) {
        return { ok: false, error: `Insufficient stock for ${m.name} (${m.stock} left).` };
      }
      resolvedItems.push(m);
    }

    // Validate pickup slot against schedule rules
    const slots = generatePickupSlots(
      pickupDate,
      currentDate,
      simulatedTime,
      schedule,
      orders,
      resolvedItems
    );
    const selectedSlot = slots.find((s) => s.time === pickupSlot);
    if (!selectedSlot || !selectedSlot.isSelectable) {
      return {
        ok: false,
        error: selectedSlot?.reason || 'Selected pickup slot is no longer valid.',
      };
    }

    const orderItems = cart.map((c) => {
      const m = menu.find((item) => item.id === c.menuItemId)!;
      return {
        menuItemId: m.id,
        name: m.name,
        price: m.price,
        quantity: c.quantity,
        isVeg: m.isVeg,
      };
    });

    const totalAmount = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const nextNum = 2600 + orders.length + 1;
    const newOrder: Order = {
      id: `CB-${nextNum}`,
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentRollNo: currentUser.identifier,
      studentDept: currentUser.department || 'Student',
      items: orderItems,
      totalAmount,
      createdAt: new Date().toISOString(),
      pickupDate,
      pickupSlot,
      pickupLabel: formatSlotRange(pickupSlot, schedule.slotDurationMinutes),
      status: 'Pending',
      notes: notes?.trim() || undefined,
    };

    // Deduct stock
    setMenu((prev) =>
      prev.map((m) => {
        const ordered = cart.find((c) => c.menuItemId === m.id);
        if (!ordered) return m;
        const remaining = Math.max(0, m.stock - ordered.quantity);
        return { ...m, stock: remaining, available: remaining > 0 ? m.available : false };
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    addToast('success', `Order ${newOrder.id} placed for ${newOrder.pickupLabel}`);
    return { ok: true, order: newOrder };
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus, rejectionReason?: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status, rejectionReason: rejectionReason ?? o.rejectionReason }
          : o
      )
    );
    addToast('success', `Order ${orderId} marked as ${status}`);
  };

  const cancelStudentOrder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    if (target.status !== 'Pending') {
      addToast('error', 'Only pending orders can be cancelled');
      return;
    }
    if (!schedule.allowStudentCancelPending) {
      addToast('error', 'Order cancellation is currently disabled by the canteen');
      return;
    }
    // Restore stock
    setMenu((prev) =>
      prev.map((m) => {
        const oi = target.items.find((i) => i.menuItemId === m.id);
        if (!oi) return m;
        return { ...m, stock: m.stock + oi.quantity, available: true };
      })
    );
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'Cancelled' } : o))
    );
    addToast('info', `Order ${orderId} cancelled`);
  };

  const addMenuItem = (item: Omit<MenuItem, 'id'>) => {
    const id = `item-${Date.now().toString(36)}`;
    setMenu((prev) => [{ ...item, id }, ...prev]);
    addToast('success', `Added "${item.name}" to the menu`);
  };

  const updateMenuItem = (item: MenuItem) => {
    setMenu((prev) => prev.map((m) => (m.id === item.id ? item : m)));
    addToast('success', `Updated "${item.name}"`);
  };

  const deleteMenuItem = (id: string) => {
    const target = menu.find((m) => m.id === id);
    setMenu((prev) => prev.filter((m) => m.id !== id));
    setCart((prev) => prev.filter((c) => c.menuItemId !== id));
    addToast('info', `Removed "${target?.name || 'item'}" from menu`);
  };

  const toggleMenuAvailability = (id: string) => {
    setMenu((prev) =>
      prev.map((m) => (m.id === id ? { ...m, available: !m.available } : m))
    );
  };

  const adjustMenuStock = (id: string, delta: number) => {
    setMenu((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const nextStock = Math.max(0, m.stock + delta);
        return { ...m, stock: nextStock, available: nextStock > 0 ? m.available : false };
      })
    );
  };

  const updateSchedule = (next: CanteenSchedule) => {
    setSchedule(next);
    addToast('success', 'Canteen schedule & slot rules updated');
  };

  const toggleBlockSlot = (date: string, slotTime: string) => {
    setSchedule((prev) => {
      const current = prev.blockedSlots[date] || [];
      const exists = current.includes(slotTime);
      const updated = exists
        ? current.filter((t) => t !== slotTime)
        : [...current, slotTime];
      return {
        ...prev,
        blockedSlots: { ...prev.blockedSlots, [date]: updated },
      };
    });
  };

  const resetDemoData = () => {
    setMenu(INITIAL_MENU);
    setOrders(createInitialOrders());
    setSchedule(DEFAULT_SCHEDULE);
    setCart([]);
    setSimulatedTimeState('11:45');
    addToast('info', 'Demo data reset to factory defaults');
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        menu,
        orders,
        schedule,
        cart,
        simulatedTime,
        currentDate,
        toasts,
        login,
        logout,
        setSimulatedTime,
        addToast,
        dismissToast,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        reorderFromOrder,
        placeOrder,
        updateOrderStatus,
        cancelStudentOrder,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        toggleMenuAvailability,
        adjustMenuStock,
        updateSchedule,
        toggleBlockSlot,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
