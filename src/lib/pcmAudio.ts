/**
 * Downsamples Float32 audio from sourceSampleRate to 16000 Hz,
 * converts to signed 16-bit little-endian PCM, and encodes as base64.
 */
export function downsampleAndEncodePcm16(
  input: Float32Array,
  sourceSampleRate: number
): string {
  const targetSampleRate = 16000;
  let samples: Float32Array;

  if (sourceSampleRate === targetSampleRate) {
    samples = input;
  } else {
    const ratio = sourceSampleRate / targetSampleRate;
    const outputLength = Math.max(1, Math.floor(input.length / ratio));
    samples = new Float32Array(outputLength);
    for (let i = 0; i < outputLength; i++) {
      const exactIndex = i * ratio;
      const lower = Math.floor(exactIndex);
      const upper = Math.min(input.length - 1, lower + 1);
      const weight = exactIndex - lower;
      samples[i] = input[lower] * (1 - weight) + input[upper] * weight;
    }
  }

  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(i * 2, int16, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const slice = bytes.subarray(offset, offset + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Computes normalized RMS amplitude in [0, 1] for visualizer reactivity.
 */
export function computeRmsLevel(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    sum += s * s;
  }
  const rms = Math.sqrt(sum / samples.length);
  return Math.min(1, rms * 3.8);
}

/**
 * Decodes base64 raw 16-bit little-endian PCM at 24000 Hz into an AudioBuffer.
 */
export function decodeBase64Pcm24ToAudioBuffer(
  ctx: AudioContext,
  base64: string
): AudioBuffer {
  const binary = atob(base64);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const sampleCount = Math.floor(byteLength / 2);
  const audioBuffer = ctx.createBuffer(1, Math.max(1, sampleCount), 24000);
  const channel = audioBuffer.getChannelData(0);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  for (let i = 0; i < sampleCount; i++) {
    channel[i] = view.getInt16(i * 2, true) / 32768;
  }

  return audioBuffer;
}
