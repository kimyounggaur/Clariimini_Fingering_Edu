import { describe, expect, it } from "vitest";

import {
  INITIAL_STATE,
  appReducer,
  canCommitGeneration,
  type AppAction,
  type AppState,
} from "../../src/app/appReducer";
import type { FingeringId } from "../../src/data/fingerings";
import {
  FINGERINGS,
  getFingeringById,
  getPitchForFingering,
} from "../../src/data/noteCatalog";

function poseKey(fingeringId: FingeringId): string {
  const fingering = getFingeringById(fingeringId);
  return fingering.poseId ?? `vector:${fingering.id}`;
}

function selectAction(fingeringId: FingeringId): AppAction {
  const fingering = getFingeringById(fingeringId);
  return {
    type: "SELECT_FINGERING",
    fingeringId,
    register: fingering.register,
    poseId: poseKey(fingeringId),
  };
}

function reduce(state: AppState, ...actions: AppAction[]): AppState {
  return actions.reduce(appReducer, state);
}

function ready(state: AppState, fingeringId: FingeringId): AppState {
  return appReducer(state, {
    type: "TARGET_READY",
    fingeringId,
    generation: state.transitionGeneration,
  });
}

describe("확장 appReducer", () => {
  it("low C4 사진 자세로 완전히 동기화된 초기 상태를 시작한다", () => {
    expect(INITIAL_STATE).toEqual({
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
  });

  it("사진과 vector 목표 모두 준비될 때까지 기존 표시를 유지한 뒤 원자적으로 commit한다", () => {
    const photoRequest = appReducer(INITIAL_STATE, selectAction("low-d4"));
    expect(photoRequest).toMatchObject({
      selectedFingeringId: "low-d4",
      displayedFingeringId: "low-c4",
      pendingPoseId: "D3",
      activeRegister: "low",
      phase: "loading-target",
      transitionGeneration: 1,
    });

    const photoReady = ready(photoRequest, "low-d4");
    expect(photoReady).toMatchObject({
      displayedFingeringId: "low-d4",
      settledPoseId: "D3",
      previousFingeringId: "low-c4",
      pendingPoseId: null,
      phase: "animating",
    });

    const vectorRequest = appReducer(photoReady, selectAction("high-c5-express-v1"));
    expect(vectorRequest).toMatchObject({
      selectedFingeringId: "high-c5-express-v1",
      displayedFingeringId: "low-d4",
      pendingPoseId: "vector:high-c5-express-v1",
      activeRegister: "high",
      phase: "loading-target",
      transitionGeneration: 2,
    });

    const vectorReady = ready(vectorRequest, "high-c5-express-v1");
    expect(vectorReady).toMatchObject({
      displayedFingeringId: "high-c5-express-v1",
      settledPoseId: "vector:high-c5-express-v1",
      previousFingeringId: "low-d4",
      pendingPoseId: null,
      phase: "animating",
    });
  });

  it("같은 C5 pitch의 다른 low/high 및 high variant를 별도 운지로 전환한다", () => {
    const lowC5Request = appReducer(INITIAL_STATE, selectAction("low-c5-default"));
    const lowC5Ready = ready(lowC5Request, "low-c5-default");
    const highC5Request = appReducer(lowC5Ready, selectAction("high-c5-express-v1"));
    const highC5Ready = ready(highC5Request, "high-c5-express-v1");
    const alternateRequest = appReducer(highC5Ready, selectAction("high-c5-express-v2"));
    const alternateReady = ready(alternateRequest, "high-c5-express-v2");

    expect(getPitchForFingering("low-c5-default")).toBe(
      getPitchForFingering("high-c5-express-v1"),
    );
    expect(getPitchForFingering("high-c5-express-v1")).toBe(
      getPitchForFingering("high-c5-express-v2"),
    );
    expect(alternateReady).toMatchObject({
      selectedFingeringId: "high-c5-express-v2",
      displayedFingeringId: "high-c5-express-v2",
      previousFingeringId: "high-c5-express-v1",
      activeRegister: "high",
      settledPoseId: "vector:high-c5-express-v2",
    });
  });

  it("늦게 끝난 사진 decode와 vector 준비 결과를 모두 무시한다", () => {
    const photoRequest = appReducer(INITIAL_STATE, selectAction("low-e4"));
    const vectorRequest = appReducer(photoRequest, selectAction("chromatic-fs4-v1"));

    expect(canCommitGeneration(vectorRequest, "low-e4", 1)).toBe(false);
    expect(canCommitGeneration(vectorRequest, "chromatic-fs4-v1", 2)).toBe(true);

    const stalePhoto = appReducer(photoRequest, selectAction("chromatic-fs4-v1"));
    const ignoredPhoto = appReducer(stalePhoto, {
      type: "TARGET_READY",
      fingeringId: "low-e4",
      generation: 1,
    });
    expect(ignoredPhoto).toBe(stalePhoto);

    const vectorReady = ready(ignoredPhoto, "chromatic-fs4-v1");
    const staleSettled = appReducer(vectorReady, {
      type: "TRANSITION_SETTLED",
      fingeringId: "low-e4",
      generation: 1,
    });
    expect(staleSettled).toBe(vectorReady);
  });

  it("현재 운지 재선택과 명시적 REPLAY가 pending 없이 replay nonce를 올린다", () => {
    const selected = appReducer(INITIAL_STATE, selectAction("low-c4"));
    expect(selected).toMatchObject({
      selectedFingeringId: "low-c4",
      displayedFingeringId: "low-c4",
      pendingPoseId: null,
      phase: "idle",
      transitionGeneration: 1,
      replayNonce: 1,
    });

    expect(appReducer(selected, { type: "REPLAY" })).toMatchObject({ replayNonce: 2 });
  });

  it("분류 탭 이동은 현재 음을 재생하거나 운지를 바꾸지 않는다", () => {
    const tabbed = appReducer(INITIAL_STATE, {
      type: "SET_ACTIVE_REGISTER",
      register: "chromatic",
    });

    expect(tabbed).toMatchObject({
      activeRegister: "chromatic",
      selectedFingeringId: "low-c4",
      displayedFingeringId: "low-c4",
      pendingPoseId: null,
      transitionGeneration: 0,
      replayNonce: 0,
    });
    expect(appReducer(tabbed, {
      type: "SET_ACTIVE_REGISTER",
      register: "chromatic",
    })).toBe(tabbed);
  });

  it("빠른 30회 입력 뒤 마지막 운지만 commit하고 이전 generation을 거부한다", () => {
    const sequence = Array.from(
      { length: 30 },
      (_, index) => FINGERINGS[(index * 7 + 1) % FINGERINGS.length],
    );
    let state: AppState = INITIAL_STATE;
    for (const fingering of sequence) {
      state = appReducer(state, selectAction(fingering.id));
    }

    const last = sequence.at(-1)!;
    const previous = sequence.at(-2)!;
    expect(state).toMatchObject({
      selectedFingeringId: last.id,
      displayedFingeringId: "low-c4",
      pendingPoseId: poseKey(last.id),
      activeRegister: last.register,
      transitionGeneration: 30,
    });

    const ignored = appReducer(state, {
      type: "TARGET_READY",
      fingeringId: previous.id,
      generation: 29,
    });
    expect(ignored).toBe(state);

    const committed = ready(ignored, last.id);
    expect(committed).toMatchObject({
      selectedFingeringId: last.id,
      displayedFingeringId: last.id,
      settledPoseId: poseKey(last.id),
      previousFingeringId: "low-c4",
      pendingPoseId: null,
    });
  });

  it("전환과 무관한 보기·속도·소리 제어를 보존한다", () => {
    const state = reduce(
      INITIAL_STATE,
      { type: "TOGGLE_SLOW_MODE" },
      { type: "TOGGLE_VIEW_MODE" },
      { type: "SET_VIEW_MODE", viewMode: "focus" },
      { type: "SET_SOUND_ENABLED", enabled: true },
      { type: "TOGGLE_SOUND" },
    );
    expect(state).toMatchObject({ slowMode: true, viewMode: "focus", soundEnabled: false });
  });
});
