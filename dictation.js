const button = document.querySelector('#dictate');
const status = document.querySelector('#dictation-status');
const composer = document.querySelector('#composer');

let worker;
let active;
function showRecording(recording) {
  const label = recording ? 'Stop recording' : 'Start recording';
  button.dataset.recording = String(recording);
  button.setAttribute('aria-label', label);
  button.title = label;
}

function updateDraft(run, text) {
  composer.value = [run.draft.trimEnd(), text].filter(Boolean).join(' ');
  composer.scrollLeft = composer.scrollWidth;
}

function stopMicrophone(run) {
  run.stream?.getTracks().forEach(track => track.stop());
  run.node?.port.close();
  if (run.context && run.context.state !== 'closed') void run.context.close().catch(() => {});
}

function finish(run, message, focus = false) {
  clearTimeout(run.flushTimeout);
  stopMicrophone(run);
  active = undefined;
  composer.readOnly = false;
  showRecording(false);
  button.disabled = false;
  status.textContent = message;
  if (focus) composer.focus();
}

function fail(run, error) {
  worker?.terminate();
  worker = undefined;
  finish(run, error.name === 'NotAllowedError' ? 'Microphone access was denied.' : error.message);
}

function stop(run) {
  button.disabled = true;
  status.textContent = 'Finishing transcription…';
  let flushed = false;
  const complete = () => {
    if (flushed || active !== run) return;
    flushed = true;
    clearTimeout(run.flushTimeout);
    stopMicrophone(run);
    worker.postMessage({ type: 'stop' });
  };
  run.onFlushed = complete;
  run.flushTimeout = setTimeout(complete, 500);
  run.node.port.postMessage('flush');
}

button.addEventListener('click', async () => {
  if (active) {
    stop(active);
    return;
  }
  const run = { draft: composer.value, lang: document.documentElement.dir === 'rtl' ? 'fa' : 'en' };
  active = run;
  button.disabled = true;
  composer.readOnly = true;
  status.textContent = 'Loading TinyASR…';
  try {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) {
      throw new Error('Dictation requires a supported browser on localhost or HTTPS.');
    }
    run.context = new AudioContext();
    const audioReady = Promise.all([
      run.context.resume(),
      run.context.audioWorklet.addModule(new URL('./dictation-mic.js', import.meta.url))
    ]);
    worker ||= new Worker(new URL('./tinyasr-worker.js', import.meta.url));
    const modelReady = new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (data.type === 'ready') resolve();
        if (data.type === 'error') reject(new Error(data.text));
      };
      worker.onerror = () => reject(new Error('Could not start the TinyASR worker.'));
      worker.postMessage({ type: 'start', lang: run.lang });
    });
    await Promise.all([audioReady, modelReady]);
    status.textContent = 'Waiting for microphone…';
    run.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const source = run.context.createMediaStreamSource(run.stream);
    run.node = new AudioWorkletNode(run.context, 'dictation-mic');
    worker.onmessage = ({ data }) => {
      if (data.type === 'error') {
        fail(run, new Error(data.text));
        return;
      }
      updateDraft(run, data.text);
      if (data.type === 'done') {
        finish(run, data.text ? 'Press Enter to add the task.' : 'No speech detected.', true);
      }
    };
    worker.onerror = () => fail(run, new Error('The TinyASR worker stopped responding.'));
    run.node.onprocessorerror = () => fail(run, new Error('Microphone audio processing stopped.'));
    run.node.port.onmessage = ({ data }) => {
      if (data.type === 'flushed') run.onFlushed?.();
      else worker.postMessage(data, [data.samples.buffer]);
    };
    source.connect(run.node);
    run.node.connect(run.context.destination);
    showRecording(true);
    button.disabled = false;
    status.textContent = 'Listening…';
  } catch (error) {
    fail(run, error);
  }
});
