import { Children, isValidElement } from 'react';
import type { ReactElement, ReactNode, SelectHTMLAttributes } from 'react';

/**
 * Reemplazo del Select de Radix para tests: un <select> nativo accesible.
 * Reconstruye el trigger y las opciones a partir de la composición original
 * (Select > SelectTrigger + SelectContent > SelectItem) para evitar depender
 * de portales y pointer events que jsdom no implementa.
 */

export function SelectValue() {
  return null;
}

export function SelectTrigger(props: {
  id?: string;
  className?: string;
  'aria-label'?: string;
  children?: ReactNode;
}) {
  void props; // Nunca se renderiza directamente: Select extrae sus props.
  return null;
}

export function SelectContent(props: { children: ReactNode }) {
  void props;
  return null;
}

export function SelectItem(props: {
  value: string;
  children: ReactNode;
  disabled?: boolean;
}) {
  void props;
  return null;
}

function aplanar(nodos: ReactNode): ReactElement[] {
  return Children.toArray(nodos).flatMap((nodo) => {
    if (!isValidElement(nodo)) return [];
    const tipo = nodo.type as unknown;
    if (tipo === SelectTrigger || tipo === SelectItem) return [nodo as ReactElement];
    const props = nodo.props as { children?: ReactNode };
    return props.children ? aplanar(props.children) : [];
  });
}

export function Select({
  value, onValueChange, disabled, children,
}: {
  value?: string;
  onValueChange?: (valor: string) => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const elementos = aplanar(children);
  const trigger = elementos.find((e) => e.type === SelectTrigger);
  const items = elementos.filter((e) => e.type === SelectItem);
  const props = (trigger?.props ?? {}) as Pick<
    SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className' | 'aria-label'
  >;
  const { id, className, 'aria-label': ariaLabel } = props;

  return (
    <select
      id={id}
      className={className}
      aria-label={ariaLabel}
      value={value ?? ''}
      disabled={disabled}
      onChange={(e) => onValueChange?.(e.target.value)}
    >
      {items.map((item, indice) => {
        const p = item.props as { value: string; children: ReactNode; disabled?: boolean };
        return (
          <option key={`${p.value}-${indice}`} value={p.value} disabled={p.disabled}>
            {p.children}
          </option>
        );
      })}
    </select>
  );
}
