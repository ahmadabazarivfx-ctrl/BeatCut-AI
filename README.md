# BeatCut AI

Two builds are maintained in this repository:

## Premiere Pro 25.2.3 (recommended for Ahmad's installed version)
Use the CEP + ExtendScript build in the [cep folder](./cep/README.md). It analyzes WAV audio and creates beat markers on the active sequence using Premiere's legacy scripting API. It does not rely on the UXP Marker API introduced in Premiere 25.6.

Windows installation guide: [cep/README.md](./cep/README.md)

## Premiere Pro 25.6 and newer
The original UXP preview is kept at the repository root. Load the root manifest.json with UXP Developer Tool. It requires Premiere Pro 25.6 or newer.

## Current capabilities
- WAV PCM 8/16/24/32-bit and IEEE Float32 analysis.
- Estimated BPM and beat grid.
- Waveform preview.
- Add beat markers to the active sequence.
- Optional first beat of each four-beat group (approximate only).

## Limitations
- Beat detection is heuristic; tempo and beat phase can be wrong on syncopated, ambient, live, or tempo-changing tracks.
- WAV only in this preview.
- Marker placement only: it does not yet cut/rearrange clips, select footage, add transitions, or export a finished edit.
- Test on a duplicate project first.
- Audio is analyzed locally and is not uploaded.

## License
MIT. See LICENSE.
