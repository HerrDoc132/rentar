import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import solicitudesReducer from '@/features/solicitudes/solicitudesSlice';
import { respuesta } from '@/test/helpers';
import { RequisitosModal } from './RequisitosModal';
import { SolicitudesTable } from './SolicitudesTable';

const solicitud = {
  id: 4,
  propiedadId: 3,
  usuarioId: null,
  visitanteNombre: 'Ana',
  visitanteEmail: 'ana@test.com',
  estado: 'nueva' as const,
  creadoEn: null,
  creadoEnTexto: '29/11/2026 00:00',
  propiedadNombre: 'Casa Centro',
};

const catalogo = [
  { id: 1, tipo: 'pago' as const, descripcion: 'Reserva', montoCentavos: 50000, activo: true },
  { id: 2, tipo: 'documento' as const, descripcion: 'DNI', montoCentavos: null, activo: true },
];

function renderConStore(ui: React.ReactElement) {
  const store = configureStore({ reducer: { solicitudes: solicitudesReducer } });
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

describe('catálogo de requisitos', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      const u = String(url);
      if (u.includes('/requisitos/catalogo')) {
        return Promise.resolve(respuesta({ catalogo }));
      }
      if (u.endsWith('/requisitos') && (!init?.method || init.method === 'GET')) {
        return Promise.resolve(respuesta({ requisitos: [] }));
      }
      if (u.endsWith('/requisitos') && init?.method === 'POST') {
        return Promise.resolve(respuesta({ id: 10 }));
      }
      return Promise.resolve(respuesta({}));
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('la tabla carga el catálogo y lo pasa al modal', async () => {
    renderConStore(<SolicitudesTable iniciales={[solicitud]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Requisitos de la solicitud 4' }));

    expect(await screen.findByRole('combobox', { name: 'Requisito del catálogo' }))
      .toHaveTextContent('Reserva');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      '/api/solicitudes/requisitos/catalogo', { cache: 'no-store' },
    ));
  });

  it('muestra quién y cuándo verificó cada requisito', () => {
    const requisitos = [{
      id: 12,
      solicitudId: 4,
      tipo: 'pago' as const,
      descripcion: 'Reserva',
      montoCentavos: 50000,
      blobUrl: null,
      verificado: true,
      verificadoPor: 'admin@gmail.com',
      verificadoEn: '2026-11-29T00:00:00.000Z',
      creadoEn: null,
    }];

    renderConStore(
      <RequisitosModal solicitud={solicitud} requisitos={requisitos} open trigger={false} />,
    );

    expect(screen.getByText(
      /Verificado por admin@gmail.com el 28\/11\/2026 21:00:00/,
    )).toBeInTheDocument();
  });

  it('muestra la fecha, el aprobador y el usuario creado en la tabla', () => {
    const aprobada = {
      ...solicitud,
      estado: 'aprobada' as const,
      aprobadaEn: '2026-11-29T00:00:00.000Z',
      aprobadaPor: 'admin@gmail.com',
      usuarioCreadoId: 42,
    };

    renderConStore(<SolicitudesTable iniciales={[aprobada]} />);

    expect(screen.getByText(
      /Aprobada el 28\/11\/2026 21:00:00 por admin@gmail.com/,
    )).toBeInTheDocument();
    expect(screen.getByText(/Usuario creado: #42/)).toBeInTheDocument();
  });

  it('agregar del catálogo conserva el monto del requisito', async () => {
    renderConStore(
      <RequisitosModal
        solicitud={solicitud}
        requisitos={[]}
        catalogo={catalogo}
        open
        trigger={false}
      />,
    );

    fireEvent.change(screen.getByRole('combobox', { name: 'Requisito del catálogo' }), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));

    await waitFor(() => {
      const llamada = fetchMock.mock.calls.find(([url, init]) =>
        String(url).endsWith('/4/requisitos') && (init as RequestInit | undefined)?.method === 'POST');
      expect(llamada).toBeDefined();
      expect(JSON.parse(String((llamada![1] as RequestInit).body))).toEqual({
        catalogoId: 1, tipo: 'pago', descripcion: 'Reserva', montoCentavos: 50000,
      });
    });
  });
});
