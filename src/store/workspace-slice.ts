import { createSlice } from "@reduxjs/toolkit";

const workspaceSlice = createSlice({
  name: "workspace",
  initialState: { leftOpen: true, rightOpen: false },
  reducers: {
    toggleLeftSidebar(state) {
      state.leftOpen = !state.leftOpen;
    },
    toggleRightSidebar(state) {
      state.rightOpen = !state.rightOpen;
    },
  },
});

export const { toggleLeftSidebar, toggleRightSidebar } = workspaceSlice.actions;
export default workspaceSlice.reducer;
