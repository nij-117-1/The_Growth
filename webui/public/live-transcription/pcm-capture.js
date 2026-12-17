// public/live-transcription/pcm-capture.js
// AudioWorklet processor for Live Transcription. Forwards each block of mono microphone samples
// to the main thread. Segmenting and upload happen there, not here.
class PcmCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (channel && channel.length) {
      this.port.postMessage(channel.slice(0));
    }
    return true;
  }
}

registerProcessor("pcm-capture", PcmCaptureProcessor);
