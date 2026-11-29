import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import dashboardReducer from '@/features/dashboard/dashboardSlice';
import { respuesta, respuestaError } from '@/test/helpers';
import { DashboardConectado } from './DashboardConectado';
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

describe('DashboardConectado', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation(() => Promise.resolve(respuesta({ stats: { propiedades: 12 } })));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  function renderConDashboard() {
    const store = configureStore({ reducer: { dashboard: dashboardReducer } });
    return render(<Provider store={store}><DashboardConectado iniciales={{ propiedades: 3 }} /></Provider>);
  }

  it('carga las estadísticas desde la API y permite recargar', async () => {
    renderConDashboard();

    expect(screen.getByText('Propiedades')).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar resumen' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it('muestra el error del servidor', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(respuestaError('Sin sesión.', 401)));
    renderConDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin sesión.');
  });
});
