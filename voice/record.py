"""Records the demo's narration with Kokoro, an open voice model (Apache-2.0). macOS only, for the audio encoder.

    pip install kokoro-onnx soundfile
    node -e 'import("./web/src/script.ts").then(s => console.log(JSON.stringify(s.SCENES.map(x => x.say))))' | python voice/record.py MODEL_DIR
"""
import json, os, subprocess, sys, tempfile
import soundfile
from kokoro_onnx import Kokoro

models = sys.argv[1]
kokoro = Kokoro(f"{models}/kokoro.onnx", f"{models}/voices.bin")
for i, line in enumerate(json.load(sys.stdin), 1):
    sound, rate = kokoro.create(line, voice="af_heart", speed=0.84, lang="en-us")
    with tempfile.TemporaryDirectory() as tmp:
        soundfile.write(f"{tmp}/a.wav", sound, rate)
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "64000", f"{tmp}/a.wav", f"web/voice/{i}.m4a"], check=True)
    print(i, f"{len(sound) / rate:.1f}s", os.path.getsize(f"web/voice/{i}.m4a") // 1000, "KB", flush=True)
