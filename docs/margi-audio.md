# Margi Audio & Speech Documentation

## Speech & Audio Architecture

- **Default Silent**: Audible speech never auto-plays; playback begins only on an explicit user gesture (`Speak`, `Replay`, or unmute).
- **Local Web Speech Synthesis (`en-IN`, `te-IN`)**: Personalized lines (e.g., student nickname, live recommendations) use local browser `window.speechSynthesis` so personal data is never sent to remote speech APIs.
- **No-Voice Fallback**: If the device lacks a matching `en-IN` / `en` or `te-IN` / `te` voice, Margi never silently switches languages; she displays an explicit text-caption mode notice.
- **Bundled Human Recordings**: Common static prompts can be mapped to bundled recordings under `public/audio/margi/`:
  - `en-welcome.mp3` — *Missing (using local speech synthesis + text captions)*
  - `te-welcome.mp3` — *Missing (using local speech synthesis + text captions)*
  - License requirement: CC0 or owner-commissioned voice recordings only before adding files.

## Device Hearing Verification Log

- **Desktop Chrome (macOS)**: Pending manual audio check (`en-IN` / `te-IN` voices).
- **Android / iPhone**: Pending physical device audio verification.
