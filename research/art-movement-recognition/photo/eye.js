// The image half of SigLIP 2, in the browser. The picture is prepared as in training: stretched to
// 224 x 224 with a smoothed bilinear filter (Pillow's), then scaled to -1..1. Checked against the
// Python embeddings of the same files.

const RUNTIME = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.0/dist/";
const SIDE = 224;

/** How much each source pixel counts for each of `out` pixels: the triangle filter of Pillow. */
function filter(from, out) {
  const scale = from / out, reach = Math.max(scale, 1), rows = [];
  for (let i = 0; i < out; i++) {
    const c = (i + 0.5) * scale, lo = Math.max(0, Math.floor(c - reach + 0.5)), hi = Math.min(from, Math.floor(c + reach + 0.5));
    const w = [];
    let sum = 0;
    for (let x = lo; x < hi; x++) { const v = Math.max(0, 1 - Math.abs((x + 0.5 - c) / reach)); w.push(v); sum += v; }
    rows.push([lo, w.map((v) => v / sum)]);
  }
  return rows;
}

/** RGBA pixels -> the 1 x 3 x 224 x 224 numbers the model reads. */
export function prepare({ data, width, height }) {
  const mid = new Float32Array(height * SIDE * 3), out = new Float32Array(3 * SIDE * SIDE);
  const fx = filter(width, SIDE), fy = filter(height, SIDE);
  for (let y = 0; y < height; y++) for (let i = 0; i < SIDE; i++) {
    const [lo, w] = fx[i];
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let k = 0, p = (y * width + lo) * 4 + c; k < w.length; k++, p += 4) s += w[k] * data[p];
      mid[(y * SIDE + i) * 3 + c] = Math.round(s);
    }
  }
  for (let j = 0; j < SIDE; j++) {
    const [lo, w] = fy[j];
    for (let i = 0; i < SIDE; i++) for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let k = 0, p = (lo * SIDE + i) * 3 + c; k < w.length; k++, p += SIDE * 3) s += w[k] * mid[p];
      out[(c * SIDE + j) * SIDE + i] = Math.round(s) / 127.5 - 1;
    }
  }
  return out;
}

let ort, session;

/** model: the .onnx file as an ArrayBuffer. */
export async function open(model, runtime = RUNTIME) {
  ort = await import(runtime + "ort.wasm.min.mjs");
  ort.env.wasm.wasmPaths = runtime;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? 4 : 1;
  session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"] });
}

/** Prepared picture -> 768 numbers of length 1. */
export async function look(pixels) {
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", pixels, [1, 3, SIDE, SIDE]) });
  const v = Float32Array.from((out.pooler_output ?? out[session.outputNames.at(-1)]).data), n = Math.hypot(...v);
  return v.map((x) => x / n);
}
