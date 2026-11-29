import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { formatearFechaHora } from '@/lib/fechas';

export type EstadoSolicitudUI = 'nueva' | 'contactado' | 'cerrada' | 'aprobada';

export interface SolicitudItem {
  id: number;
  propiedadId: number;
  usuarioId: number | null;
  visitanteNombre: string | null;
  visitanteEmail: string | null;
  visitanteDni?: string | null;
  estado: EstadoSolicitudUI;
  aprobadaEn?: string | null;
  aprobadaPor?: string | null;
  usuarioCreadoId?: number | null;
  creadoEn: string | null;
  /** Texto calculado con zona horaria fija; seguro para SSR/hidratación. */
  creadoEnTexto: string;
  propiedadNombre: string;
}

export interface CatalogoItem {
  id: number;
  tipo: 'pago' | 'documento';
  descripcion: string;
  montoCentavos: number | null;
  activo: boolean;
}

export interface RequisitoItem {
  id: number;
  solicitudId: number;
  tipo: 'pago' | 'documento';
  descripcion: string;
  montoCentavos: number | null;
  blobUrl: string | null;
  verificado: boolean;
  verificadoPor: string | null;
  verificadoEn: string | null;
  creadoEn: string | null;
}

/** El endpoint GET ya devuelve las filas planas (solicitud + propiedadNombre). */
type FilaApi = Omit<SolicitudItem, 'creadoEnTexto'>;

interface SolicitudesState {
  solicitudes: SolicitudItem[];
  requisitos: RequisitoItem[];
  catalogo: CatalogoItem[];
  loading: boolean;
  error: string | null;
}

const initialState: SolicitudesState = {
  solicitudes: [],
  requisitos: [],
  catalogo: [],
  loading: false,
  error: null,
};

async function leerError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error ?? fallback;
  } catch {
    return fallback;
  }
}

export const listar = createAsyncThunk<SolicitudItem[], void, { rejectValue: string }>(
  'solicitudes/listar',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/solicitudes', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar las solicitudes.'));
      const data = (await res.json()) as { solicitudes: FilaApi[] };
      return data.solicitudes.map((s) => ({
        ...s,
        creadoEnTexto: formatearFechaHora(s.creadoEn),
      }));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const crear = createAsyncThunk<number, {
  propiedadId: number;
  visitanteNombre?: string | null;
  visitanteEmail?: string | null;
  visitanteDni?: string | null;
}, { rejectValue: string }>(
  'solicitudes/crear',
  async (dto, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo enviar la solicitud.'));
      const data = (await res.json()) as { id: number };
      return data.id;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

/** El selector manual del panel nunca puede escribir el estado `aprobada`. */
export const actualizarEstado = createAsyncThunk<void, {
  id: number;
  estado: 'nueva' | 'contactado' | 'cerrada';
}, { rejectValue: string }>(
  'solicitudes/actualizarEstado',
  async ({ id, estado }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/solicitudes/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo actualizar el estado.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

/** La persistencia de requisitos se habilita con el backend de SCRUM-20. */
export const verificarRequisito = createAsyncThunk<void, {
  id: number;
  requisitoId: number;
  verificado: boolean;
}, { rejectValue: string }>(
  'solicitudes/verificarRequisito',
  async ({ id, requisitoId, verificado }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/solicitudes/${id}/requisitos`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requisitoId, verificado }),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo verificar el requisito.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

/** Solo el endpoint de aprobación puede escribir `aprobada` (SCRUM-20). */
export const aprobar = createAsyncThunk<void, number, { rejectValue: string }>(
  'solicitudes/aprobar',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/solicitudes/${id}/aprobar`, { method: 'POST' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo aprobar la solicitud.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const cargarRequisitos = createAsyncThunk<RequisitoItem[], number, { rejectValue: string }>(
  'solicitudes/cargarRequisitos',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/solicitudes/${id}/requisitos`, { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar los requisitos.'));
      const data = (await res.json()) as { requisitos: RequisitoItem[] };
      return data.requisitos;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const cargarCatalogo = createAsyncThunk<CatalogoItem[], void, { rejectValue: string }>(
  'solicitudes/cargarCatalogo',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/solicitudes/requisitos/catalogo', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo cargar el catálogo de requisitos.'));
      const data = (await res.json()) as { catalogo: CatalogoItem[] };
      return data.catalogo;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const crearRequisito = createAsyncThunk<number, {
  id: number;
  dto: { tipo: 'pago' | 'documento'; descripcion: string; montoCentavos?: number | null; catalogoId?: number | null };
}, { rejectValue: string }>(
  'solicitudes/crearRequisito',
  async ({ id, dto }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/solicitudes/${id}/requisitos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo agregar el requisito.'));
      const data = (await res.json()) as { id: number };
      return data.id;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const borrarRequisito = createAsyncThunk<void, { id: number; requisitoId: number }, { rejectValue: string }>(
  'solicitudes/borrarRequisito',
  async ({ id, requisitoId }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/solicitudes/${id}/requisitos/${requisitoId}`, { method: 'DELETE' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo quitar el requisito.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const subirDocumento = createAsyncThunk<string, {
  id: number;
  requisitoId: number;
  archivo: File;
}, { rejectValue: string }>(
  'solicitudes/subirDocumento',
  async ({ id, requisitoId, archivo }, { rejectWithValue }) => {
    try {
      const body = new FormData();
      body.append('archivo', archivo);
      const res = await fetch(`/api/solicitudes/${id}/requisitos/${requisitoId}/archivo`, {
        method: 'POST',
        body,
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo subir el archivo.'));
      const data = (await res.json()) as { blobUrl: string };
      return data.blobUrl;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

const solicitudesSlice = createSlice({
  name: 'solicitudes',
  initialState,
  reducers: {
    limpiarError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listar.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listar.fulfilled, (state, action) => {
        state.loading = false;
        state.solicitudes = action.payload;
      })
      .addCase(listar.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudieron cargar las solicitudes.';
      })
      .addCase(actualizarEstado.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo actualizar el estado.';
      })
      .addCase(crear.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo enviar la solicitud.';
      })
      .addCase(verificarRequisito.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo verificar el requisito.';
      })
      .addCase(aprobar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo aprobar la solicitud.';
      })
      .addCase(cargarRequisitos.fulfilled, (state, action) => {
        state.requisitos = action.payload;
      })
      .addCase(cargarRequisitos.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudieron cargar los requisitos.';
      })
      .addCase(cargarCatalogo.fulfilled, (state, action) => {
        state.catalogo = action.payload;
      })
      .addCase(cargarCatalogo.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo cargar el catálogo de requisitos.';
      })
      .addCase(crearRequisito.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo agregar el requisito.';
      })
      .addCase(borrarRequisito.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo quitar el requisito.';
      })
      .addCase(subirDocumento.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo subir el archivo.';
      });
  },
});

export const { limpiarError } = solicitudesSlice.actions;
export default solicitudesSlice.reducer;
