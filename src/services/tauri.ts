import { convertFileSrc } from "@tauri-apps/api/core";

export function getVideoSource(filePath: string): string {
  return convertFileSrc(filePath);
}
