# Lessons

What this project taught, especially surprises and mistakes. Mark a lesson **(general)** if it applies beyond this project, and copy it to https://github.com/wzhang40/workbench/blob/main/LESSONS.md.

## Sound

- **(general) An MP3 can be built by copying frames, without an encoder.** With LAME's bit reservoir off (`-reservoir 0`), a silent frame is always the same bytes and a sound after silence is a fixed run of frames, so a page can stitch exact timing into a file that iPhone Lockdown Mode will play. Check that the frames around the run are byte-for-byte silent, or the run isn't self-contained.
- **(general) Pick a sample rate where the time unit divides evenly.** At 48 kHz a minute is exactly 2,500 MP3 frames, so any whole tempo loops with no drift; at 44.1 kHz it would not.
- **(general) Check timing with an independent decoder.** Decoding the page's own output with ffmpeg and finding each click caught a deliberate one-slot (3 ms) shift in all 8 tempos tested.

## Testing

- **An empty icon still needs a policy entry.** `<link rel="icon" href="data:,">` stops a request for `/favicon.ico`, but Chrome then logs a policy error unless `img-src data:` is allowed.
