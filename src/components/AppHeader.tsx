interface AppHeaderProps {
  soundEnabled: boolean;
  soundAvailable: boolean;
  onToggleSound(): void;
}
export function AppHeader({
  soundEnabled,
  soundAvailable,
  onToggleSound,
}: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="app-header__brand" aria-hidden="true">
        1–8
      </div>
      <div className="app-header__title-group">
        <p className="app-header__eyebrow">손가락으로 익히는 8음</p>
        <h1>클라리미니 운지 배우기</h1>
      </div>
      {soundAvailable ? (
        <button
          type="button"
          className="sound-toggle"
          aria-pressed={soundEnabled}
          onClick={onToggleSound}
        >
          <span className="sound-toggle__mark" aria-hidden="true">
            {soundEnabled ? "♪" : "×"}
          </span>
          <span>{soundEnabled ? "소리 켬" : "소리 끔"}</span>
        </button>
      ) : null}
    </header>
  );
}
