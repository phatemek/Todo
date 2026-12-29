class DictationMic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.phase = 0;
    this.previous = 0;
    this.samples = [];
    this.stopped = false;
    this.port.onmessage = () => {
      this.stopped = true;
      this.sendSamples();
      this.port.postMessage({ type: 'flushed' });
    };
  }

  sendSamples() {
    if (!this.samples.length) return;
    const samples = Float32Array.from(this.samples);
    this.samples = [];
    this.port.postMessage({ type: 'audio', samples }, [samples.buffer]);
  }

  process(inputs) {
    if (this.stopped) return false;
    const channel = inputs[0][0];
    if (!channel) return true;
    for (const sample of channel) {
      this.phase += 16000;
      while (this.phase >= sampleRate) {
        this.phase -= sampleRate;
        this.samples.push(sample + (this.previous - sample) * this.phase / 16000);
      }
      this.previous = sample;
    }
    if (this.samples.length >= 1280) this.sendSamples();
    return true;
  }
}

registerProcessor('dictation-mic', DictationMic);
