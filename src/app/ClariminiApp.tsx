"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { AppHeader } from "@/src/components/AppHeader";
import { ControlBar } from "@/src/components/ControlBar";
import { CurrentNoteCard } from "@/src/components/CurrentNoteCard";
import { FingeringDiagram } from "@/src/components/FingeringDiagram";
import { NoteSelector } from "@/src/components/NoteSelector";
import { PoseStage } from "@/src/components/PoseStage";
import {
  NOTES,
  describeFingerChanges,
  describeFingering,
  getFingerChanges,
  getNoteById,
  type NoteDefinition,
  type NoteId,
} from "@/src/data/fingerings";
import { INITIAL_STATE, appReducer } from "@/src/app/appReducer";
import { ClariminiSynth } from "@/src/audio/clariminiSynth";
import {
  choosePoseWidth,
  poseBitmapCache,
  poseUrlFor,
} from "@/src/motion/poseCompositor";

const SOUND_PREFERENCE_KEY = "clarimini:sound-enabled:v1";
const SHORT_KEY_TAP_MS = 180;

interface ActiveKey {
  owner: string;
  note: NoteDefinition;
  startedAt: number;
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
  const displayedRef = useRef<NoteId>(state.displayedNoteId);
  const selectNoteRef = useRef<(note: NoteDefinition) => void>(() => undefined);

  const displayedNote = getNoteById(state.displayedNoteId);
  const selectedNote = getNoteById(state.selectedNoteId);
  const previousNote = state.previousNoteId ? getNoteById(state.previousNoteId) : null;

  const fingerChanges = useMemo(
    () => (previousNote ? getFingerChanges(previousNote, displayedNote) : []),
    [displayedNote, previousNote],
  );

  const movementText = useMemo(() => {
    if (!previousNote) {
      return "도 C3의 기본 자세예요. 왼손 세 손가락과 오른손 네 손가락을 막습니다.";
    }
    if (fingerChanges.length === 0) {
      return "같은 운지를 유지합니다. 막은 구멍의 위치를 다시 살펴보세요.";
    }
    return describeFingerChanges(fingerChanges);
  }, [fingerChanges, previousNote]);

  const accessibleFingering = useMemo(
    () => `${displayedNote.solfege} ${displayedNote.scientificPitch}. ${describeFingering(displayedNote)}`,
    [displayedNote],
  );

  useEffect(() => {
    generationRef.current = state.transitionGeneration;
  }, [state.transitionGeneration]);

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

  useEffect(() => {
    synthRef.current?.setEnabled(state.soundEnabled);
  }, [state.soundEnabled]);

  useEffect(() => {
    if (state.selectedNoteId === state.displayedNoteId) {
      return;
    }

    let active = true;
    const generation = state.transitionGeneration;
    const pendingTimer = window.setTimeout(() => {
      if (active) setPendingVisible(true);
    }, 300);

    const stageWidth = Math.min(560, Math.max(320, window.innerWidth));
    const width = choosePoseWidth(stageWidth, window.devicePixelRatio || 1);
    void poseBitmapCache
      .load(state.selectedNoteId, width)
      .then(() => {
        if (!active) return;
        dispatch({
          type: "TARGET_READY",
          noteId: state.selectedNoteId,
          generation,
        });
      })
      .catch(() => {
        if (!active) return;
        setPendingVisible(false);
        setAssetError(`${selectedNote.solfege} 자세를 불러오지 못했습니다. 다시 눌러 주세요.`);
      });

    return () => {
      active = false;
      window.clearTimeout(pendingTimer);
    };
  }, [
    selectedNote.solfege,
    state.displayedNoteId,
    state.selectedNoteId,
    state.transitionGeneration,
  ]);

  useEffect(() => {
    if (displayedRef.current === state.displayedNoteId) return;
    displayedRef.current = state.displayedNoteId;
    const message = previousNote
      ? describeFingerChanges(getFingerChanges(previousNote, displayedNote))
      : "기본 자세입니다.";
    setLiveText(`${displayedNote.solfege} ${displayedNote.scientificPitch}. ${message}`);
  }, [displayedNote, previousNote, state.displayedNoteId]);

