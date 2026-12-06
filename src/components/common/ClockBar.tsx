import React from 'react';
import { Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatTime12h, isCanteenCurrentlyOpen } from '../../utils/scheduling';

const PRESET_TIMES = [
  { label: '08:15 AM (Breakfast)', value: '08:15' },
  { label: '10:15 AM (Morning Snacks)', value: '10:15' },
  { label: '11:45 AM (Pre-Lunch)', value: '11:45' },
  { label: '12:30 PM (Lunch Peak)', value: '12:30' },
  { label: '03:45 PM (Evening Snacks)', value: '15:45' },
  { label: '06:00 PM (After Hours)', value: '18:00' },
];

export const ClockBar: React.FC = () => {
  const { simulatedTime, setSimulatedTime, schedule } = useApp();
  const status = isCanteenCurrentlyOpen(simulatedTime, schedule);

  return (
    <div className="bg-stone-900 text-stone-100 border-b border-stone-800">
      <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              status.open ? 'bg-emerald-400' : 'bg-rose-400'
            }`}
          />
          <span className="font-medium text-white">
            {status.open ? 'Canteen Open' : 'Canteen Closed'}
          </span>
          <span className="text-stone-400 hidden sm:inline">·</span>
          <span className="text-stone-300 hidden sm:inline">{status.reason}</span>
          <span className="text-stone-400 hidden md:inline">
            ({formatTime12h(schedule.openingTime)} – {formatTime12h(schedule.closingTime)})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-orange-400" />
          <label htmlFor="demo-clock-select" className="text-stone-400 hidden sm:inline">
            Demo Clock:
          </label>
          <select
            id="demo-clock-select"
            value={simulatedTime}
            onChange={(e) => setSimulatedTime(e.target.value)}
            className="bg-stone-800 text-stone-100 border border-stone-700 rounded-md px-2 py-1 text-xs focus:outline-none focus:border-orange-500"
          >
            {PRESET_TIMES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
