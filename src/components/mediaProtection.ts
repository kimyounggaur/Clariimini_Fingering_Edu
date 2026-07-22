import type { SyntheticEvent } from "react";

export function preventMediaDownload(event: SyntheticEvent): void {
  event.preventDefault();
}