  useEffect(() => {
    const preload = () => {
      const width = choosePoseWidth(
        Math.min(560, Math.max(320, window.innerWidth)),
        window.devicePixelRatio || 1,
      );
      for (const note of NOTES) {
        if (note.id === "C3") continue;
        void fetch(poseUrlFor(note.id, width), { cache: "force-cache" }).catch(() => undefined);
      }
    };

    let idleHandle: number | null = null;
    const fallback = window.setTimeout(preload, 1800);
    if (window.requestIdleCallback) {
      idleHandle = window.requestIdleCallback(preload, { timeout: 2200 });
    }
    return () => {
      window.clearTimeout(fallback);
      if (idleHandle !== null) window.cancelIdleCallback?.(idleHandle);
    };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const register = () => {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    };
    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  const selectNote = useCallback(
    (note: NoteDefinition) => {
      setPendingVisible(false);
      setAssetError(null);
      if (note.id === state.selectedNoteId && note.id === state.displayedNoteId) {
        setDiagramPulse((value) => value + 1);
        return;
      }
      dispatch({ type: "SELECT_NOTE", noteId: note.id });
    },
    [state.displayedNoteId, state.selectedNoteId],
  );

  useEffect(() => {
    selectNoteRef.current = selectNote;
  }, [selectNote]);

  useEffect(() => {
    const keyOwners = new Map<string, ActiveKey>();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || !/^[1-8]$/.test(event.key)) return;
      const note = NOTES[Number(event.key) - 1];
      const owner = `key:${event.code || event.key}`;
      keyOwners.set(event.code || event.key, {
        owner,
        note,
        startedAt: performance.now(),
      });
      selectNoteRef.current(note);
      void synthRef.current?.start(note, owner);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (!/^[1-8]$/.test(event.key)) return;
      const key = event.code || event.key;
      const activeKey = keyOwners.get(key);
      if (activeKey) {
        synthRef.current?.stop(activeKey.owner);
        if (performance.now() - activeKey.startedAt <= SHORT_KEY_TAP_MS) {
          void synthRef.current?.playOneShot(
            activeKey.note,
            `key-tap:${key}:${activeKey.startedAt}`,
            430,
          );
        }
      }
      keyOwners.delete(key);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        synthRef.current?.stop();
        keyOwners.clear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const handleToggleSound = useCallback(() => {
    const enabled = !state.soundEnabled;
    synthRef.current?.setEnabled(enabled);
    dispatch({ type: "SET_SOUND_ENABLED", enabled });
    window.localStorage.setItem(SOUND_PREFERENCE_KEY, String(enabled));
    if (enabled) {
      void synthRef.current?.unlock();
    }
  }, [state.soundEnabled]);

  const handleTransitionEnd = useCallback((noteId: NoteId) => {
    dispatch({
      type: "TRANSITION_SETTLED",
      noteId,
      generation: generationRef.current,
    });
  }, []);

  const startSustain = useCallback((note: NoteDefinition, owner: string) => {
    void synthRef.current?.start(note, owner);
  }, []);
  const stopSustain = useCallback((owner: string) => {
    synthRef.current?.stop(owner);
  }, []);
  const playOneShot = useCallback((note: NoteDefinition, owner: string) => {
    void synthRef.current?.playOneShot(note, owner, 430);
  }, []);

  const targetIsPending = state.selectedNoteId !== state.displayedNoteId;
  const pendingLabel = targetIsPending
    ? pendingVisible
      ? `${selectedNote.solfege} 운지 준비 중`
      : assetError
    : null;

  return (
    <div className="clarimini-page">
      <main className="app-shell">
        <AppHeader
          soundEnabled={state.soundEnabled}
          soundAvailable={soundAvailable}
          onToggleSound={handleToggleSound}
        />

        <div className="app-main">
          <CurrentNoteCard
            note={displayedNote}
            isInitial={!previousNote && displayedNote.id === "C3"}
            pendingLabel={pendingLabel}
          />

          <PoseStage
            note={displayedNote}
            previousNoteId={state.previousNoteId}
            viewMode={state.viewMode}
            slowMode={state.slowMode}
            replayNonce={state.replayNonce}
            onTransitionEnd={handleTransitionEnd}
          />

          <section className="fingering-insight" aria-labelledby="movement-title">
            <FingeringDiagram
              note={displayedNote}
              changes={fingerChanges}
              animationKey={`${state.replayNonce}-${diagramPulse}`}
            />
            <div className="movement-card">
              <p className="movement-card__eyebrow">이번에 바뀌는 손가락</p>
              <h2 id="movement-title">{movementText}</h2>
              <p className="movement-card__direction">
                왼손은 화면 오른쪽 · 오른손은 화면 왼쪽
              </p>
              <p className="sr-only">{accessibleFingering}</p>
            </div>
          </section>
        </div>

        <div className="bottom-panel">
          <ControlBar
            slowMode={state.slowMode}
            viewMode={state.viewMode}
            onReplay={() => {
              dispatch({ type: "REPLAY" });
              setDiagramPulse((value) => value + 1);
            }}
            onToggleSlow={() => dispatch({ type: "TOGGLE_SLOW_MODE" })}
            onToggleView={() => dispatch({ type: "TOGGLE_VIEW_MODE" })}
          />
          <NoteSelector
            notes={NOTES}
            selectedNoteId={state.selectedNoteId}
            displayedNoteId={state.displayedNoteId}
            pending={state.selectedNoteId !== state.displayedNoteId}
            onSelect={selectNote}
            onSustainStart={startSustain}
            onSustainEnd={stopSustain}
            onOneShot={playOneShot}
          />
        </div>

        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveText}
        </div>
      </main>
    </div>
  );
}
