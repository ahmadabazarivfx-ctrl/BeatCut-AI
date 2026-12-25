# BeatCut AI — CEP build for Premiere Pro 25.2.3

This build uses the legacy CEP panel + ExtendScript marker API, avoiding Premiere UXP Marker APIs introduced in 25.6.

## Features
- WAV PCM 8/16/24/32-bit and IEEE Float32 analysis.
- Estimated BPM, beat grid and waveform display.
- Creates Comment markers on the active sequence using ExtendScript.
- Optional first beat of each four-beat group (approximate only).
- Local processing; audio is not uploaded.

## Install on Windows (unsigned developer extension)
1. Close Premiere Pro.
2. Open this ZIP and enter the cep folder.
3. Create this folder if it does not exist: %APPDATA%\Adobe\CEP\extensions\BeatCutAI
4. Copy the CONTENTS of the cep folder (CSXS, host, index.html, main.js, styles.css) into the BeatCutAI folder. CSXS must be directly inside BeatCutAI.
5. Open Command Prompt and run:
   reg add "HKCU\Software\Adobe\CSXS.11" /v PlayerDebugMode /t REG_SZ /d 1 /f
6. Start Premiere Pro.
7. Open Window > Extensions (Legacy) > BeatCut AI. Menu wording may vary by build.

If the panel is not listed, confirm the CEP runtime/debug setting and restart Premiere.

## Important
- This is an unsigned developer build, not an Adobe Marketplace installer.
- Test on a duplicate project first.
- Beat detection is heuristic and may be inaccurate on syncopated, ambient, live, or changing-tempo music.
- Only WAV is supported in this preview.
- It adds markers; it does not yet cut or assemble clips automatically.
