import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderConStore, respuesta } from '@/test/helpers';
import type { RequisitoItem, SolicitudItem } from '@/features/solicitudes/solicitudesSlice';
import { RequisitosModal } from './RequisitosModal';

vi.mock('@/components/ui/dialog', async () => await import('@/test/dialog-falso'));
vi.mock('@/components/ui/checkbox', () => ({
  Checkbox: ({
    checked, onCheckedChange, disabled, id, 'aria-label': ariaLabel,
  }: {
    checked?: boolean;
    onCheckedChange?: (valor: boolean) => void;
    disabled?: boolean;
    id?: string;
    'aria-label'?: string;
  }) => (
    <input
      type="checkbox"
      id={id}
      aria-label={ariaLabel}
      checked={!!checked}
      disabled={disabled}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
    />
  ),
}));

const solicitud: SolicitudItem = {
  id: 7,
  propiedadId: 3,
  usuarioId: null,
  visitanteNombre: 'Juan Pérez',
  visitanteEmail: 'juan@test.com',
  visitanteDni: '12345678',
  estado: 'contactado',
  creadoEn: null,
  creadoEnTexto: '—',
  propiedadNombre: 'Depto Centro',
};

const pago: RequisitoItem = {
  id: 1, solicitudId: 7, tipo: 'pago', descripcion: 'Reserva', montoCentavos: 50000,
  blobUrl: null, verificado: false, verificadoPor: null, verificadoEn: null, creadoEn: null,
};
const documento: RequisitoItem = {
  id: 2, solicitudId: 7, tipo: 'documento', descripcion: 'DNI', montoCentavos: null,
  blobUrl: null, verificado: true, verificadoPor: 'admin@test.com', verificadoEn: null, creadoEn: null,
};

describe('RequisitosModal', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('muestra los requisitos y el botón Aprobar solo con email del visitante', () => {
    renderConStore(
      <RequisitosModal solicitud={solicitud} requisitos={[pago, documento]} onActualizado={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Requisitos' }));

    expect(screen.getByText('Reserva')).toBeInTheDocument();
    expect(screen.getByText('DNI')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Verificar Reserva' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Verificar DNI' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Aprobar solicitud' })).toBeEnabled();
  });

  it('muestra estado vacío y deshabilita Aprobar sin email', () => {
    renderConStore(
      <RequisitosModal
        solicitud={{ ...solicitud, visitanteEmail: null }}
        requisitos={[]}
        onActualizado={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Requisitos' }));

    expect(screen.getByText('Sin requisitos todavía.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aprobar solicitud' })).toBeDisabled();
  });

  it('marca un requisito como verificado y recarga la lista', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    fetchMock.mockResolvedValueOnce(respuesta({ requisitos: [{ ...pago, verificado: true }, documento] }));
    const onActualizado = vi.fn();
    renderConStore(
      <RequisitosModal solicitud={solicitud} requisitos={[pago, documento]} onActualizado={onActualizado} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Requisitos' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Verificar Reserva' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes/7/requisitos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requisitoId: 1, verificado: true }),
    }));
    expect(onActualizado).toHaveBeenCalled();
  });

  it('aprueba por el endpoint dedicado y muestra el error 409', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false, status: 409, json: async () => ({ error: 'Faltan requisitos.' }),
    });
    renderConStore(
      <RequisitosModal solicitud={solicitud} requisitos={[pago, documento]} onActualizado={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Requisitos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aprobar solicitud' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Faltan requisitos.');
    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes/7/aprobar', { method: 'POST' });
  });

  it('muestra el papel privado por el endpoint autorizado', () => {
    const conPapel: RequisitoItem = {
      ...documento,
      blobUrl: 'https://abc123.private.blob.vercel-storage.com/solicitudes/7/dni.pdf',
    };
    renderConStore(
      <RequisitosModal solicitud={solicitud} requisitos={[pago, conPapel]} onActualizado={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Requisitos' }));

    expect(screen.getByRole('link', { name: 'Ver papel' }))
      .toHaveAttribute('href', '/api/blob?pathname=solicitudes%2F7%2Fdni.pdf');
  });

  it('sube el papel a Blob con multipart/form-data', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ blobUrl: 'https://blob.test/dni.pdf' }));
    fetchMock.mockResolvedValueOnce(respuesta({ requisitos: [pago, documento] }));
    const archivo = new File(['x'], 'dni.pdf', { type: 'application/pdf' });
    renderConStore(
      <RequisitosModal solicitud={solicitud} requisitos={[pago, documento]} onActualizado={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Requisitos' }));
    const input = screen.getByLabelText('Subir DNI');
    fireEvent.change(input, { target: { files: [archivo] } });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      '/api/solicitudes/7/requisitos/2/archivo',
      expect.objectContaining({ method: 'POST' }),
    ));
  });
});
