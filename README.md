# Video Compare

A desktop application for comparing two videos side by side and exporting them as a single combined video.

## Features

- **Side-by-Side Video Viewing**: Load two videos and view them simultaneously
- **Synchronized Playback**: Both videos play in sync with shared controls
- **Video Export**: Combine both videos into a single side-by-side output using FFmpeg
- **Cross-Platform**: Built with Tauri for Windows, macOS, and Linux support

## Screenshots

*Upload two videos, view them side by side, and export as one combined video.*

## Tech Stack

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4
- **Backend**: Tauri 2.0 (Rust)
- **State Management**: Zustand
- **Video Processing**: FFmpeg (bundled as sidecar)

## Installation

### Download Pre-built Installer

Download the latest release from the [Releases](https://github.com/yourusername/video-compare/releases) page:

- **Windows**: `Video Compare_x.x.x_x64-setup.exe` (NSIS installer)
- **Windows MSI**: `Video Compare_x.x.x_x64_en-US.msi`

### Build from Source

#### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [Rust](https://rustup.rs/) (latest stable)
- [FFmpeg](https://ffmpeg.org/download.html) binary

#### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/video-compare.git
   cd video-compare
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Download FFmpeg**

   Download the FFmpeg binary for your platform and place it in the `src-tauri/` directory:

   - **Windows**: Name it `ffmpeg-x86_64-pc-windows-msvc.exe`
   - **macOS (Intel)**: Name it `ffmpeg-x86_64-apple-darwin`
   - **macOS (Apple Silicon)**: Name it `ffmpeg-aarch64-apple-darwin`
   - **Linux**: Name it `ffmpeg-x86_64-unknown-linux-gnu`

4. **Run in development mode**
   ```bash
   npm run tauri dev
   ```

5. **Build for production**
   ```bash
   npm run tauri build
   ```

   The installers will be generated in `src-tauri/target/release/bundle/`

## Usage

1. **Load Videos**: Click on the left or right video panel to select a video file
2. **Playback Controls**: Use the play/pause button to control synchronized playback
3. **Seek**: Click anywhere on the progress bar to seek both videos
4. **Export**: Click the "Export Side-by-Side" button to combine both videos into one file

### Supported Video Formats

The application supports all video formats that FFmpeg can process, including:
- MP4, MKV, AVI, MOV, WebM
- H.264, H.265/HEVC, VP9, AV1
- And many more

### Export Settings

The exported video uses the following settings:
- **Resolution**: 1280x720 (640x720 per video)
- **Codec**: H.264 (libx264)
- **Quality**: CRF 23 (good balance of quality and file size)
- **Audio**: Disabled (video-only export)

## Project Structure

```
video-compare/
├── src/                      # React frontend
│   ├── components/           # UI components
│   │   ├── VideoPlayer.tsx   # Individual video player
│   │   ├── VideoContainer.tsx # Side-by-side container
│   │   ├── Controls.tsx      # Playback controls
│   │   └── ExportButton.tsx  # Export functionality
│   ├── store/                # Zustand state management
│   │   └── useVideoStore.ts  # Video state store
│   ├── services/             # Service utilities
│   │   └── tauri.ts          # Tauri API helpers
│   ├── App.tsx               # Main app component
│   └── main.tsx              # Entry point
├── src-tauri/                # Rust backend
│   ├── src/
│   │   └── lib.rs            # Tauri commands (FFmpeg export)
│   ├── capabilities/         # Tauri permissions
│   ├── icons/                # App icons
│   ├── Cargo.toml            # Rust dependencies
│   └── tauri.conf.json       # Tauri configuration
├── package.json              # Node.js dependencies
└── README.md                 # This file
```

## Development

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build frontend for production |
| `npm run tauri dev` | Run app in development mode |
| `npm run tauri build` | Build production installers |

### Key Files

- [src/store/useVideoStore.ts](src/store/useVideoStore.ts) - State management for video playback
- [src/components/VideoContainer.tsx](src/components/VideoContainer.tsx) - Main video display layout
- [src-tauri/src/lib.rs](src-tauri/src/lib.rs) - Rust backend with FFmpeg integration

## Troubleshooting

### Videos not loading

Make sure the asset protocol is enabled in `tauri.conf.json`:
```json
"security": {
  "assetProtocol": {
    "enable": true,
    "scope": ["**"]
  }
}
```

### FFmpeg not found

Ensure the FFmpeg binary is placed in `src-tauri/` with the correct platform-specific name and that `externalBin` is configured in `tauri.conf.json`:
```json
"bundle": {
  "externalBin": ["ffmpeg"]
}
```

### Export fails with dimension error

The FFmpeg filter automatically scales and pads videos to ensure dimensions are divisible by 2, which is required by most video codecs.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Tauri](https://tauri.app/) - Desktop app framework
- [FFmpeg](https://ffmpeg.org/) - Video processing
- [React](https://react.dev/) - UI framework
- [Tailwind CSS](https://tailwindcss.com/) - Styling
