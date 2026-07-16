import type { PoseViewMode } from "@/src/motion/poseCompositor";

interface ControlBarProps {
  slowMode: boolean;
  viewMode: PoseViewMode;
  onReplay(): void;
  onToggleSlow(): void;
  onToggleView(): void;
}
export function ControlBar({
  slowMode,
  viewMode,
  onReplay,
  onToggleSlow,
  onToggleView,
}: ControlBarProps) {
  return (
    <div className="control-bar" aria-label="운지 보기 설정">
      <button type="button" onClick={onReplay}>
        <span aria-hidden="true">↺</span>
        다시 보기
      </button>
      <button type="button" aria-pressed={slowMode} onClick={onToggleSlow}>
        <span aria-hidden="true">½</span>
        {slowMode ? "보통 속도" : "느리게"}
      </button>
      <button
        type="button"
        aria-pressed={viewMode === "full"}
        onClick={onToggleView}
      >
        <span aria-hidden="true">{viewMode === "focus" ? "□" : "⊕"}</span>
        {viewMode === "focus" ? "전체 보기" : "확대 보기"}
      </button>
    </div>
  );
}
