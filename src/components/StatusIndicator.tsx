import {
  CheckCircle2,
  Clock,
  Loader2,
  AlertCircle,
  XCircle,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';
import { type OrderStatus } from '../types/smm';

interface StatusIndicatorProps {
  status: OrderStatus | string;
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  const normalized = (status || '').trim().toLowerCase();

  if (normalized === 'completed' || normalized === 'success' || normalized === 'closed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{status || 'Completed'}</span>
      </span>
    );
  }

  if (normalized === 'in progress') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70 whitespace-nowrap">
        <Loader2 className="w-3.5 h-3.5 shrink-0" />
        <span>In progress</span>
      </span>
    );
  }

  if (normalized === 'processing') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70 whitespace-nowrap">
        <RefreshCw className="w-3.5 h-3.5 shrink-0" />
        <span>Processing</span>
      </span>
    );
  }

  if (normalized === 'pending' || normalized === 'open') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-800/70 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{status || 'Pending'}</span>
      </span>
    );
  }

  if (normalized === 'partial') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Partial</span>
      </span>
    );
  }

  if (normalized === 'canceled' || normalized === 'cancelled' || normalized === 'rejected' || normalized === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{status || 'Canceled'}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 whitespace-nowrap">
      <HelpCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{status || 'Unknown'}</span>
    </span>
  );
}

