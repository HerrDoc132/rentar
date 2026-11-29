import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface AlertaItem {
  id: number;
  tipo: 'pago' | 'contrato' | 'propiedad';
  mensaje: string;
  detalle: string | null;
  leido: boolean;
  creadoEn: string | null;
}

interface AlertasState {
  alertas: AlertaItem[];
  cargado: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AlertasState = {
  alertas: [],
  cargado: false,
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

export const fetchAlertasThunk = createAsyncThunk<AlertaItem[], void, { rejectValue: string }>(
  'alertas/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/alertas', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar las alertas.'));
      const data = (await res.json()) as { alertas: AlertaItem[] };
      return data.alertas;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
  {
    // El badge y el panel pueden montarse juntos: una sola carga inicial.
    condition: (_, { getState }) => {
      const estado = (getState() as { alertas?: AlertasState }).alertas;
      return !!estado && !estado.loading && !estado.cargado;
    },
  },
);

export const marcarLeidaThunk = createAsyncThunk<number, number, { rejectValue: string }>(
  'alertas/marcarLeida',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/alertas/${id}/leer`, { method: 'PATCH' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo marcar la alerta como leída.'));
      return id;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const marcarTodasLeidasThunk = createAsyncThunk<void, void, { rejectValue: string }>(
  'alertas/marcarTodasLeidas',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/alertas/leer-todas', { method: 'PATCH' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron marcar todas las alertas.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

const alertasSlice = createSlice({
  name: 'alertas',
  initialState,
  reducers: {
    limpiarError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAlertasThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAlertasThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.cargado = true;
        state.alertas = action.payload;
      })
      .addCase(fetchAlertasThunk.rejected, (state, action) => {
        state.loading = false;
        state.cargado = true;
        state.error = action.payload ?? 'No se pudieron cargar las alertas.';
      })
      .addCase(marcarLeidaThunk.fulfilled, (state, action) => {
        const alerta = state.alertas.find((a) => a.id === action.payload);
        if (alerta) alerta.leido = true;
      })
      .addCase(marcarLeidaThunk.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo marcar la alerta como leída.';
      })
      .addCase(marcarTodasLeidasThunk.fulfilled, (state) => {
        state.alertas.forEach((alerta) => { alerta.leido = true; });
      })
      .addCase(marcarTodasLeidasThunk.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudieron marcar todas las alertas.';
      });
  },
});

export const { limpiarError } = alertasSlice.actions;
export default alertasSlice.reducer;
