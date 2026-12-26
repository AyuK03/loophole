"""Records every spoken line with Kokoro, an open voice model (Apache-2.0). macOS only, for the audio encoder.

    pip install kokoro-onnx soundfile
    node -e 'import("./web/src/lines.ts").then(m => console.log(JSON.stringify(m.LINES)))' | python voice/record.py MODEL_DIR
"""
import json, os, subprocess, sys, tempfile
import soundfile
from kokoro_onnx import Kokoro

VOICES = {"guide": ("af_heart", 0.92), "dodge": ("am_puck", 0.98)}
models = sys.argv[1]
kokoro = Kokoro(f"{models}/kokoro.onnx", f"{models}/voices.bin")
for name, (who, line) in json.load(sys.stdin).items():
    voice, speed = VOICES[who]
    sound, rate = kokoro.create(line, voice=voice, speed=speed, lang="en-us")
    with tempfile.TemporaryDirectory() as tmp:
        soundfile.write(f"{tmp}/a.wav", sound, rate)
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "64000", f"{tmp}/a.wav", f"web/voice/{name}.m4a"], check=True)
    print(name, f"{len(sound) / rate:.1f}s", os.path.getsize(f"web/voice/{name}.m4a") // 1000, "KB", flush=True)
