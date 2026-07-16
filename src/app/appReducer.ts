import type { FingeringId, RegisterId } from "../data/fingerings";

export type AppPhase = "idle" | "loading-target" | "animating";
export type ViewMode = "focus" | "full";

export interface AppState {
  selectedFingeringId: FingeringId;
  displayedFingeringId: FingeringId;
  settledPoseId: string;
  pendingPoseId: string | null;
  previousFingeringId: FingeringId | null;
  activeRegister: RegisterId;
  phase: AppPhase;
  transitionGeneration: number;
  slowMode: boolean;
  viewMode: ViewMode;
  soundEnabled: boolean;
  replayNonce: number;
}

export type AppAction =
  | { type: "SET_ACTIVE_REGISTER"; register: RegisterId }
  | {
      type: "SELECT_FINGERING";
      fingeringId: FingeringId;
      register: RegisterId;
      poseId: string;
    }
  | { type: "TARGET_READY"; fingeringId: FingeringId; generation: number }
  | { type: "TRANSITION_SETTLED"; fingeringId: FingeringId; generation: number }
  | { type: "REPLAY" }
  | { type: "TOGGLE_SLOW_MODE" }
  | { type: "TOGGLE_VIEW_MODE" }
  | { type: "SET_VIEW_MODE"; viewMode: ViewMode }
  | { type: "SET_SOUND_ENABLED"; enabled: boolean }
  | { type: "TOGGLE_SOUND" };

export const INITIAL_STATE: Readonly<AppState> = Object.freeze({
  selectedFingeringId: "low-c4",
  displayedFingeringId: "low-c4",
  settledPoseId: "C3",
  pendingPoseId: null,
  previousFingeringId: null,
  activeRegister: "low",
  phase: "idle",
  transitionGeneration: 0,
  slowMode: false,
  viewMode: "focus",
  soundEnabled: false,
  replayNonce: 0,
});

/** 늦게 끝난 사진 decode나 벡터 준비가 최신 선택을 덮지 못하게 한다. */
export function canCommitGeneration(
  state: AppState,
  fingeringId: FingeringId,
  generation: number,
): boolean {
  return (
    state.transitionGeneration === generation &&
    state.selectedFingeringId === fingeringId &&
    state.pendingPoseId !== null
  );
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_ACTIVE_REGISTER":
      return state.activeRegister === action.register
        ? state
        : { ...state, activeRegister: action.register };

    case "SELECT_FINGERING": {
      const transitionGeneration = state.transitionGeneration + 1;

      if (action.fingeringId === state.displayedFingeringId) {
        return {
          ...state,
          selectedFingeringId: action.fingeringId,
          activeRegister: action.register,
          pendingPoseId: null,
          phase: "idle",
          transitionGeneration,
          replayNonce: state.replayNonce + 1,
        };
      }

      return {
        ...state,
        selectedFingeringId: action.fingeringId,
        activeRegister: action.register,
        pendingPoseId: action.poseId,
        phase: "loading-target",
        transitionGeneration,
      };
    }

    case "TARGET_READY":
      if (!canCommitGeneration(state, action.fingeringId, action.generation)) return state;

      return {
        ...state,
        displayedFingeringId: action.fingeringId,
        settledPoseId: state.pendingPoseId ?? state.settledPoseId,
        pendingPoseId: null,
        previousFingeringId:
          state.displayedFingeringId === action.fingeringId
            ? state.previousFingeringId
            : state.displayedFingeringId,
        phase: "animating",
      };

    case "TRANSITION_SETTLED":
      if (
        state.phase !== "animating" ||
        state.transitionGeneration !== action.generation ||
        state.selectedFingeringId !== action.fingeringId ||
        state.displayedFingeringId !== action.fingeringId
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
      return state.soundEnabled === action.enabled ? state : { ...state, soundEnabled: action.enabled };
    case "TOGGLE_SOUND":
      return { ...state, soundEnabled: !state.soundEnabled };
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}
