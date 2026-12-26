// all-MiniLM-L6-v2 (Apache-2.0), a 23 MB open model that turns text into numbers that say how close two meanings are.
// It runs in the browser. Nothing typed here is sent anywhere.
let ready: Promise<(texts: string[]) => Promise<number[][]>> | undefined;

export function embedder() {
  return (ready ??= (async () => {
    const url = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
    const { pipeline } = await import(url);
    const model = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8" });
    return async (texts: string[]) => (await model(texts, { pooling: "mean", normalize: true })).tolist() as number[][];
  })().catch((e) => { ready = undefined; throw e; }));
}
export const closeness = (a: number[], b: number[]) => a.reduce((t, x, i) => t + x * b[i], 0);
