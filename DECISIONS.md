# Decisions

Major decisions in this project, newest last. Small, obvious choices don't need an entry. Principles: https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md

## D1. Clicks stitched from pre-made MP3 frames (15 December 2026)

- **Context:** A metronome needs even timing. The page must work in iPhone Lockdown Mode, which turns off Web Audio and refuses WAV (see grid-piano D2), and where the basic audio player starts sounds about 0.3 s late and unevenly (grid-piano D3).
- **Options:**
  - Web Audio scheduling: most precise, but off in Lockdown Mode.
  - Calculated WAV: simple, but refused in Lockdown Mode.
  - Starting a short sound file at each beat: uneven by tenths of a second.
  - Pre-made AAC or MP3 files for every tempo: 211 files, megabytes.
  - One minute of MP3 made in the page by copying pre-made frames: needs a frame trick, but one file, about 8 KB of data, and timing set by the file itself.
- **Decision:** the last. The bit reservoir is off, so silent frames and click runs are fixed bytes; 8 versions of the click place it on a 3 ms grid. The same file plays in every browser, so there is one code path to test.
- **Trade-offs:** Each click is up to 1.5 ms from perfect (inaudible). A tempo change restarts the beat. The data depends on the encoder (LAME 3.100); a test remakes it with ffmpeg and compares. Lockdown Mode support is expected, not yet confirmed on a device.

## D2. One minute, looped (15 December 2026)

- **Context:** The sound must play for as long as needed.
- **Decision:** one minute is exactly 2,500 frames, so a minute holds exactly `bpm` beats at any whole tempo and loops with no drift. The file is 480 KB in memory.
- **Trade-offs:** Whole-number tempos only. Browsers might leave a tiny gap at each loop; once a minute, if at all.

## D3. Starting tempo 110, range 30 to 240 (15 December 2026)

- **Context:** AHA and ERC 2025 guidelines both say 100 to 120 compressions a minute.
- **Decision:** start at 110, the middle, so small timing slips stay in range. Allow 30 to 240 for other uses.
- **Trade-offs:** None for CPR. Some music metronomes go further; 240 is plenty and keeps click runs far apart.

## D4. A small flashing light (15 December 2026)

- **Context:** The light flashes up to 4 times a second at 240. WCAG 2.3.1 limits flashing more than 3 times a second unless the flashing area is small (under 0.006 steradians, about a 5 degree circle).
- **Options:** no light; a full-screen flash (most visible, but a seizure risk); a small light.
- **Decision:** a circle at most 120 CSS px across (about 2 cm on phones, under 4 degrees at 30 cm). The sound remains the main signal.
- **Trade-offs:** Less visible from far away. Holding the screen very close to the eyes would make it larger than the limit.

## D5. Keep the screen on while playing (15 December 2026)

- **Context:** During CPR nobody touches the phone, and a dimmed screen hides the light and the Stop button.
- **Decision:** use the Screen Wake Lock API while playing, ignore it where unsupported. It needs no permission prompt and no extra policy.
- **Trade-offs:** About 15 lines; more battery use while playing.
