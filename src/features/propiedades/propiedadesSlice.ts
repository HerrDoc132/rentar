import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface PropiedadItem {
  id: number;
  nombre: string;
  direccion: string;
  tipo: string;
  precioCentavos: number;
  estado: string;
  habitaciones: number;
  banos: number;
  garage: boolean;
  propietarioId: number;
  propietarioNombre?: string;
  imagenSeed: string | null;
  imagenUrl: string | null;
  creadoEn: string | Date | null;
}

export interface FiltrosPropiedades {
  q?: string;
  tipo?: string;
  estado?: string;
  precioMin?: number;
  precioMax?: number;
  habitaciones?: number;
  banos?: number;
  garage?: boolean;
  page?: number;
  limit?: number;
}

interface PropiedadesState {
  propiedades: PropiedadItem[];
  actual: PropiedadItem | null;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
}

const initialState: PropiedadesState = {
  propiedades: [],
  actual: null,
  total: 0,
  page: 1,
  limit: 12,
  totalPages: 0,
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

function queryPropiedades(filtros: FiltrosPropiedades): string {
  const parametros = new URLSearchParams();
  const campos: Array<[string, string | number | boolean | undefined]> = [
    ['q', filtros.q?.trim()],
    ['tipo', filtros.tipo],
    ['estado', filtros.estado],
    ['precioMin', filtros.precioMin],
    ['precioMax', filtros.precioMax],
    ['habitaciones', filtros.habitaciones],
    ['banos', filtros.banos],
    ['garage', filtros.garage ? 'true' : undefined],
    ['page', filtros.page ?? 1],
    ['limit', filtros.limit ?? 12],
  ];
  for (const [clave, valor] of campos) {
    if (valor !== undefined && valor !== '') parametros.set(clave, String(valor));
  }
  return parametros.toString();
}

export const listar = createAsyncThunk<
  { propiedades: PropiedadItem[]; total: number; page: number; limit: number; totalPages: number },
  FiltrosPropiedades,
  { rejectValue: string }
>('propiedades/listar', async (filtros, { rejectWithValue }) => {
  try {
    const res = await fetch(`/api/propiedades?${queryPropiedades(filtros)}`, { cache: 'no-store' });
    if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar las propiedades.'));
    return (await res.json()) as {
      propiedades: PropiedadItem[]; total: number; page: number; limit: number; totalPages: number;
    };
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor.');
  }
});

export const obtenerDetalle = createAsyncThunk<PropiedadItem, number, { rejectValue: string }>(
  'propiedades/obtenerDetalle',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/propiedades/${id}`, { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo cargar la propiedad.'));
      const data = (await res.json()) as { propiedad: PropiedadItem };
      return data.propiedad;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const crear = createAsyncThunk<void, FormData, { rejectValue: string }>(
  'propiedades/crear',
  async (datos, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/propiedades', { method: 'POST', body: datos });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo crear la propiedad.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const actualizar = createAsyncThunk<void, { id: number; datos: FormData }, { rejectValue: string }>(
  'propiedades/actualizar',
  async ({ id, datos }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/propiedades/${id}`, { method: 'PUT', body: datos });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo actualizar la propiedad.'));
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const eliminar = createAsyncThunk<number, number, { rejectValue: string }>(
  'propiedades/eliminar',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/propiedades/${id}`, { method: 'DELETE' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo eliminar la propiedad.'));
      return id;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

const propiedadesSlice = createSlice({
  name: 'propiedades',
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
        state.propiedades = action.payload.propiedades;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.limit = action.payload.limit;
        state.totalPages = action.payload.totalPages;
      })
      .addCase(listar.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudieron cargar las propiedades.';
      })
      .addCase(obtenerDetalle.fulfilled, (state, action) => {
        state.actual = action.payload;
      })
      .addCase(obtenerDetalle.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo cargar la propiedad.';
      })
      .addCase(crear.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo crear la propiedad.';
      })
      .addCase(actualizar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo actualizar la propiedad.';
      })
      .addCase(eliminar.fulfilled, (state, action) => {
        state.propiedades = state.propiedades.filter((p) => p.id !== action.payload);
        if (state.actual?.id === action.payload) state.actual = null;
      })
      .addCase(eliminar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo eliminar la propiedad.';
      });
  },
});

export const { limpiarError } = propiedadesSlice.actions;
export default propiedadesSlice.reducer;
