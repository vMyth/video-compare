import { open } from "@tauri-apps/plugin-dialog";

interface FilePickerProps {
  onFileSelected: (path: string) => void;
  label: string;
  currentPath?: string | null;
}

export function FilePicker({ onFileSelected, label, currentPath }: FilePickerProps) {
  const handleSelect = async () => {
    const path = await open({
      multiple: false,
      filters: [
        {
          name: "Video Files",
          extensions: ["mp4", "webm", "mov", "avi", "mkv"],
        },
      ],
    });

    if (path && typeof path === "string") {
      onFileSelected(path);
    }
  };

  const fileName = currentPath?.split(/[\\/]/).pop() || null;

  return (
    <button
      onClick={handleSelect}
      className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors border border-zinc-700"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-5 w-5"
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
          clipRule="evenodd"
        />
      </svg>
      <span className="text-sm">
        {fileName || label}
      </span>
    </button>
  );
}
