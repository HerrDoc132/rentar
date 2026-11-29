import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formatearFechaHora } from '@/lib/fechas';
import { renderConStore, respuesta, respuestaError } from '@/test/helpers';
import { SolicitudesTable } from './SolicitudesTable';

const fila = {
  id: 7,
  propiedadId: 3,
  usuarioId: null,
  visitanteNombre: 'Juan Pérez',
  visitanteEmail: 'juan@test.com',
  estado: 'nueva' as const,
  creadoEn: '2026-11-28T12:00:00.000Z',
  propiedadNombre: 'Depto Centro',
};

const inicial = { ...fila, creadoEnTexto: formatearFechaHora(fila.creadoEn) };

describe('SolicitudesTable', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/solicitudes/requisitos/catalogo') return respuesta({ catalogo: [] });
      return undefined;
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  it('muestra propiedad, visitante, email, estado y fecha', () => {
    renderConStore(<SolicitudesTable iniciales={[inicial]} />);

    expect(screen.getByText('Depto Centro')).toBeInTheDocument();
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('juan@test.com')).toBeInTheDocument();
    expect(screen.getByText(inicial.creadoEnTexto)).toBeInTheDocument();
    expect(screen.getByLabelText('Estado de la solicitud 7')).toHaveValue('nueva');
    expect(screen.queryByRole('option', { name: 'aprobada' })).not.toBeInTheDocument();
  });

  it('conserva todas las columnas al cambiar el estado (regresión PR #5)', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/solicitudes/requisitos/catalogo') return respuesta({ catalogo: [] });
      if (init?.method === 'PATCH') return respuesta({ ok: true });
      if (url === '/api/solicitudes') {
        return respuesta({ solicitudes: [{ ...fila, estado: 'contactado' }] });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });

    renderConStore(<SolicitudesTable iniciales={[inicial]} />);
    fireEvent.change(screen.getByLabelText('Estado de la solicitud 7'), {
      target: { value: 'contactado' },
    });

    await waitFor(() => {
      expect(screen.getByLabelText('Estado de la solicitud 7')).toHaveValue('contactado');
    });
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('juan@test.com')).toBeInTheDocument();
    expect(screen.getByText('Depto Centro')).toBeInTheDocument();
    expect(screen.getByText(inicial.creadoEnTexto)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes/7', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: 'contactado' }),
    });
  });

  it('mantiene las filas y muestra el error si el PATCH falla', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/solicitudes/requisitos/catalogo') return respuesta({ catalogo: [] });
      if (init?.method === 'PATCH') return respuestaError('Estado no permitido.', 400);
      throw new Error(`fetch inesperado: ${url}`);
    });

    renderConStore(<SolicitudesTable iniciales={[inicial]} />);
    fireEvent.change(screen.getByLabelText('Estado de la solicitud 7'), {
      target: { value: 'cerrada' },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('Estado no permitido.');
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('juan@test.com')).toBeInTheDocument();
  });

  it('muestra el estado aprobada como badge y sin selector', () => {
    renderConStore(<SolicitudesTable iniciales={[
      { ...inicial, estado: 'aprobada' },
    ]} />);

    expect(screen.getByText('aprobada')).toBeInTheDocument();
    expect(screen.queryByLabelText('Estado de la solicitud 7')).not.toBeInTheDocument();
  });

  it('muestra un mensaje cuando no hay solicitudes', () => {
    renderConStore(<SolicitudesTable iniciales={[]} />);
    expect(screen.getByText('Sin solicitudes.')).toBeInTheDocument();
  });

  it('abre el panel de requisitos de la solicitud desde la fila', () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url === '/api/solicitudes/requisitos/catalogo') return respuesta({ catalogo: [] });
      return respuesta({ requisitos: [] });
    });
    renderConStore(<SolicitudesTable iniciales={[inicial]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Requisitos de la solicitud 7' }));

    expect(screen.getByText('Requisitos de la solicitud #7')).toBeInTheDocument();
    expect(screen.getByText('Sin requisitos todavía.')).toBeInTheDocument();
  });
});

vi.mock('@/components/ui/dialog', async () => await import('@/test/dialog-falso'));

vi.mock('@/components/ui/select', async () => await import('@/test/select-falso'));
