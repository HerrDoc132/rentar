import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export type Estadisticas = Record<string, number>;

interface DashboardState {
  stats: Estadisticas;
  cargado: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  stats: {},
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

export const fetchDashboardThunk = createAsyncThunk<Estadisticas, { forzar?: boolean } | void, { rejectValue: string }>(
  'dashboard/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar las estadísticas.'));
      const data = (await res.json()) as { stats: Estadisticas };
      return data.stats;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
  {
    condition: (arg, { getState }) => {
      const estado = (getState() as { dashboard?: DashboardState }).dashboard;
      if (arg && typeof arg === 'object' && arg.forzar) return true;
      return !!estado && !estado.loading && !estado.cargado;
    },
  },
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    limpiarError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.cargado = true;
        state.stats = action.payload;
      })
      .addCase(fetchDashboardThunk.rejected, (state, action) => {
        state.loading = false;
        state.cargado = true;
        state.error = action.payload ?? 'No se pudieron cargar las estadísticas.';
      });
  },
});

export const { limpiarError } = dashboardSlice.actions;
export default dashboardSlice.reducer;
