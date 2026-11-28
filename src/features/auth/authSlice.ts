import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { UsuarioPublico } from '@/db/schema';

export interface AuthState {
  usuario: UsuarioPublico | null;
  loading: boolean;
  error: string | null;
  initialized: boolean;
}

const initialState: AuthState = {
  usuario: null,
  loading: false,
  error: null,
  initialized: false,
};

interface CredencialesLogin {
  email: string;
  password: string;
}

interface DatosRegistro {
  nombre: string;
  email: string;
  password: string;
}

interface RespuestaAuth {
  usuario: UsuarioPublico;
}

async function leerError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error ?? fallback;
  } catch {
    return fallback;
  }
}

export const login = createAsyncThunk<UsuarioPublico, CredencialesLogin, { rejectValue: string }>(
  'auth/login',
  async (credenciales, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credenciales),
      });
      if (!res.ok) {
        return rejectWithValue(await leerError(res, 'No se pudo iniciar sesión.'));
      }
      const data = (await res.json()) as RespuestaAuth;
      return data.usuario;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const registro = createAsyncThunk<UsuarioPublico, DatosRegistro, { rejectValue: string }>(
  'auth/registro',
  async (datos, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/auth/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      if (!res.ok) {
        return rejectWithValue(await leerError(res, 'No se pudo crear la cuenta.'));
      }
      const data = (await res.json()) as RespuestaAuth;
      return data.usuario;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const logout = createAsyncThunk<void, void, { rejectValue: string }>(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) {
        return rejectWithValue(await leerError(res, 'No se pudo cerrar la sesión.'));
      }
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const me = createAsyncThunk<UsuarioPublico | null, void, { rejectValue: string }>(
  'auth/me',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.status === 401 || res.status === 403) {
        return null;
      }
      if (!res.ok) {
        return rejectWithValue(await leerError(res, 'No se pudo verificar la sesión.'));
      }
      const data = (await res.json()) as { usuario: UsuarioPublico };
      return data.usuario;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

interface DatosRestablecer {
  token: string;
  password: string;
}

/** El mensaje de éxito es uniforme: el estado no guarda el email solicitado. */
export const recuperarPassword = createAsyncThunk<string, string, { rejectValue: string }>(
  'auth/recuperar',
  async (email, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/auth/recuperar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        return rejectWithValue(await leerError(res, 'No se pudo enviar el link.'));
      }
      const data = (await res.json()) as { mensaje?: string };
      return data.mensaje ?? 'Si la cuenta existe, enviamos un link para recuperar la contraseña.';
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const restablecerPassword = createAsyncThunk<UsuarioPublico, DatosRestablecer, { rejectValue: string }>(
  'auth/restablecer',
  async (datos, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/auth/restablecer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      if (!res.ok) {
        return rejectWithValue(await leerError(res, 'El link no es válido o venció.'));
      }
      const data = (await res.json()) as RespuestaAuth;
      return data.usuario;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const cambiarPasswordTemporal = createAsyncThunk<UsuarioPublico, DatosRestablecer, { rejectValue: string }>(
  'auth/cambiarPasswordTemporal',
  async (datos, { rejectWithValue }) => {
    try {
      const res = await fetch('/api/auth/cambiar-contraseña', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      if (!res.ok) {
        return rejectWithValue(await leerError(res, 'No se pudo cambiar la contraseña.'));
      }
      const data = (await res.json()) as RespuestaAuth;
      return data.usuario;
    } catch {
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    limpiarError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.usuario = action.payload;
        state.initialized = true;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudo iniciar sesión.';
      })
      .addCase(registro.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registro.fulfilled, (state, action) => {
        state.loading = false;
        state.usuario = action.payload;
        state.initialized = true;
      })
      .addCase(registro.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudo crear la cuenta.';
      })
      .addCase(logout.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(logout.fulfilled, (state) => {
        state.loading = false;
        state.usuario = null;
        state.initialized = true;
      })
      .addCase(logout.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudo cerrar la sesión.';
      })
      .addCase(me.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(me.fulfilled, (state, action) => {
        state.loading = false;
        state.usuario = action.payload;
        state.initialized = true;
      })
      .addCase(me.rejected, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.error = action.payload ?? 'No se pudo verificar la sesión.';
      })
      .addCase(recuperarPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(recuperarPassword.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(recuperarPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudo enviar el link.';
      })
      .addCase(restablecerPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(restablecerPassword.fulfilled, (state, action) => {
        state.loading = false;
        state.usuario = action.payload;
        state.initialized = true;
      })
      .addCase(restablecerPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'El link no es válido o venció.';
      })
      .addCase(cambiarPasswordTemporal.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(cambiarPasswordTemporal.fulfilled, (state, action) => {
        state.loading = false;
        state.usuario = action.payload;
        state.initialized = true;
      })
      .addCase(cambiarPasswordTemporal.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'No se pudo cambiar la contraseña.';
      });
  },
});

export const { limpiarError } = authSlice.actions;
export default authSlice.reducer;
