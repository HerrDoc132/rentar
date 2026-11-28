import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface PropietarioItem {
  id: number;
  nombre: string;
  dni: string;
  telefono: string | null;
  email: string | null;
  creadoEn?: string | Date | null;
}

export interface PropiedadAsociada {
  id: number;
  nombre: string;
}

export interface DatosPropietario {
  nombre: string;
  dni: string;
  telefono?: string;
  email?: string;
}

interface PropietariosState {
  propietarios: PropietarioItem[];
  propiedadesAsociadas: PropiedadAsociada[];
  loading: boolean;
  error: string | null;
}

const initialState: PropietariosState = {
  propietarios: [],
  propiedadesAsociadas: [],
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

export const listar = createAsyncThunk<PropietarioItem[], void, { rejectValue: string }>(
  'propietarios/listar',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/propietarios', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar los propietarios.'));
      const data = (await res.json()) as { propietarios: PropietarioItem[] };
      return data.propietarios;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const crear = createAsyncThunk<void, DatosPropietario, { rejectValue: string }>(
  'propietarios/crear',
  async (dto, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/propietarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo crear el propietario.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const actualizar = createAsyncThunk<
  void, { id: number; datos: DatosPropietario }, { rejectValue: string }
>(
  'propietarios/actualizar',
  async ({ id, datos }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/propietarios/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo actualizar el propietario.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const eliminar = createAsyncThunk<number, number, { rejectValue: string }>(
  'propietarios/eliminar',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/propietarios/${id}`, { method: 'DELETE' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo eliminar el propietario.'));
      return id;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const getPropiedades = createAsyncThunk<PropiedadAsociada[], number, { rejectValue: string }>(
  'propietarios/getPropiedades',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/propietarios/${id}/propiedades`, { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar las propiedades.'));
      const data = (await res.json()) as { propiedades: PropiedadAsociada[] };
      return data.propiedades;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

const propietariosSlice = createSlice({
  name: 'propietarios',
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
        state.propietarios = action.payload;
      })
      .addCase(listar.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudieron cargar los propietarios.';
      })
      .addCase(crear.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo crear el propietario.';
      })
      .addCase(actualizar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo actualizar el propietario.';
      })
      .addCase(eliminar.fulfilled, (state, action) => {
        state.propietarios = state.propietarios.filter((p) => p.id !== action.payload);
      })
      .addCase(eliminar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo eliminar el propietario.';
      })
      .addCase(getPropiedades.fulfilled, (state, action) => {
        state.propiedadesAsociadas = action.payload;
      })
      .addCase(getPropiedades.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudieron cargar las propiedades.';
      });
  },
});

export const { limpiarError } = propietariosSlice.actions;
export default propietariosSlice.reducer;
