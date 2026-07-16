"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { AppHeader } from "@/src/components/AppHeader";
import { ControlBar } from "@/src/components/ControlBar";
import { CurrentNoteCard } from "@/src/components/CurrentNoteCard";
import { FingeringDiagram } from "@/src/components/FingeringDiagram";
import { FingeringVariantSelector } from "@/src/components/FingeringVariantSelector";
import { NoteSelector } from "@/src/components/NoteSelector";
import { PoseStage } from "@/src/components/PoseStage";
import { RegisterTabs } from "@/src/components/RegisterTabs";
import {
  LOW_FINGERINGS,
  getDefaultFingerings,
  getFingeringById,
  getPitchForFingering,
  getVariants,
} from "@/src/data/noteCatalog";
import {
  describeFingerChanges,
  describeFingering,
  getFingerChanges,
  type FingeringId,
  type FingeringVariant,
  type PitchDefinition,
  type RegisterId,
} from "@/src/data/fingerings";
import type { CanonicalPoseId } from "@/src/data/poseManifest";
import { INITIAL_STATE, appReducer } from "@/src/app/appReducer";
import { ClariminiSynth } from "@/src/audio/clariminiSynth";
import { resolveShortcut } from "@/src/input/shortcutMap";
import { choosePoseWidth, poseBitmapCache, poseUrlFor } from "@/src/motion/poseCompositor";

const SOUND_PREFERENCE_KEY = "clarimini:sound-enabled:v1";
const SHORT_KEY_TAP_MS = 180;

interface ActiveKey {
  owner: string;
  pitch: PitchDefinition;
  startedAt: number;
}

function renderPoseId(fingering: FingeringVariant): string {
  return fingering.poseId ?? `vector:${fingering.id}`;
}

