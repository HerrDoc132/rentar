import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import auditoriaReducer, { type AuditoriaItem } from '@/features/auditoria/auditoriaSlice';
import { AuditoriaTable } from './AuditoriaTable';

function renderConAuditoria(ui: React.ReactElement, store = configureStore({ reducer: { auditoria: auditoriaReducer } })) {
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

const filas: AuditoriaItem[] = [
  { id: 1, usuario: 'admin@gmail.com', accion: 'Creó la propiedad Casa Centro', creadoEn: '2026-11-29T00:00:00.000Z' },
  { id: 2, usuario: 'admin@gmail.com', accion: 'Cobró el pago #7', creadoEn: null },
];

describe('AuditoriaTable', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation(() => Promise.resolve(respuesta({ auditoria: filas })));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('renderiza las filas iniciales y refresca desde la API', async () => {
    renderConAuditoria(<AuditoriaTable iniciales={filas} />);

    expect(screen.getByText('Creó la propiedad Casa Centro')).toBeInTheDocument();
    expect(screen.getByText('Cobró el pago #7')).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/auditoria', { cache: 'no-store' }));
  });

  it('muestra el estado vacío', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(respuesta({ auditoria: [] })));
    renderConAuditoria(<AuditoriaTable iniciales={[]} />);

    expect(await screen.findByText('Sin registros de auditoría.')).toBeInTheDocument();
  });

  it('muestra el error del servidor', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(respuestaError('Sin acceso.', 403)));
    renderConAuditoria(<AuditoriaTable iniciales={[]} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin acceso.');
  });

  it('permite recargar manualmente', async () => {
    renderConAuditoria(<AuditoriaTable iniciales={[]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar auditoría' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.getByText('Creó la propiedad Casa Centro')).toBeInTheDocument();
  });
});
