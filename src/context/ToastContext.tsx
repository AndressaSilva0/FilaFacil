import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Flame,
  Info,
  X,
} from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'orange' | 'info';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  durationMs: number;
}

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (accepted: boolean) => void;
}

interface ToastContextType {
  showToast: (message: string, variant?: ToastVariant, durationMs?: number) => void;
  toast: {
    success: (message: string, durationMs?: number) => void;
    error: (message: string, durationMs?: number) => void;
    warning: (message: string, durationMs?: number) => void;
    orange: (message: string, durationMs?: number) => void;
    info: (message: string, durationMs?: number) => void;
  };
  confirmAction: (options: ConfirmOptions) => Promise<boolean>;
}

const TOAST_THEMES: Record<
  ToastVariant,
  {
    bg: string;
    border: string;
    accent: string;
    icon: React.ReactNode;
  }
> = {
  success: {
    bg: 'linear-gradient(135deg, #065f46 0%, #047857 100%)',
    border: '#34d399',
    accent: '#6ee7b7',
    icon: <CheckCircle2 size={20} color="#6ee7b7" />,
  },
  error: {
    bg: 'linear-gradient(135deg, #991b1b 0%, #b91c1c 100%)',
    border: '#f87171',
    accent: '#fca5a5',
    icon: <XCircle size={20} color="#fca5a5" />,
  },
  warning: {
    bg: 'linear-gradient(135deg, #a16207 0%, #ca8a04 100%)',
    border: '#fde047',
    accent: '#fef08a',
    icon: <AlertTriangle size={20} color="#fef08a" />,
  },
  orange: {
    bg: 'linear-gradient(135deg, #c2410c 0%, #ea580c 100%)',
    border: '#fb923c',
    accent: '#fed7aa',
    icon: <Flame size={20} color="#fed7aa" />,
  },
  info: {
    bg: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
    border: '#60a5fa',
    accent: '#bfdbfe',
    icon: <Info size={20} color="#bfdbfe" />,
  },
};

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info', durationMs = 3800) => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-4), { id, message, variant, durationMs }]);

      const timer = setTimeout(() => {
        dismissToast(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const toast = {
    success: (message: string, durationMs?: number) => showToast(message, 'success', durationMs),
    error: (message: string, durationMs?: number) => showToast(message, 'error', durationMs),
    warning: (message: string, durationMs?: number) => showToast(message, 'warning', durationMs),
    orange: (message: string, durationMs?: number) => showToast(message, 'orange', durationMs),
    info: (message: string, durationMs?: number) => showToast(message, 'info', durationMs),
  };

  const confirmAction = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setPendingConfirm({ ...options, resolve });
    });
  }, []);

  const handleConfirmChoice = (accepted: boolean) => {
    if (pendingConfirm) {
      pendingConfirm.resolve(accepted);
      setPendingConfirm(null);
    }
  };

  return (
    <ToastContext.Provider value={{ showToast, toast, confirmAction }}>
      {children}

      {/* Container de Balões Coloridos Flutuantes */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 100000,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
            maxWidth: '420px',
            width: 'calc(100vw - 40px)',
            pointerEvents: 'none',
          }}
        >
          {toasts.map((item) => {
            const theme = TOAST_THEMES[item.variant];
            return (
              <div
                key={item.id}
                role="status"
                style={{
                  pointerEvents: 'auto',
                  position: 'relative',
                  overflow: 'hidden',
                  background: theme.bg,
                  color: '#ffffff',
                  border: `1.5px solid ${theme.border}`,
                  borderRadius: '16px',
                  padding: '0.9rem 1.1rem',
                  boxShadow: '0 14px 34px rgba(15, 23, 42, 0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  lineHeight: 1.35,
                  animation: 'toastSlideIn 0.24s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                  {theme.icon}
                </div>

                <div style={{ flex: 1 }}>{item.message}</div>

                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  aria-label="Fechar notificação"
                  style={{
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '26px',
                    height: '26px',
                    borderRadius: '999px',
                    color: 'rgba(255, 255, 255, 0.85)',
                    backgroundColor: 'rgba(255, 255, 255, 0.14)',
                  }}
                >
                  <X size={14} />
                </button>

                {/* Barra de progresso indicando remoção automática */}
                <span
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    height: '3px',
                    width: '100%',
                    backgroundColor: theme.accent,
                    transformOrigin: 'left center',
                    animation: `toastCountdown ${item.durationMs}ms linear forwards`,
                  }}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Confirmação estilizado (substitui window.confirm) */}
      {pendingConfirm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 100001,
          }}
          onClick={() => handleConfirmChoice(false)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              maxWidth: '420px',
              width: '100%',
              padding: '1.5rem',
              boxShadow: '0 22px 48px rgba(15, 23, 42, 0.3)',
              border: '1px solid #e2e8f0',
              animation: 'toastSlideIn 0.2s ease-out',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor:
                    pendingConfirm.variant === 'danger'
                      ? '#fee2e2'
                      : pendingConfirm.variant === 'warning'
                      ? '#fef3c7'
                      : '#dbeafe',
                  color:
                    pendingConfirm.variant === 'danger'
                      ? '#dc2626'
                      : pendingConfirm.variant === 'warning'
                      ? '#d97706'
                      : '#2563eb',
                }}
              >
                <AlertTriangle size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f2d59' }}>
                {pendingConfirm.title || 'Confirmar ação'}
              </h3>
            </div>

            <p style={{ margin: '0 0 1.25rem', fontSize: '0.92rem', color: '#475569', lineHeight: 1.5 }}>
              {pendingConfirm.message}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => handleConfirmChoice(false)}
                style={{
                  padding: '0.6rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#f8fafc',
                  color: '#334155',
                  fontWeight: 700,
                }}
              >
                {pendingConfirm.cancelLabel || 'Cancelar'}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmChoice(true)}
                style={{
                  padding: '0.6rem 1.1rem',
                  borderRadius: '10px',
                  backgroundColor: pendingConfirm.variant === 'danger' ? '#dc2626' : '#0f2d59',
                  color: '#ffffff',
                  fontWeight: 700,
                }}
              >
                {pendingConfirm.confirmLabel || 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast deve ser usado dentro de um ToastProvider');
  }
  return ctx;
};

