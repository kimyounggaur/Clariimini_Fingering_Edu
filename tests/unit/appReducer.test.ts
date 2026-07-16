import { describe, expect, it } from "vitest";

import {
  INITIAL_STATE,
  appReducer,
  canCommitGeneration,
  type AppState,
} from "../../src/app/appReducer";

function reduce(state: AppState, ...actions: Parameters<typeof appReducer>[1][]): AppState {
  return actions.reduce(appReducer, state);
}

describe("appReducer", () => {
  it("C3를 완전히 동기화된 초기 자세로 시작한다", () => {
    expect(INITIAL_STATE).toEqual({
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
  });

  it("목표가 준비될 때까지 기존 카드·SVG·pose를 유지한다", () => {
    const selected = appReducer(INITIAL_STATE, { type: "SELECT_NOTE", noteId: "E3" });

    expect(selected).toMatchObject({
      selectedNoteId: "E3",
      displayedNoteId: "C3",
      settledPoseId: "C3",
      pendingPoseId: "E3",
      phase: "loading-target",
      transitionGeneration: 1,
    });
    expect(canCommitGeneration(selected, "E3", 1)).toBe(true);
    expect(canCommitGeneration(selected, "D3", 1)).toBe(false);
    expect(canCommitGeneration(selected, "E3", 0)).toBe(false);
  });

  it("최신 decode만 표시 상태로 원자적으로 commit한다", () => {
    const e3Request = appReducer(INITIAL_STATE, { type: "SELECT_NOTE", noteId: "E3" });
    const c4Request = appReducer(e3Request, { type: "SELECT_NOTE", noteId: "C4" });

    const staleResult = appReducer(c4Request, {
      type: "TARGET_READY",
      noteId: "E3",
      generation: 1,
    });
    expect(staleResult).toBe(c4Request);

    const committed = appReducer(c4Request, {
      type: "TARGET_READY",
      noteId: "C4",
      generation: 2,
    });
    expect(committed).toMatchObject({
      selectedNoteId: "C4",
      displayedNoteId: "C4",
      settledPoseId: "C4",
      pendingPoseId: null,
      previousNoteId: "C3",
      phase: "animating",
      transitionGeneration: 2,
    });

    expect(
      appReducer(committed, { type: "TRANSITION_SETTLED", noteId: "E3", generation: 1 }),
    ).toBe(committed);
    expect(
      appReducer(committed, { type: "TRANSITION_SETTLED", noteId: "C4", generation: 2 }),
    ).toMatchObject({ phase: "idle" });
  });

  it("현재 표시 음을 다시 고르면 pending을 취소하고 replay nonce를 올린다", () => {
    const pending = appReducer(INITIAL_STATE, { type: "SELECT_NOTE", noteId: "G3" });
    const replayed = appReducer(pending, { type: "SELECT_NOTE", noteId: "C3" });

    expect(replayed).toMatchObject({
      selectedNoteId: "C3",
      displayedNoteId: "C3",
      pendingPoseId: null,
      phase: "idle",
      transitionGeneration: 2,
      replayNonce: 1,
    });
  });

  it("보조 제어를 다른 전환 상태와 독립적으로 갱신한다", () => {
    const state = reduce(
      INITIAL_STATE,
      { type: "REPLAY" },
      { type: "TOGGLE_SLOW_MODE" },
      { type: "TOGGLE_VIEW_MODE" },
      { type: "SET_VIEW_MODE", viewMode: "focus" },
      { type: "SET_SOUND_ENABLED", enabled: true },
      { type: "TOGGLE_SOUND" },
    );

    expect(state).toMatchObject({
      replayNonce: 1,
      slowMode: true,
      viewMode: "focus",
      soundEnabled: false,
    });
  });
});
