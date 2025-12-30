import { convertFileSrc } from "@tauri-apps/api/core";

export function getVideoSource(filePath: string): string {
  const src = convertFileSrc(filePath);
  console.log("Video source:", filePath, "->", src);
  return src;
}
