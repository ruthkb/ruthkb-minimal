// Runs the model away from the page, so that the page never freezes. The model is fetched once and
// kept in the browser's own cache; the picture stays here.
import { open, prepare, look } from "./eye.js";

const MODEL = "https://huggingface.co/onnx-community/siglip2-base-patch16-224-ONNX/resolve/dedd1e35000301332db9d8d769b3c0f9d5af72ad/onnx/vision_model_q4.onnx";
const SIZE = 63267466, SHELF = "siglip2-q4", QUIET = 12000;
let ready;

async function fetched() {
  const kept = await caches.match(MODEL, { cacheName: SHELF }).catch(() => null);  // private windows may refuse
  if (kept) return kept.arrayBuffer();
  const all = new Uint8Array(SIZE);
  let n = 0;
  for (let left = 4; n < SIZE;) {  // a connection that drops, or goes quiet, goes on from where it stopped
    const from = n, stop = new AbortController();
    let quiet;
    const heard = () => { clearTimeout(quiet); quiet = setTimeout(() => stop.abort(), QUIET); };
    heard();
    try {
      const r = await fetch(MODEL, { signal: stop.signal, referrerPolicy: "no-referrer", headers: n ? { Range: `bytes=${n}-` } : {} });
      if (!r.ok) throw Error(`model ${r.status}`);
      if (n && r.status !== 206) n = 0;
      const stream = r.body.getReader();
      for (;;) {
        const { done, value } = await stream.read();
        if (done) break;
        heard();
        if (n + value.length > SIZE) throw Error("model size");
        all.set(value, n);
        n += value.length;
        postMessage({ part: n / SIZE });
      }
      if (n < SIZE) throw Error("model cut short");
    } catch (e) {
      if (n > from) left = 4;
      if (!--left) throw e;
      await new Promise((ok) => setTimeout(ok, 1500));
    } finally { clearTimeout(quiet); }
  }
  await caches.open(SHELF).then((c) => c.put(MODEL, new Response(all))).catch(() => caches.delete(SHELF).catch(() => {}));
  return all.buffer;
}

onmessage = async ({ data: { id, picture } }) => {
  try {
    ready ??= fetched().then((m) => { postMessage({ part: 1 }); return open(m); });
    await ready;
    postMessage({ id, vector: await look(prepare(picture)) });
  } catch (e) {
    ready = undefined;
    postMessage({ id, error: String(e?.message ?? e) });
  }
};
