# Recap music

Three instrumental loops for the recap player, 96 kbps MP3. Lo-fi and Classical run 2 min 29 s; House, the default, runs 4 min 32 s so that a recap (about 2 min 40 s) ends before the track comes round.

| File | Choice in the app |
|---|---|
| `lofi.mp3` | Lo-fi |
| `house.mp3` | House |
| `classical.mp3` | Classical |

Generated on 2026-12-02 with the ElevenLabs Music API (`POST /v1/music`, model `music_v2_5`, `force_instrumental: true`, 150 000 ms) from text prompts describing a genre and mood, with no artist or song named. Then levelled to about -17 LUFS, given a short fade in and a three-second fade out so the loop point is quiet, and re-encoded with ffmpeg.

`house.mp3` is the generated recording made longer, not a second generation. The recording is 72 bars at a steady 122 BPM, then a ring-out. The file plays bars 1 to 72, then bars 9 to 72 again, then the ring-out: one splice on the bar line (a 12 ms crossfade just before the downbeat, `atrim` and `acrossfade` in ffmpeg), so the beat never stops inside the file. It has no fade in, and it ends on the song's own ending.

Before a public launch, confirm the ElevenLabs plan that made them allows this use.
