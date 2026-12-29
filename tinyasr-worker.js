// WebAssembly ABI documented by https://github.com/dkaraush/tinyasr/blob/8bdecc4d2bdd3eb53f3c7961372f8b102ea86dd0/include/tinyasr.h
const assetsUrl = new URL('./tinyasr-assets/', self.location.href);
const packs = new Map([['fa', 'fa'], ['en', 'en-ru-uk']]);
const models = new Map();
const decoder = new TextDecoder();
let runtime;

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`TinyASR download failed (HTTP ${response.status}).`);
  const buffer = await response.arrayBuffer();
  const header = new Uint8Array(buffer);
  if (header[0] !== 0x1f || header[1] !== 0x8b) return buffer;
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

function readString(engine, pointer) {
  const bytes = new Uint8Array(engine.memory.buffer);
  return decoder.decode(bytes.subarray(pointer, bytes.indexOf(0, pointer)));
}

function withBytes(engine, bytes, use) {
  const pointer = engine.tinyasr_alloc(bytes.byteLength);
  try {
    new Uint8Array(engine.memory.buffer, pointer, bytes.byteLength).set(bytes);
    return use(pointer, bytes.byteLength);
  } finally {
    engine.tinyasr_dealloc(pointer, bytes.byteLength);
  }
}

function checkedPointer(engine, create) {
  return withBytes(engine, new Uint8Array(512), (error, length) => {
    const pointer = create(error, length);
    if (!pointer) throw new Error(readString(engine, error) || 'TinyASR could not start.');
    return pointer;
  });
}

async function load(lang) {
  if (!packs.has(lang)) throw new Error('Unsupported dictation language.');
  if (!runtime) {
    const [wasm, vad] = await Promise.all([
      download(new URL('tinyasr.wasm', assetsUrl)),
      download(new URL('silero_vad.onnx.gz', assetsUrl))
    ]);
    const { instance } = await WebAssembly.instantiate(wasm, { env: { now: () => performance.now() / 1000 } });
    runtime = { engine: instance.exports, vad: new Uint8Array(vad) };
  }
  if (models.has(lang)) return;
  const { engine, vad } = runtime;
  const model = new Uint8Array(await download(new URL(packs.get(lang) + '.tzf.gz', assetsUrl)));
  models.set(lang, withBytes(engine, model, (data, size) =>
    withBytes(engine, vad, (voice, voiceSize) => checkedPointer(engine, (error, errorSize) =>
      engine.tinyasr_load(data, size, voice, voiceSize, error, errorSize)))));
}

let session = 0;
let committed = [];
let provisional = [];

function applyEvents(pointer) {
  const events = JSON.parse(readString(runtime.engine, pointer));
  for (const event of events) {
    if (event.type === 'partial') {
      provisional = [...event.open, ...event.tail];
    } else if (event.type === 'commit' || event.type === 'replace') {
      committed = event.type === 'replace' ? event.words : committed.concat(event.words);
      provisional = [];
    }
  }
  return [...committed, ...provisional]
    .map((word, i) => (i && !word.join ? ' ' : '') + word.text).join('').trim();
}

self.onmessage = async ({ data: { type, lang, samples } }) => {
  try {
    if (type === 'start') {
      await load(lang);
      const { engine } = runtime;
      const language = new TextEncoder().encode(lang + '\0');
      session = withBytes(engine, language, code => checkedPointer(engine, (error, size) =>
        engine.tinyasr_session_new(models.get(lang), code, engine.tinyasr_clock(), 1, 0, error, size)));
      committed = [];
      provisional = [];
      self.postMessage({ type: 'ready' });
      return;
    }
    if (!session) return;
    const { engine } = runtime;
    if (type === 'audio') {
      const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
      const text = withBytes(engine, bytes, pointer =>
        applyEvents(engine.tinyasr_session_push(session, pointer, samples.length)));
      self.postMessage({ type: 'partial', text });
    } else if (type === 'stop') {
      const text = applyEvents(engine.tinyasr_session_finish(session));
      engine.tinyasr_session_free(session);
      session = 0;
      self.postMessage({ type: 'done', text });
    }
  } catch (error) {
    if (session) runtime.engine.tinyasr_session_free(session);
    session = 0;
    self.postMessage({ type: 'error', text: error.message });
  }
};
