export type UserRole = 'student' | 'canteen';

export interface DemoAccount {
  id: string;
  role: UserRole;
  name: string;
  identifier: string; // Roll No for student, Staff ID for canteen
  email: string;
  password: string;
  department?: string;
  designation?: string;
}

export type MenuCategory =
  | 'Breakfast'
  | 'Snacks'
  | 'Beverages'
  | 'Lunch'
  | 'Fast Food'
  | 'Bakery'
  | 'Combos';

export type MealPeriodId =
  | 'breakfast'
  | 'morning_snacks'
  | 'lunch'
  | 'evening_snacks';

export interface MealPeriod {
  id: MealPeriodId;
  label: string;
  startTime: string; // HH:mm (24h)
  endTime: string;   // HH:mm (24h)
  enabled: boolean;
}

export interface CanteenSchedule {
  isOpenOverride: boolean;
  openingTime: string;          // HH:mm
  closingTime: string;          // HH:mm
  slotDurationMinutes: number;  // e.g. 15 or 30
  maxOrdersPerSlot: number;     // e.g. 10
  prepBufferMinutes: number;    // e.g. 15
  allowStudentCancelPending: boolean;
  blockedSlots: Record<string, string[]>; // key: YYYY-MM-DD -> array of "HH:mm"
  periods: MealPeriod[];
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: MenuCategory;
  price: number;
  image: string;
  isVeg: boolean;
  isPopular: boolean;
  available: boolean;
  stock: number;
  prepTimeMinutes: number;
  availablePeriods: MealPeriodId[];
}

export interface CartItem {
  menuItemId: string;
  quantity: number;
}

export type OrderStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Completed'
  | 'Cancelled';

export interface OrderItemSnapshot {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg: boolean;
}

export interface Order {
  id: string;
  studentId: string;
  studentName: string;
  studentRollNo: string;
  studentDept: string;
  items: OrderItemSnapshot[];
  totalAmount: number;
  createdAt: string;   // ISO string
  pickupDate: string;  // YYYY-MM-DD
  pickupSlot: string;  // "HH:mm" start time of slot
  pickupLabel: string; // e.g. "12:15 PM – 12:30 PM"
  status: OrderStatus;
  notes?: string;
  rejectionReason?: string;
}

export interface PickupSlotInfo {
  time: string;        // "HH:mm"
  endTime: string;     // "HH:mm"
  label: string;       // "12:15 PM – 12:30 PM"
  periodId: MealPeriodId | null;
  periodLabel: string;
  bookedCount: number;
  capacity: number;
  isPast: boolean;
  isFull: boolean;
  isBlocked: boolean;
  isOutsideHours: boolean;
  isSelectable: boolean;
  reason?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
