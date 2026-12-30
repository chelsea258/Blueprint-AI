import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useUiStore } from '@/store/uiStore';

export function ToastViewport() {
  const { toasts, dismissToast } = useUiStore();
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.type === 'success'
              ? CheckCircle2
              : t.type === 'error'
                ? XCircle
                : t.type === 'warning'
                  ? AlertTriangle
                  : Info;
          const color =
            t.type === 'success'
              ? 'text-emerald-500'
              : t.type === 'error'
                ? 'text-red-500'
                : t.type === 'warning'
                  ? 'text-amber-500'
                  : 'text-indigo-500';
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.16 }}
              className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl bg-surface border border-border shadow-elevated"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${color}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink">{t.title}</p>
                {t.message && <p className="text-xs text-muted mt-0.5 leading-relaxed">{t.message}</p>}
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-muted hover:text-ink p-0.5"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
