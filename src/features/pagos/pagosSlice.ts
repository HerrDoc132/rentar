import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface PagoItem {
  id: number;
  contratoId: number;
  mes: string;
  montoCentavos: number;
  interesCentavos: number;
  estado: 'pagado' | 'pendiente' | 'atrasado';
  fechaPago: string | null;
  propiedadNombre?: string;
  inquilinoNombre?: string;
  montoContratoCentavos?: number;
}

export interface DatosPago {
  contratoId: number;
  mes: string;
  monto: number;
  interes?: number;
  fechaPago?: string;
}

interface PagosState {
  pagos: PagoItem[];
  loading: boolean;
  error: string | null;
}

const initialState: PagosState = {
  pagos: [],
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

export const listar = createAsyncThunk<PagoItem[], void, { rejectValue: string }>(
  'pagos/listar',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/pagos', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar los pagos.'));
      const data = (await res.json()) as { pagos: PagoItem[] };
      return data.pagos;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const registrar = createAsyncThunk<void, DatosPago, { rejectValue: string }>(
  'pagos/registrar',
  async (dto, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/pagos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo registrar el pago.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const cobrar = createAsyncThunk<number, number, { rejectValue: string }>(
  'pagos/cobrar',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/pagos/${id}/cobrar`, { method: 'PATCH' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo cobrar el pago.'));
      return id;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

const pagosSlice = createSlice({
  name: 'pagos',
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
        state.pagos = action.payload;
      })
      .addCase(listar.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudieron cargar los pagos.';
      })
      .addCase(registrar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo registrar el pago.';
      })
      .addCase(cobrar.fulfilled, (state, action) => {
        const pago = state.pagos.find((p) => p.id === action.payload);
        if (pago) pago.estado = 'pagado';
      })
      .addCase(cobrar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo cobrar el pago.';
      });
  },
});

export const { limpiarError } = pagosSlice.actions;
export default pagosSlice.reducer;
