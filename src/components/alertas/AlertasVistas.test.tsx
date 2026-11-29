import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import alertasReducer, { type AlertaItem } from '@/features/alertas/alertasSlice';
import { AlertasBadge } from './AlertasBadge';
import { AlertasPanel } from './AlertasPanel';

function renderConAlertas(ui: React.ReactElement, store = configureStore({ reducer: { alertas: alertasReducer } })) {
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

const alertas: AlertaItem[] = [
  {
    id: 7,
    tipo: 'pago',
    mensaje: 'Pago vencido',
    detalle: 'Contrato #5',
    leido: false,
    creadoEn: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 8,
    tipo: 'contrato',
    mensaje: 'Contrato renovado',
    detalle: '',
    leido: true,
    creadoEn: '2026-11-28T00:00:00.000Z',
  },
];

describe('vistas de alertas', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') return Promise.resolve(respuesta({ ok: true }));
      if (String(url) === '/api/alertas') return Promise.resolve(respuesta({ alertas }));
      return Promise.resolve(respuesta({ ok: true }));
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('AlertasBadge muestra el contador de alertas nuevas', async () => {
    renderConAlertas(<AlertasBadge />);

    expect(await screen.findByLabelText('Alertas nuevas')).toHaveTextContent('1');
  });

  it('AlertasBadge no muestra nada cuando no hay alertas nuevas', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(respuesta({ alertas: [] })));
    renderConAlertas(<AlertasBadge />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByLabelText('Alertas nuevas')).not.toBeInTheDocument();
  });

  it('AlertasPanel renderiza los datos y el estado vacío', async () => {
    const { unmount } = renderConAlertas(<AlertasPanel iniciales={alertas} />);
    expect(screen.getByText('Pago vencido')).toBeInTheDocument();
    expect(screen.getByText('Contrato renovado')).toBeInTheDocument();
    unmount();

    fetchMock.mockImplementation(() => Promise.resolve(respuesta({ alertas: [] })));
    renderConAlertas(<AlertasPanel iniciales={[]} />);
    expect(await screen.findByText('Sin alertas.')).toBeInTheDocument();
  });

  it('marcar leída actualiza el listado y el contador al instante', async () => {
    renderConAlertas(<><AlertasBadge /><AlertasPanel iniciales={alertas} /></>);
    expect(await screen.findByLabelText('Alertas nuevas')).toHaveTextContent('1');

    fireEvent.click(screen.getAllByRole('button', { name: 'Marcar leída' })[0]);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/alertas/7/leer', { method: 'PATCH' }));
    await waitFor(() => expect(screen.queryByLabelText('Alertas nuevas')).not.toBeInTheDocument());
    expect(screen.queryAllByRole('button', { name: 'Marcar leída' })).toHaveLength(0);
  });

  it('marcar todas como leídas actualiza todas las filas y el contador', async () => {
    renderConAlertas(<><AlertasBadge /><AlertasPanel iniciales={alertas} /></>);
    expect(await screen.findByLabelText('Alertas nuevas')).toHaveTextContent('1');

    fireEvent.click(screen.getByRole('button', { name: 'Marcar todas como leídas' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/alertas/leer-todas', { method: 'PATCH' }));
    await waitFor(() => expect(screen.queryByLabelText('Alertas nuevas')).not.toBeInTheDocument());
    expect(screen.getByText('Leída')).toBeInTheDocument();
  });

  it('muestra el error del servidor', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(respuestaError('Sin acceso.', 403)));
    renderConAlertas(<AlertasPanel iniciales={[]} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin acceso.');
  });
});
