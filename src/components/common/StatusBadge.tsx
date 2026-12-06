import React from 'react';
import { OrderStatus } from '../../types';

const STATUS_STYLES: Record<OrderStatus, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Accepted: 'bg-sky-50 text-sky-800 border-sky-200',
  Preparing: 'bg-orange-50 text-orange-800 border-orange-200',
  'Ready for Pickup': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Completed: 'bg-stone-100 text-stone-700 border-stone-200',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  Cancelled: 'bg-stone-100 text-stone-500 border-stone-200',
};

export const StatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
};
