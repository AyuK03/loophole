#!/bin/sh
# Compiles the C++ engine to WebAssembly. Needs Zig 0.17 (set ZIG if it is not on your PATH).
set -e
cd "$(dirname "$0")"
${ZIG:-zig} c++ -std=c++20 -O3 -target wasm32-freestanding -fno-exceptions -fno-rtti -nostdlib -Wall -Wextra -Werror \
  -Wl,--no-entry -Wl,--strip-all -o web/engine.wasm engine/wasm.cpp
