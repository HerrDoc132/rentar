import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export type Rol = 'admin' | 'propietario' | 'vendedor' | 'inquilino' | 'pendiente';

export interface UsuarioItem {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  propietarioId: number | null;
  inquilinoId: number | null;
  activo: boolean;
  creadoEn?: string | Date | null;
  ultimoAcceso?: string | Date | null;
}

export interface DatosUsuario {
  rol?: Rol;
  propietarioId?: number | null;
  inquilinoId?: number | null;
  activo?: boolean;
}

interface UsuariosState {
  usuarios: UsuarioItem[];
  loading: boolean;
  error: string | null;
}

const initialState: UsuariosState = {
  usuarios: [],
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

export const listar = createAsyncThunk<UsuarioItem[], void, { rejectValue: string }>(
  'usuarios/listar',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/usuarios', { cache: 'no-store' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudieron cargar los usuarios.'));
      const data = (await res.json()) as { usuarios: UsuarioItem[] };
      return data.usuarios;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const actualizar = createAsyncThunk<
  UsuarioItem, { id: number; datos: DatosUsuario }, { rejectValue: string }
>(
  'usuarios/actualizar',
  async ({ id, datos }, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/usuarios/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo actualizar el usuario.'));
      const data = (await res.json()) as { usuario: UsuarioItem };
      return data.usuario;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const eliminar = createAsyncThunk<number, number, { rejectValue: string }>(
  'usuarios/eliminar',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`/api/usuarios/${id}`, { method: 'DELETE' });
      if (!res.ok) return rejectWithValue(await leerError(res, 'No se pudo eliminar el usuario.'));
      return id;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

const usuariosSlice = createSlice({
  name: 'usuarios',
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
        state.usuarios = action.payload;
      })
      .addCase(listar.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudieron cargar los usuarios.';
      })
      .addCase(actualizar.fulfilled, (state, action) => {
        const indice = state.usuarios.findIndex((u) => u.id === action.payload.id);
        if (indice >= 0) state.usuarios[indice] = action.payload;
      })
      .addCase(actualizar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo actualizar el usuario.';
      })
      .addCase(eliminar.fulfilled, (state, action) => {
        state.usuarios = state.usuarios.filter((u) => u.id !== action.payload);
      })
      .addCase(eliminar.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo eliminar el usuario.';
      });
  },
});

export const { limpiarError } = usuariosSlice.actions;
export default usuariosSlice.reducer;
