import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { dismissToast, subscribeToasts, ToastItem } from '../lib/toast';

export default function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => subscribeToasts(setItems), []);

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:w-96 z-[1100] flex flex-col gap-2 pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.2 }}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto brutal-border bg-ink shadow-xl p-4 flex items-start gap-3 font-mono text-xs leading-relaxed text-white',
              t.kind === 'error' ? 'border-red-500/70' : 'border-maritime/70'
            )}
          >
            {t.kind === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
            ) : (
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-maritime" />
            )}
            <span className="flex-1 break-words">{t.message}</span>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss"
              className="text-muted hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
