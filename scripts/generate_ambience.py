#!/usr/bin/env python3
"""
Generate a warm, lush 16-second seamless Parisian midnight lounge & terrace ambience loop
(warm Rhodes jazz chords + subtle nocturnal bistro air + sparse glass clinks).
"""

import math
import random
import struct
import subprocess
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_WAV = ROOT / "public" / "audio" / "_ambience_raw.wav"
OUT_MP3 = ROOT / "public" / "audio" / "ambience_paris_night.mp3"

SAMPLE_RATE = 44100
DURATION_SEC = 16
NUM_SAMPLES = SAMPLE_RATE * DURATION_SEC


def add_rhodes_note(
    left: list[float],
    right: list[float],
    start_sec: float,
    freq: float,
    dur_sec: float,
    amp: float,
    pan: float = 0.5,
) -> None:
    start_idx = int(start_sec * SAMPLE_RATE)
    n_len = int(dur_sec * SAMPLE_RATE)
    pan_l = math.cos(pan * math.pi / 2.0)
    pan_r = math.sin(pan * math.pi / 2.0)

    for k in range(n_len):
        idx = (start_idx + k) % NUM_SAMPLES
        dt = k / SAMPLE_RATE
        # Smooth attack, warm Rhodes decay, clean release at end
        attack = 1.0 - math.exp(-dt * 45.0)
        decay = math.exp(-dt * 0.65)
        release = 1.0 if dt < dur_sec - 0.15 else max(0.0, (dur_sec - dt) / 0.15)
        tremolo = 0.90 + 0.10 * math.sin(2.0 * math.pi * 3.8 * dt)
        env = attack * decay * release * tremolo

        # Warm electric piano tone: fundamental + subtle 2nd & 3rd + faint tine chime at attack
        tine = 0.18 * math.exp(-dt * 18.0) * math.sin(2.0 * math.pi * freq * 4.0 * dt)
        body = (
            1.0 * math.sin(2.0 * math.pi * freq * dt)
            + 0.28 * math.sin(2.0 * math.pi * freq * 2.0 * dt)
            + 0.08 * math.sin(2.0 * math.pi * freq * 3.0 * dt)
        )
        val = amp * env * (body + tine)
        left[idx] += val * pan_l
        right[idx] += val * pan_r


def main() -> None:
    OUT_MP3.parent.mkdir(parents=True, exist_ok=True)
    rng = random.Random(42)

    left = [0.0] * NUM_SAMPLES
    right = [0.0] * NUM_SAMPLES

    # 4-bar Parisian midnight jazz progression (Dm9 -> G13 -> Cmaj9 -> A7alt), 4s per bar
    chords = [
        # (bar_start, [(freq, pan), ...])
        (0.0, [(146.83, 0.45), (261.63, 0.35), (329.63, 0.62), (349.23, 0.50), (440.00, 0.68)]),
        (4.0, [(196.00, 0.55), (246.94, 0.38), (329.63, 0.65), (349.23, 0.45), (440.00, 0.60)]),
        (8.0, [(130.81, 0.48), (246.94, 0.35), (293.66, 0.60), (329.63, 0.52), (392.00, 0.70)]),
        (12.0, [(110.00, 0.52), (207.65, 0.40), (261.63, 0.64), (311.13, 0.36), (392.00, 0.68)]),
    ]

    for bar_start, notes in chords:
        for idx_n, (freq, pan) in enumerate(notes):
            # Slight rolled-chord humanization
            roll = idx_n * 0.045
            add_rhodes_note(left, right, bar_start + roll, freq, 3.85 - roll, amp=0.075, pan=pan)
        # Gentle subtle mid-bar melodic touch
        top_freq = notes[-1][0] * 1.5 if bar_start in (0.0, 8.0) else notes[-2][0] * 2.0
        add_rhodes_note(left, right, bar_start + 2.25, top_freq, 1.55, amp=0.032, pan=0.62)

    # Subtle nocturnal Paris terrace air & warm bistro vinyl floor
    b_l = 0.0
    b_r = 0.0
    for i in range(NUM_SAMPLES):
        t = i / SAMPLE_RATE
        breeze = 0.8 + 0.2 * math.sin(2.0 * math.pi * t / DURATION_SEC)
        b_l = 0.985 * b_l + 0.015 * rng.uniform(-1.0, 1.0)
        b_r = 0.985 * b_r + 0.015 * rng.uniform(-1.0, 1.0)
        left[i] += b_l * 0.055 * breeze
        right[i] += b_r * 0.055 * breeze

    # Delicate distant wine-glass clinks
    clinks = [
        (1.9, 2780.0, 4190.0, 0.75, 0.25),
        (6.4, 3120.0, 4680.0, 0.30, 0.70),
        (10.8, 2560.0, 3890.0, 0.65, 0.35),
        (14.7, 2940.0, 4410.0, 0.25, 0.75),
    ]
    for start_t, f1, f2, pan_l, pan_r in clinks:
        start_idx = int(start_t * SAMPLE_RATE)
        clink_len = int(0.8 * SAMPLE_RATE)
        for k in range(clink_len):
            idx = (start_idx + k) % NUM_SAMPLES
            dt = k / SAMPLE_RATE
            env = math.exp(-dt * 9.0) * (1.0 - math.exp(-dt * 450.0))
            tone = 0.65 * math.sin(2.0 * math.pi * f1 * dt) + 0.35 * math.sin(2.0 * math.pi * f2 * dt)
            amp = 0.014 * env * tone
            left[idx] += amp * pan_l
            right[idx] += amp * pan_r

    # Crossfade edges (0.4s) for seamless loop
    fade_samples = int(0.4 * SAMPLE_RATE)
    for k in range(fade_samples):
        alpha = k / fade_samples
        tail_idx = NUM_SAMPLES - fade_samples + k
        left[k] = alpha * left[k] + (1.0 - alpha) * left[tail_idx]
        right[k] = alpha * right[k] + (1.0 - alpha) * right[tail_idx]

    with wave.open(str(OUT_WAV), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for l_val, r_val in zip(left, right):
            li = max(-32767, min(32767, int(l_val * 32767)))
            ri = max(-32767, min(32767, int(r_val * 32767)))
            frames += struct.pack("<hh", li, ri)
        wf.writeframes(bytes(frames))

    # Warm lush EQ + gentle stereo reverb feel + normalized target loudness (-20 LUFS)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(OUT_WAV),
            "-af",
            "highpass=f=85,lowpass=f=5200,aecho=0.8:0.7:45|75:0.25|0.18,loudnorm=I=-20:TP=-3:LRA=7",
            "-b:a",
            "128k",
            str(OUT_MP3),
            "-loglevel",
            "error",
        ],
        check=True,
    )
    OUT_WAV.unlink(missing_ok=True)
    print(f"Generated lounge ambience loop: {OUT_MP3} ({OUT_MP3.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
