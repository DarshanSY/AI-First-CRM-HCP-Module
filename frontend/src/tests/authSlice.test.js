import authReducer, { logoutUser, toggleThemeMode, clearError } from '../store/authSlice';

describe('authSlice Redux state actions', () => {
  const initialState = {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    themeMode: 'dark',
    isLoading: false,
    error: null,
  };

  test('should return initial state when passed empty action', () => {
    expect(authReducer(undefined, { type: '' })).toEqual({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      themeMode: 'dark',
      isLoading: false,
      error: null,
    });
  });

  test('should handle logoutUser', () => {
    const populatedState = {
      ...initialState,
      user: { email: 'rep@hcp.com', full_name: 'Rep' },
      accessToken: 'dummy-token',
      isAuthenticated: true,
    };
    const nextState = authReducer(populatedState, logoutUser());
    expect(nextState.user).toBeNull();
    expect(nextState.accessToken).toBeNull();
    expect(nextState.isAuthenticated).toBe(false);
  });

  test('should handle toggleThemeMode', () => {
    const nextState = authReducer(initialState, toggleThemeMode());
    expect(nextState.themeMode).toBe('light');
    
    const backToDark = authReducer(nextState, toggleThemeMode());
    expect(backToDark.themeMode).toBe('dark');
  });

  test('should handle clearError', () => {
    const stateWithError = {
      ...initialState,
      error: 'Some login failure message',
    };
    const nextState = authReducer(stateWithError, clearError());
    expect(nextState.error).toBeNull();
  });
});
