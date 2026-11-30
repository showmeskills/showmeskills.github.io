const sampleRate = 16000
export const voiceLimitSeconds = 20

export async function encodeVoice(clip: Blob) {
  const decoder = new OfflineAudioContext(1, 1, sampleRate)
  const audio = await decoder.decodeAudioData(await clip.arrayBuffer())
  const length = Math.min(audio.length, sampleRate * voiceLimitSeconds)
  const channels = Array.from({length: audio.numberOfChannels}, (_, i) => audio.getChannelData(i))
  const wav = new DataView(new ArrayBuffer(44 + 2 * length))
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) wav.setUint8(offset + i, value.charCodeAt(i))
  }
  text(0, 'RIFF')
  wav.setUint32(4, wav.byteLength - 8, true)
  text(8, 'WAVEfmt ')
  wav.setUint32(16, 16, true)
  wav.setUint16(20, 1, true)
  wav.setUint16(22, 1, true)
  wav.setUint32(24, sampleRate, true)
  wav.setUint32(28, sampleRate * 2, true)
  wav.setUint16(32, 2, true)
  wav.setUint16(34, 16, true)
  text(36, 'data')
  wav.setUint32(40, length * 2, true)
  for (let i = 0; i < length; i++) {
    const sample = channels.reduce((sum, channel) => sum + channel[i], 0) / channels.length
    wav.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, sample)) * 32767), true)
  }
  const bytes = new Uint8Array(wav.buffer)
  const chunks = []
  for (let start = 0; start < bytes.length; start += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(start, start + 8192)))
  }
  return btoa(chunks.join(''))
}
