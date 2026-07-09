import doctorReducer, { clearDoctorError } from '../store/doctorSlice';

describe('doctorSlice Redux state actions', () => {
  const initialState = {
    list: [],
    isLoading: false,
    error: null,
  };

  test('should return initial state when passed empty action', () => {
    expect(doctorReducer(undefined, { type: '' })).toEqual({
      list: [],
      isLoading: false,
      error: null,
    });
  });

  test('should handle clearDoctorError', () => {
    const stateWithError = {
      ...initialState,
      error: 'Network connectivity failed',
    };
    const nextState = doctorReducer(stateWithError, clearDoctorError());
    expect(nextState.error).toBeNull();
  });

  test('should handle fetchDoctors.pending', () => {
    const nextState = doctorReducer(initialState, { type: 'doctors/fetchDoctors/pending' });
    expect(nextState.isLoading).toBe(true);
    expect(nextState.error).toBeNull();
  });

  test('should handle fetchDoctors.fulfilled', () => {
    const payload = [
      { id: '1', first_name: 'Sarah', last_name: 'Connor', specialty: 'Cardiology' },
      { id: '2', first_name: 'Bruce', last_name: 'Banner', specialty: 'Oncology' }
    ];
    const nextState = doctorReducer(
      { ...initialState, isLoading: true }, 
      { type: 'doctors/fetchDoctors/fulfilled', payload }
    );
    expect(nextState.isLoading).toBe(false);
    expect(nextState.list).toEqual(payload);
  });

  test('should handle createDoctor.fulfilled', () => {
    const initialList = [{ id: '1', first_name: 'Sarah', last_name: 'Connor', specialty: 'Cardiology' }];
    const newDoc = { id: '3', first_name: 'Charles', last_name: 'Xavier', specialty: 'Neurology' };
    const nextState = doctorReducer(
      { ...initialState, list: initialList },
      { type: 'doctors/createDoctor/fulfilled', payload: newDoc }
    );
    expect(nextState.list.length).toBe(2);
    expect(nextState.list[0]).toEqual(newDoc); // Added to the top
  });

  test('should handle deleteDoctor.fulfilled', () => {
    const initialList = [
      { id: '1', first_name: 'Sarah', last_name: 'Connor' },
      { id: '2', first_name: 'Bruce', last_name: 'Banner' }
    ];
    const nextState = doctorReducer(
      { ...initialState, list: initialList },
      { type: 'doctors/deleteDoctor/fulfilled', payload: '1' }
    );
    expect(nextState.list).toEqual([{ id: '2', first_name: 'Bruce', last_name: 'Banner' }]);
  });
});
