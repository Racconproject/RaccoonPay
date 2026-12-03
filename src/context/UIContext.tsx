import { createContext, useContext, useState, type ReactNode } from 'react';

type ToastType = 'success' | 'error' | 'info';
interface UIContextType {
  showToast: (msg: string, type?: ToastType) => void;
  showConfirm: (msg: string, onConfirm: () => void) => void;
}

const UIContext = createContext<UIContextType | null>(null);
export const useUI = () => {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI debe usarse dentro de UIProvider');
  return ctx;
};

export function UIProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ msg: string; type: ToastType } | null>(null);
  const [confirmState, setConfirmState] = useState<{ msg: string; onConfirm: () => void } | null>(null);

  const showToast = (msg: string, type: ToastType = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const showConfirm = (msg: string, onConfirm: () => void) => {
    setConfirmState({ msg, onConfirm });
  };

  const handleConfirm = () => {
    if (confirmState) confirmState.onConfirm();
    setConfirmState(null);
  };

  return (
    <UIContext.Provider value={{ showToast, showConfirm }}>
      {children}

      {/* TOAST NOTIFICACIÓN */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.msg}
          </div>
        </div>
      )}

      {/* VENTANA DE CONFIRMACIÓN PERSONALIZADA */}
      {confirmState && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Confirmación</h3>
            <p style={{ color: 'var(--text-main)', fontSize: '1.1rem' }}>{confirmState.msg}</p>
            <div className="modal-buttons">
              <button onClick={() => setConfirmState(null)}>Cancelar</button>
              <button className="btn-confirm" onClick={handleConfirm}>Aceptar</button>
            </div>
          </div>
        </div>
      )}
    </UIContext.Provider>
  );
}