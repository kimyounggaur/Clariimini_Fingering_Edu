import type { NoteId } from "../data/fingerings";

export type AppPhase = "idle" | "loading-target" | "animating";
export type ViewMode = "focus" | "full";

export interface AppState {
  selectedNoteId: NoteId;
  displayedNoteId: NoteId;
  settledPoseId: NoteId;
  pendingPoseId: NoteId | null;
  previousNoteId: NoteId | null;
  phase: AppPhase;
  transitionGeneration: number;
  slowMode: boolean;
  viewMode: ViewMode;
  soundEnabled: boolean;
  replayNonce: number;
}

export type AppAction =
  | { type: "SELECT_NOTE"; noteId: NoteId }
  | { type: "TARGET_READY"; noteId: NoteId; generation: number }
  | { type: "TRANSITION_SETTLED"; noteId: NoteId; generation: number }
  | { type: "REPLAY" }
  | { type: "TOGGLE_SLOW_MODE" }
  | { type: "TOGGLE_VIEW_MODE" }
  | { type: "SET_VIEW_MODE"; viewMode: ViewMode }
  | { type: "SET_SOUND_ENABLED"; enabled: boolean }
  | { type: "TOGGLE_SOUND" };

export const INITIAL_STATE: Readonly<AppState> = Object.freeze({
  selectedNoteId: "C3",
  displayedNoteId: "C3",
  settledPoseId: "C3",
  pendingPoseId: null,
  previousNoteId: null,
  phase: "idle",
  transitionGeneration: 0,
  slowMode: false,
  viewMode: "focus",
  soundEnabled: false,
  replayNonce: 0,
});

/** 늦게 끝난 이미지 decode가 최신 선택을 덮어쓰지 못하게 하는 공통 게이트. */
export function canCommitGeneration(
  state: AppState,
  noteId: NoteId,
  generation: number,
): boolean {
  return (
    state.transitionGeneration === generation &&
    state.selectedNoteId === noteId &&
    state.pendingPoseId === noteId
  );
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SELECT_NOTE": {
      const transitionGeneration = state.transitionGeneration + 1;

      if (action.noteId === state.displayedNoteId) {
        return {
          ...state,
          selectedNoteId: action.noteId,
          pendingPoseId: null,
          phase: "idle",
          transitionGeneration,
          replayNonce: state.replayNonce + 1,
        };
      }

      return {
        ...state,
        selectedNoteId: action.noteId,
        pendingPoseId: action.noteId,
        phase: "loading-target",
        transitionGeneration,
      };
    }

    case "TARGET_READY":
      if (!canCommitGeneration(state, action.noteId, action.generation)) {
        return state;
      }

      return {
        ...state,
        displayedNoteId: action.noteId,
        settledPoseId: action.noteId,
        pendingPoseId: null,
        previousNoteId:
          state.displayedNoteId === action.noteId ? state.previousNoteId : state.displayedNoteId,
        phase: "animating",
      };

    case "TRANSITION_SETTLED":
      if (
        state.phase !== "animating" ||
        state.transitionGeneration !== action.generation ||
        state.selectedNoteId !== action.noteId ||
        state.displayedNoteId !== action.noteId
      ) {
        return state;
      }

      return { ...state, phase: "idle" };

    case "REPLAY":
      return { ...state, replayNonce: state.replayNonce + 1 };

    case "TOGGLE_SLOW_MODE":
      return { ...state, slowMode: !state.slowMode };

    case "TOGGLE_VIEW_MODE":
      return { ...state, viewMode: state.viewMode === "focus" ? "full" : "focus" };

    case "SET_VIEW_MODE":
      return state.viewMode === action.viewMode ? state : { ...state, viewMode: action.viewMode };

    case "SET_SOUND_ENABLED":
      return state.soundEnabled === action.enabled
        ? state
        : { ...state, soundEnabled: action.enabled };

    case "TOGGLE_SOUND":
      return { ...state, soundEnabled: !state.soundEnabled };

    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}
