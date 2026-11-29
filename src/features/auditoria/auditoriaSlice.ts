import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface AuditoriaItem {
  id: number;
  usuario: string;
  accion: string;
  creadoEn: string | null;
}

interface AuditoriaState {
  auditoria: AuditoriaItem[];
  cargado: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuditoriaState = {
  auditoria: [],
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

export const fetchAuditoriaThunk = createAsyncThunk<AuditoriaItem[], { forzar?: boolean } | void, { rejectValue: string }>(
  'auditoria/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/auditoria', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo cargar la auditoría.'));
      const data = (await res.json()) as { auditoria: AuditoriaItem[] };
      return data.auditoria;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
  {
    condition: (arg, { getState }) => {
      const estado = (getState() as { auditoria?: AuditoriaState }).auditoria;
      if (arg && typeof arg === 'object' && arg.forzar) return true;
      return !!estado && !estado.loading && !estado.cargado;
    },
  },
);

const auditoriaSlice = createSlice({
  name: 'auditoria',
  initialState,
  reducers: {
    limpiarError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAuditoriaThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAuditoriaThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.cargado = true;
        state.auditoria = action.payload;
      })
      .addCase(fetchAuditoriaThunk.rejected, (state, action) => {
        state.loading = false;
        state.cargado = true;
        state.error = action.payload ?? 'No se pudo cargar la auditoría.';
      });
  },
});

export const { limpiarError } = auditoriaSlice.actions;
export default auditoriaSlice.reducer;
