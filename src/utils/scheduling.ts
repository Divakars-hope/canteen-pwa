import { CanteenSchedule, MealPeriod, MealPeriodId, MenuItem, Order, PickupSlotInfo } from '../types';

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMins: number): string {
  const h = Math.floor(totalMins / 60) % 24;
  const m = totalMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, m] = hhmm.split(':').map(Number);
  const h = hRaw ?? 0;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m ?? 0).padStart(2, '0')} ${suffix}`;
}

export function formatSlotRange(startHHmm: string, durationMinutes: number): string {
  const endHHmm = minutesToTime(timeToMinutes(startHHmm) + durationMinutes);
  return `${formatTime12h(startHHmm)} – ${formatTime12h(endHHmm)}`;
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getAvailableDates(): { value: string; label: string; sublabel: string }[] {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

  return [
    { value: getLocalDateString(today), label: 'Today', sublabel: fmt(today) },
    { value: getLocalDateString(tomorrow), label: 'Tomorrow', sublabel: fmt(tomorrow) },
  ];
}

export function getActivePeriodForTime(
  timeHHmm: string,
  periods: MealPeriod[]
): MealPeriod | null {
  const mins = timeToMinutes(timeHHmm);
  for (const p of periods) {
    if (!p.enabled) continue;
    const start = timeToMinutes(p.startTime);
    const end = timeToMinutes(p.endTime);
    if (mins >= start && mins < end) {
      return p;
    }
  }
  return null;
}

export function isCanteenCurrentlyOpen(
  currentTimeHHmm: string,
  schedule: CanteenSchedule
): { open: boolean; reason: string; activePeriod: MealPeriod | null } {
  if (!schedule.isOpenOverride) {
    return { open: false, reason: 'Canteen temporarily paused by admin', activePeriod: null };
  }
  const nowMins = timeToMinutes(currentTimeHHmm);
  const openMins = timeToMinutes(schedule.openingTime);
  const closeMins = timeToMinutes(schedule.closingTime);

  if (nowMins < openMins || nowMins >= closeMins) {
    return {
      open: false,
      reason: `Closed · Opens at ${formatTime12h(schedule.openingTime)}`,
      activePeriod: null,
    };
  }
  const period = getActivePeriodForTime(currentTimeHHmm, schedule.periods);
  return {
    open: true,
    reason: period ? `${period.label} Service Active` : 'Between meal service windows',
    activePeriod: period,
  };
}

export function generatePickupSlots(
  pickupDate: string,
  currentDate: string,
  currentTimeHHmm: string,
  schedule: CanteenSchedule,
  orders: Order[],
  cartMenuItems: MenuItem[] = []
): PickupSlotInfo[] {
  const openMins = timeToMinutes(schedule.openingTime);
  const closeMins = timeToMinutes(schedule.closingTime);
  const step = Math.max(10, schedule.slotDurationMinutes);
  const nowMins = timeToMinutes(currentTimeHHmm);
  const isToday = pickupDate === currentDate;
  const blockedList = schedule.blockedSlots[pickupDate] || [];

  // Count active (non-cancelled, non-rejected) orders per slot for the selected date
  const slotCounts: Record<string, number> = {};
  for (const o of orders) {
    if (
      o.pickupDate === pickupDate &&
      o.status !== 'Cancelled' &&
      o.status !== 'Rejected'
    ) {
      slotCounts[o.pickupSlot] = (slotCounts[o.pickupSlot] || 0) + 1;
    }
  }

  // Determine required periods if cart has items
  const requiredPeriodSets: MealPeriodId[][] = cartMenuItems.map((m) => m.availablePeriods);

  const slots: PickupSlotInfo[] = [];

  for (let t = openMins; t + step <= closeMins; t += step) {
    const startStr = minutesToTime(t);
    const endStr = minutesToTime(t + step);
    const period = getActivePeriodForTime(startStr, schedule.periods);

    // Only generate slots that belong to an enabled meal period
    if (!period) continue;

    const bookedCount = slotCounts[startStr] || 0;
    const isPast = isToday && t < nowMins + schedule.prepBufferMinutes;
    const isFull = bookedCount >= schedule.maxOrdersPerSlot;
    const isBlocked = blockedList.includes(startStr) || !schedule.isOpenOverride;
    const isOutsideHours = t < openMins || t + step > closeMins;

    // Check if all cart items are served during this slot's meal period
    let incompatibleItem: string | null = null;
    if (requiredPeriodSets.length > 0) {
      for (let i = 0; i < cartMenuItems.length; i++) {
        if (!cartMenuItems[i].availablePeriods.includes(period.id)) {
          incompatibleItem = cartMenuItems[i].name;
          break;
        }
      }
    }

    let reason: string | undefined;
    if (!schedule.isOpenOverride) reason = 'Canteen paused';
    else if (isBlocked) reason = 'Slot closed by staff';
    else if (isPast) reason = 'Past / inside prep buffer';
    else if (isFull) reason = 'Slot full';
    else if (incompatibleItem) reason = `${incompatibleItem} not served in ${period.label}`;

    const isSelectable = !isPast && !isFull && !isBlocked && !isOutsideHours && !incompatibleItem;

    slots.push({
      time: startStr,
      endTime: endStr,
      label: `${formatTime12h(startStr)} – ${formatTime12h(endStr)}`,
      periodId: period.id,
      periodLabel: period.label,
      bookedCount,
      capacity: schedule.maxOrdersPerSlot,
      isPast,
      isFull,
      isBlocked,
      isOutsideHours,
      isSelectable,
      reason,
    });
  }

  return slots;
}
