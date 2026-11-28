import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface InquilinoItem {
  id: number;
  dni: string;
  nombre: string;
  telefono: string | null;
  email: string | null;
  estado: 'activo' | 'inactivo';
}

export interface ContratoItem {
  id: number;
  propiedadNombre?: string;
  [clave: string]: unknown;
}

export interface DatosInquilino {
  dni: string;
  nombre: string;
  telefono?: string;
  email?: string;
  estado: 'activo' | 'inactivo';
}

interface InquilinosState {
  inquilinos: InquilinoItem[];
  contratos: ContratoItem[];
  loading: boolean;
  error: string | null;
}

const initialState: InquilinosState = {
  inquilinos: [],
  contratos: [],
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

export const listar = createAsyncThunk<InquilinoItem[], void, { rejectValue: string }>(
  'inquilinos/listar',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/inquilinos', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar los inquilinos.'));
      const data = (await res.json()) as { inquilinos: InquilinoItem[] };
      return data.inquilinos;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const crear = createAsyncThunk<void, DatosInquilino, { rejectValue: string }>(
  'inquilinos/crear',
  async (dto, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/inquilinos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo crear el inquilino.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const actualizar = createAsyncThunk<
  void, { id: number; datos: DatosInquilino }, { rejectValue: string }
>(
  'inquilinos/actualizar',
  async ({ id, datos }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/inquilinos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo actualizar el inquilino.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const eliminar = createAsyncThunk<number, number, { rejectValue: string }>(
  'inquilinos/eliminar',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/inquilinos/${id}`, { method: 'DELETE' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo eliminar el inquilino.'));
      return id;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const getContratos = createAsyncThunk<ContratoItem[], number, { rejectValue: string }>(
  'inquilinos/getContratos',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/inquilinos/${id}/contratos`, { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar los contratos.'));
      const data = (await res.json()) as { contratos: ContratoItem[] };
      return data.contratos;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

const inquilinosSlice = createSlice({
  name: 'inquilinos',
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
        state.inquilinos = action.payload;
      })
      .addCase(listar.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudieron cargar los inquilinos.';
      })
      .addCase(crear.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo crear el inquilino.';
      })
      .addCase(actualizar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo actualizar el inquilino.';
      })
      .addCase(eliminar.fulfilled, (state, action) => {
        state.inquilinos = state.inquilinos.filter((i) => i.id !== action.payload);
      })
      .addCase(eliminar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo eliminar el inquilino.';
      })
      .addCase(getContratos.fulfilled, (state, action) => {
        state.contratos = action.payload;
      })
      .addCase(getContratos.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudieron cargar los contratos.';
      });
  },
});

export const { limpiarError } = inquilinosSlice.actions;
export default inquilinosSlice.reducer;
