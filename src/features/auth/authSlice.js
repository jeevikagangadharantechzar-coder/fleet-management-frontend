import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import authService from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { clearToken, getToken, setToken } from '../../utils/storage';
import { disconnectSocket } from '../../services/socket';

// status: idle -> checking -> authenticated | unauthenticated
const initialState = {
  user: null,
  status: 'idle',
  loginLoading: false,
  error: null,
};

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { token, user } = await authService.login(credentials);
    setToken(token);
    return user;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, 'Login failed'));
  }
});

// Restores the session on page load when a token is stored.
export const fetchCurrentUser = createAsyncThunk('auth/me', async (_arg, { rejectWithValue }) => {
  if (!getToken()) return rejectWithValue(null);
  try {
    return await authService.me();
  } catch (err) {
    clearToken();
    return rejectWithValue(null);
  }
});

// Re-reads the user + permissions quietly (after role changes, or when the
// window regains focus) without showing the app-level loading screen.
export const refreshSession = createAsyncThunk('auth/refresh', async (_arg, { rejectWithValue }) => {
  if (!getToken()) return rejectWithValue(null);
  try {
    return await authService.me();
  } catch {
    return rejectWithValue(null);
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  await authService.logout();
  disconnectSocket();
  clearToken();
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionExpired(state) {
      clearToken();
      state.user = null;
      state.status = 'unauthenticated';
    },
    userUpdated(state, action) {
      // Profile/password responses don't carry permissions – keep the current ones.
      state.user = { ...action.payload, permissions: state.user?.permissions || [] };
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loginLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loginLoading = false;
        state.user = action.payload;
        state.status = 'authenticated';
      })
      .addCase(login.rejected, (state, action) => {
        state.loginLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.status = 'checking';
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = 'authenticated';
      })
      .addCase(refreshSession.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null;
        state.status = 'unauthenticated';
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.status = 'unauthenticated';
      });
  },
});

export const { sessionExpired, userUpdated, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
