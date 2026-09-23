import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';

export type AlertType = 'success' | 'error' | 'warning' | 'info';
export interface AppAlert {
  title?: string;
  message: string;
  type?: AlertType;
}

const ALERT_EVENT = 'app:alert';

export function showAppAlert(alert: AppAlert) {
  window.dispatchEvent(new CustomEvent<AppAlert>(ALERT_EVENT, { detail: alert }));
}

interface ThemedAlertProps {
  open: boolean;
  title?: string;
  message: string;
  type?: AlertType;
  onClose: () => void;
}

const TYPE_CONFIG: Record<AlertType, { icon: React.ReactNode; color: string; bg: string }> = {
  success: { icon: <CheckCircle2 size={22} />, color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
  error: { icon: <XCircle size={22} />, color: 'text-error', bg: 'bg-error/10' },
  warning: { icon: <AlertTriangle size={22} />, color: 'text-amber-600', bg: 'bg-amber-500/10' },
  info: { icon: <Info size={22} />, color: 'text-primary', bg: 'bg-primary/10' },
};

export function ThemedAlert({ open, title, message, type = 'info', onClose }: ThemedAlertProps) {
  if (!open) return null;
  const cfg = TYPE_CONFIG[type];

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-surface-container-lowest w-full max-w-md rounded-2xl shadow-2xl animate-in zoom-in duration-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`p-3 border-b border-outline-variant/60 bg-surface-container-low ${type === 'error' ? 'bg-error/5' : ''} flex items-center gap-3`}>
          <div className={`p-2.5 rounded-xl ${cfg.bg} ${cfg.color} shrink-0`}>{cfg.icon}</div>
          <h3 className="text-lg font-bold text-on-surface">{title || defaultTitle(type)}</h3>
        </div>
        <div className="p-6">
          <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-line">{message}</p>
          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={onClose}
              autoFocus
              className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-sm shadow-md hover:opacity-90 transition active:scale-95"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function defaultTitle(type: AlertType): string {
  switch (type) {
    case 'success': return 'Success';
    case 'error': return 'Error';
    case 'warning': return 'Notice';
    default: return 'Notification';
  }
}

export function AlertHost() {
  const [alert, setAlert] = React.useState<AppAlert | null>(null);

  React.useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<AppAlert>).detail;
      if (detail) setAlert(detail);
    };
    window.addEventListener(ALERT_EVENT, handler);
    return () => window.removeEventListener(ALERT_EVENT, handler);
  }, []);

  return (
    <ThemedAlert
      open={!!alert}
      title={alert?.title}
      message={alert?.message || ''}
      type={alert?.type}
      onClose={() => setAlert(null)}
    />
  );
}