export function ClariminiApp() {
  const [state, dispatch] = useReducer(appReducer, INITIAL_STATE);
  const [pendingVisible, setPendingVisible] = useState(false);
  const [soundAvailable, setSoundAvailable] = useState(true);
  const [diagramPulse, setDiagramPulse] = useState(0);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [liveText, setLiveText] = useState("");
  const synthRef = useRef<ClariminiSynth | null>(null);
  const generationRef = useRef(state.transitionGeneration);
  const displayedRef = useRef<FingeringId>(state.displayedFingeringId);
  const selectFingeringRef = useRef<(fingering: FingeringVariant) => void>(() => undefined);

  const displayedFingering = getFingeringById(state.displayedFingeringId);
  const selectedFingering = getFingeringById(state.selectedFingeringId);
  const previousFingering = state.previousFingeringId
    ? getFingeringById(state.previousFingeringId)
    : null;
  const displayedPitch = getPitchForFingering(displayedFingering);
  const selectedPitch = getPitchForFingering(selectedFingering);
  const previousPitch = previousFingering ? getPitchForFingering(previousFingering) : null;

  const fingerChanges = useMemo(
    () => previousFingering ? getFingerChanges(previousFingering, displayedFingering) : [],
    [displayedFingering, previousFingering],
  );

  const movementText = useMemo(() => {
    if (!previousFingering) {
      return "도 C4의 기본 자세예요. 왼손 세 손가락과 오른손 네 손가락을 막습니다.";
    }
    const changeDescription = describeFingerChanges(fingerChanges);
    if (previousPitch?.id === displayedPitch.id && previousFingering.id !== displayedFingering.id) {
      return `음높이는 같고 다른 운지로 바꿉니다. ${changeDescription}`;
    }
    if (fingerChanges.length === 0) return "같은 운지를 유지합니다. 접점 위치를 다시 살펴보세요.";
    return changeDescription;
  }, [displayedFingering.id, displayedPitch.id, fingerChanges, previousFingering, previousPitch?.id]);

  const accessibleFingering = useMemo(
    () => `${displayedPitch.primarySolfege} ${displayedPitch.displayPitch}. ${describeFingering(displayedFingering)}`,
    [displayedFingering, displayedPitch],
  );

  useEffect(() => { generationRef.current = state.transitionGeneration; }, [state.transitionGeneration]);

  useEffect(() => {
    const supported = ClariminiSynth.isSupported();
    queueMicrotask(() => setSoundAvailable(supported));
    if (!supported) return;

    const synth = new ClariminiSynth();
    synthRef.current = synth;
    const stored = window.localStorage.getItem(SOUND_PREFERENCE_KEY) === "true";
    synth.setEnabled(stored);
    dispatch({ type: "SET_SOUND_ENABLED", enabled: stored });

    return () => {
      synth.dispose();
      synthRef.current = null;
    };
  }, []);

  useEffect(() => { synthRef.current?.setEnabled(state.soundEnabled); }, [state.soundEnabled]);

  useEffect(() => {
    if (displayedFingering.poseAvailability !== "verified-photo" && state.viewMode !== "focus") {
      dispatch({ type: "SET_VIEW_MODE", viewMode: "focus" });
    }
  }, [displayedFingering.poseAvailability, state.viewMode]);

  useEffect(() => {
    if (state.selectedFingeringId === state.displayedFingeringId) return;

    let active = true;
    const generation = state.transitionGeneration;
    const target = selectedFingering;
    const pendingTimer = window.setTimeout(() => {
      if (active) setPendingVisible(true);
    }, 300);

    const commitReady = () => {
      if (!active) return;
      window.clearTimeout(pendingTimer);
      setPendingVisible(false);
      dispatch({ type: "TARGET_READY", fingeringId: target.id, generation });
    };

    if (target.poseAvailability !== "verified-photo" || !target.poseId) {
      queueMicrotask(commitReady);
    } else {
      const stageWidth = Math.min(560, Math.max(320, window.innerWidth));
      const width = choosePoseWidth(stageWidth, window.devicePixelRatio || 1);
      void poseBitmapCache
        .load(target.poseId as CanonicalPoseId, width)
        .then(commitReady)
        .catch(() => {
          if (!active) return;
          window.clearTimeout(pendingTimer);
          setPendingVisible(false);
          setAssetError(`${selectedPitch.primarySolfege} 자세를 불러오지 못했습니다. 다시 눌러 주세요.`);
        });
    }

    return () => {
      active = false;
      window.clearTimeout(pendingTimer);
    };
  }, [selectedFingering, selectedPitch.primarySolfege, state.displayedFingeringId, state.selectedFingeringId, state.transitionGeneration]);

  useEffect(() => {
    if (displayedRef.current === state.displayedFingeringId) return;
    displayedRef.current = state.displayedFingeringId;
    const changed = previousFingering
      ? describeFingerChanges(getFingerChanges(previousFingering, displayedFingering))
      : "기본 자세입니다.";
    const message = previousFingering && previousFingering.pitchId === displayedFingering.pitchId
      ? `음높이는 같고 다른 운지로 바꿉니다. ${changed}`
      : changed;
    setLiveText(`${displayedPitch.primarySolfege} ${displayedPitch.displayPitch}. ${message}`);
  }, [displayedFingering, displayedPitch, previousFingering, state.displayedFingeringId]);

  useEffect(() => {
    const preload = () => {
      const width = choosePoseWidth(Math.min(560, Math.max(320, window.innerWidth)), window.devicePixelRatio || 1);
      for (const fingering of LOW_FINGERINGS.slice(1, 3)) {
        if (!fingering.poseId) continue;
        void fetch(poseUrlFor(fingering.poseId as CanonicalPoseId, width), { cache: "force-cache" }).catch(() => undefined);
      }
    };
    let idleHandle: number | null = null;
    const fallback = window.setTimeout(preload, 1800);
    if (window.requestIdleCallback) idleHandle = window.requestIdleCallback(preload, { timeout: 2200 });
    return () => {
      window.clearTimeout(fallback);
      if (idleHandle !== null) window.cancelIdleCallback?.(idleHandle);
    };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const register = () => { void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined); };
    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  const selectFingering = useCallback((fingering: FingeringVariant) => {
    setPendingVisible(false);
    setAssetError(null);
    if (fingering.id === state.selectedFingeringId && fingering.id === state.displayedFingeringId) {
      setDiagramPulse((value) => value + 1);
    }
    dispatch({
      type: "SELECT_FINGERING",
      fingeringId: fingering.id,
      register: fingering.register,
      poseId: renderPoseId(fingering),
    });
  }, [state.displayedFingeringId, state.selectedFingeringId]);

  useEffect(() => { selectFingeringRef.current = selectFingering; }, [selectFingering]);

  useEffect(() => {
    const keyOwners = new Map<string, ActiveKey>();

    const stopAllKeys = () => {
      synthRef.current?.stop();
      keyOwners.clear();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const shortcut = resolveShortcut(event);
      if (!shortcut) return;
      event.preventDefault();
      const fingering = getFingeringById(shortcut.fingeringId);
      const pitch = getPitchForFingering(fingering);
      const key = event.code;
      const owner = `key:${shortcut.register}:${key}:${fingering.id}`;
      keyOwners.set(key, { owner, pitch, startedAt: performance.now() });
      selectFingeringRef.current(fingering);
      void synthRef.current?.start(pitch, owner);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const activeKey = keyOwners.get(event.code);
      if (!activeKey) return;
      event.preventDefault();
      const releasedCurrentOwner = synthRef.current?.stop(activeKey.owner) ?? false;
      if (releasedCurrentOwner && performance.now() - activeKey.startedAt <= SHORT_KEY_TAP_MS) {
        void synthRef.current?.playOneShot(activeKey.pitch, `key-tap:${event.code}:${activeKey.startedAt}`, 430);
      }
      keyOwners.delete(event.code);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") stopAllKeys();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", stopAllKeys);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", stopAllKeys);
      document.removeEventListener("visibilitychange", handleVisibility);
      stopAllKeys();
    };
  }, []);

  const handleToggleSound = useCallback(() => {
    const enabled = !state.soundEnabled;
    synthRef.current?.setEnabled(enabled);
    dispatch({ type: "SET_SOUND_ENABLED", enabled });
    window.localStorage.setItem(SOUND_PREFERENCE_KEY, String(enabled));
    if (enabled) void synthRef.current?.unlock();
  }, [state.soundEnabled]);

  const handleTransitionEnd = useCallback((fingeringId: FingeringId) => {
    dispatch({ type: "TRANSITION_SETTLED", fingeringId, generation: generationRef.current });
  }, []);

  const startSustain = useCallback((pitch: PitchDefinition, owner: string) => {
    void synthRef.current?.start(pitch, owner);
  }, []);
  const stopSustain = useCallback(
    (owner: string) => synthRef.current?.stop(owner) ?? false,
    [],
  );
  const playOneShot = useCallback((pitch: PitchDefinition, owner: string) => {
    void synthRef.current?.playOneShot(pitch, owner, 430);
  }, []);

  const selectRegister = useCallback((register: RegisterId) => {
    dispatch({ type: "SET_ACTIVE_REGISTER", register });
  }, []);

  const selectorFingerings = getDefaultFingerings(state.activeRegister);
  const variants = state.activeRegister === selectedFingering.register
    ? getVariants(selectedFingering.register, selectedFingering.pitchId)
    : [];
  const targetIsPending = state.selectedFingeringId !== state.displayedFingeringId;
  const pendingLabel = targetIsPending
    ? pendingVisible
      ? `${selectedPitch.primarySolfege} 운지 준비 중`
      : assetError
    : null;

  return (
    <div className="clarimini-page">
      <main className="app-shell">
        <AppHeader soundEnabled={state.soundEnabled} soundAvailable={soundAvailable} onToggleSound={handleToggleSound} />

        <div className="app-main">
          <CurrentNoteCard
            fingering={displayedFingering}
            pitch={displayedPitch}
            isInitial={!previousFingering && displayedFingering.id === "low-c4"}
            pendingLabel={pendingLabel}
          />

          <PoseStage
            fingering={displayedFingering}
            pitch={displayedPitch}
            previousFingering={previousFingering}
            viewMode={state.viewMode}
            slowMode={state.slowMode}
            replayNonce={state.replayNonce}
            onTransitionEnd={handleTransitionEnd}
          />

          <section className="fingering-insight" aria-labelledby="movement-title">
            <FingeringDiagram
              fingering={displayedFingering}
              pitch={displayedPitch}
              changes={fingerChanges}
              animationKey={`${state.replayNonce}-${diagramPulse}`}
            />
            <div className="movement-card">
              <p className="movement-card__eyebrow">이번에 바뀌는 손가락</p>
              <h2 id="movement-title">{movementText}</h2>
              <p className="movement-card__direction">왼손은 화면 오른쪽 · 오른손은 화면 왼쪽</p>
              <p className="sr-only">{accessibleFingering}</p>
            </div>
          </section>
        </div>

        <div className="bottom-panel">
          <ControlBar
            slowMode={state.slowMode}
            viewMode={state.viewMode}
            viewAvailable={displayedFingering.poseAvailability === "verified-photo"}
            onReplay={() => {
              dispatch({ type: "REPLAY" });
              setDiagramPulse((value) => value + 1);
            }}
            onToggleSlow={() => dispatch({ type: "TOGGLE_SLOW_MODE" })}
            onToggleView={() => dispatch({ type: "TOGGLE_VIEW_MODE" })}
          />
          <RegisterTabs activeRegister={state.activeRegister} onSelect={selectRegister} />
          <NoteSelector
            register={state.activeRegister}
            fingerings={selectorFingerings}
            selectedFingeringId={state.selectedFingeringId}
            displayedFingeringId={state.displayedFingeringId}
            pending={targetIsPending}
            onSelect={selectFingering}
            onSustainStart={startSustain}
            onSustainEnd={stopSustain}
            onOneShot={playOneShot}
          />
          <FingeringVariantSelector
            variants={variants}
            selectedFingeringId={state.selectedFingeringId}
            onSelect={selectFingering}
          />
        </div>

        <div className="sr-only" aria-live="polite" aria-atomic="true">{liveText}</div>
      </main>
    </div>
  );
}
