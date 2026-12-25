# BeatCut AI

A Premiere Pro UXP panel for music beat analysis and sequence marker generation.

**Developer preview 0.1.0:** analyzes uncompressed WAV files and places beat markers on the active Premiere sequence. It is not yet a full automatic video editor.

## Features
- Dockable native panel inside Premiere Pro.
- WAV reader: PCM 8/16/24/32-bit and IEEE Float32.
- Onset-envelope/autocorrelation BPM estimate (60–180 BPM search range).
- Beat-grid estimate and waveform envelope preview.
- Add beat markers to the active sequence through Premiere UXP transactions.
- Optional first-beat-of-every-four-beats mode (approximate; meter detection is not implemented).

## Requirements
- Adobe Premiere Pro 25.6 or newer.
- UXP Developer Tool 2.2 or newer.
- Developer Mode enabled in Premiere Pro.

## Install for development
1. Download this repository as ZIP and extract it.
2. Open Premiere Pro.
3. Enable Settings/Preferences → Plugins → Enable developer mode, then restart Premiere.
4. Open UXP Developer Tool.
5. Choose Add Plugin and select this repository's manifest.json.
6. Click Load.
7. In Premiere, open Window → UXP Plugins → BeatCut AI.
8. Open a project and activate the target sequence.
9. Choose a WAV file, click Analyze, then Add Beat Markers.

## Limitations
- Signal-processing heuristics only; no trained neural music model.
- BPM and beat phase are estimates and may be wrong on syncopated, ambient, live, or tempo-changing tracks.
- Only WAV is enabled in this first version. MP3/AAC/FLAC, downbeat detection and section recognition are planned.
- This version places markers only. It does not yet cut/rearrange clips, select the best footage moments, add transitions, or export a finished edit.
- Test on a duplicate project first.
- Audio is analyzed locally; no media is uploaded.

## Roadmap
1. Better onset detection, half/double-time correction, and variable-tempo tracking.
2. MP3/AAC/FLAC decoding and downbeat/section detection.
3. Read selected Project panel clips and build an edit decision list.
4. Automatic multi-clip sequence assembly as Premiere APIs permit.
5. Transition, speed-ramp, and export workflows.

## License
MIT. See LICENSE.
