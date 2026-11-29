import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DashboardGrid } from './DashboardGrid';
import { StatCard } from './StatCard';

describe('vistas del dashboard', () => {
  it('StatCard formatea montos en pesos y contadores en es-AR', () => {
    const { unmount } = render(<StatCard etiqueta="Ingresos cobrados" valor={450000} esMoneda />);
    expect(screen.getByText('Ingresos cobrados')).toBeInTheDocument();
    expect(screen.getByText('$ 4.500')).toBeInTheDocument();
    unmount();

    render(<StatCard etiqueta="Propiedades" valor={1234} />);
    expect(screen.getByText('1.234')).toBeInTheDocument();
  });

  it('DashboardGrid etiqueta y formatea cada métrica', () => {
    render(<DashboardGrid stats={{ propiedades: 12, ingresosCobrados: 450000 }} />);

    expect(screen.getByText('Propiedades')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Ingresos cobrados')).toBeInTheDocument();
    expect(screen.getByText('$ 4.500')).toBeInTheDocument();
  });

  it('DashboardGrid muestra el estado vacío', () => {
    render(<DashboardGrid stats={{}} />);

    expect(screen.getByText('Sin métricas para mostrar.')).toBeInTheDocument();
  });
});
