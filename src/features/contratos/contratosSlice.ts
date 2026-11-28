import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface ContratoItem {
  id: number;
  propiedadId: number;
  inquilinoId: number;
  fechaInicio: string;
  fechaFin: string;
  montoCentavos: number;
  estado: 'activo' | 'proximo' | 'vencido' | 'finalizado';
  propiedadNombre: string;
  inquilinoNombre: string;
}

export interface HistorialItem {
  id: number;
  contratoId: number;
  campo: string;
  valorAnterior: string | null;
  valorNuevo: string | null;
  usuario: string;
  creadoEn: string | null;
}

export interface DatosContrato {
  propiedadId: number;
  inquilinoId: number;
  fechaInicio: string;
  fechaFin: string;
  monto: number;
}

interface ContratosState {
  contratos: ContratoItem[];
  historial: HistorialItem[];
  loading: boolean;
  historialLoading: boolean;
  error: string | null;
}

const initialState: ContratosState = {
  contratos: [],
  historial: [],
  loading: false,
  historialLoading: false,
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

export const listar = createAsyncThunk<ContratoItem[], void, { rejectValue: string }>(
  'contratos/listar',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/contratos', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar los contratos.'));
      const data = (await res.json()) as { contratos: ContratoItem[] };
      return data.contratos;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const crear = createAsyncThunk<void, DatosContrato, { rejectValue: string }>(
  'contratos/crear',
  async (dto, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/contratos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });
      // 409 = la propiedad ya está ocupada: el mensaje del servidor se muestra tal cual.
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo crear el contrato.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const renovar = createAsyncThunk<string, number, { rejectValue: string }>(
  'contratos/renovar',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/contratos/${id}/renovar`, { method: 'PATCH' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo renovar el contrato.'));
      const data = (await res.json()) as { nuevaFechaFin: string };
      return data.nuevaFechaFin;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const actualizarMonto = createAsyncThunk<void, {
  id: number;
  monto: number;
  nota?: string;
}, { rejectValue: string }>(
  'contratos/actualizarMonto',
  async ({ id, monto, nota }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/contratos/${id}/monto`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monto, nota }),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo actualizar el monto.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const finalizar = createAsyncThunk<void, number, { rejectValue: string }>(
  'contratos/finalizar',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/contratos/${id}/finalizar`, { method: 'PATCH' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo finalizar el contrato.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const getHistorial = createAsyncThunk<HistorialItem[], number, { rejectValue: string }>(
  'contratos/getHistorial',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/contratos/${id}/historial`, { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo cargar el historial.'));
      const data = (await res.json()) as { historial: HistorialItem[] };
      return data.historial;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

const contratosSlice = createSlice({
  name: 'contratos',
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
        state.contratos = action.payload;
      })
      .addCase(listar.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudieron cargar los contratos.';
      })
      .addCase(getHistorial.pending, (state) => {
        state.historialLoading = true;
      })
      .addCase(getHistorial.fulfilled, (state, action) => {
        state.historialLoading = false;
        state.historial = action.payload;
      })
      .addCase(getHistorial.rejected, (state, action) => {
        state.historialLoading = false;
        state.error = action.payload ?? 'No se pudo cargar el historial.';
      })
      .addCase(crear.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo crear el contrato.';
      })
      .addCase(renovar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo renovar el contrato.';
      })
      .addCase(actualizarMonto.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo actualizar el monto.';
      })
      .addCase(finalizar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo finalizar el contrato.';
      });
  },
});

export const { limpiarError } = contratosSlice.actions;
export default contratosSlice.reducer;
