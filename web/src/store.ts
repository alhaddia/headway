import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';

type ReplayState = {
  time: number;
  routeId: string;
};

const replay = createSlice({
  name: 'replay',
  initialState: { time: 1733500800, routeId: '4' } satisfies ReplayState,
  reducers: {
    setTime(state, action: PayloadAction<number>) {
      state.time = action.payload;
    },
    setRoute(state, action: PayloadAction<string>) {
      state.routeId = action.payload;
    }
  }
});

export const { setTime, setRoute } = replay.actions;

export const store = configureStore({ reducer: { replay: replay.reducer } });

export type RootState = ReturnType<typeof store.getState>;
