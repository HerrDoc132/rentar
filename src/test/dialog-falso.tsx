import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';

/**
 * Reemplazo del Dialog de Radix para tests: mantiene el trigger montado y
 * simula el portal del contenido, que sólo existe cuando `open` es true.
 */
const ContextoDialog = createContext<{
  open: boolean;
  abrir: () => void;
  cerrar: () => void;
}>({ open: false, abrir: () => undefined, cerrar: () => undefined });

export function Dialog({
  open = false, onOpenChange, children,
}: {
  open?: boolean;
  onOpenChange?: (siguiente: boolean) => void;
  children: ReactNode;
}) {
  return (
    <ContextoDialog.Provider value={{
      open,
      abrir: () => onOpenChange?.(true),
      cerrar: () => onOpenChange?.(false),
    }}
    >
      {children}
    </ContextoDialog.Provider>
  );
}

export function DialogTrigger({ children }: { children: ReactNode; asChild?: boolean }) {
  const { abrir } = useContext(ContextoDialog);
  return <span onClick={abrir}>{children}</span>;
}

export function DialogContent({ children }: { children: ReactNode }) {
  const { open } = useContext(ContextoDialog);
  return open ? <div>{children}</div> : null;
}

export function DialogHeader({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

export function DialogTitle({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

export function DialogDescription({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

export function DialogFooter({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}
