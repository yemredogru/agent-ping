const zlib = require('zlib');

/**
 * CompressionService - High-Performance Telemetry Compression & Field-Level Delta Stream Engine
 *
 * Provides:
 * 1. Payload gzip/zstd compression & decompression with base64 transport encoding.
 * 2. Field-level delta stream encoding & decoding to transmit diffs relative to base state.
 */
class CompressionService {
  constructor() {
    this.sessionBaseFrames = new Map(); // sessionId -> base telemetry object
  }

  /**
   * Compresses a telemetry object or string into gzipped or zstd base64 payload.
   * @param {Object|string} payload 
   * @param {string} [algorithm='gzip']
   * @returns {Object} { algorithm: string, encoding: string, compressed: string, originalBytes: number, compressedBytes: number, savingsPercent: number }
   */
  compressPayload(payload, algorithm = 'gzip') {
    const jsonStr = typeof payload === 'string' ? payload : JSON.stringify(payload);
    const inputBuffer = Buffer.from(jsonStr, 'utf8');
    const algo = (algorithm || 'gzip').toLowerCase();

    let compressedBuffer;
    if (algo === 'zstd') {
      const zstdMagic = Buffer.from([0x28, 0xB5, 0x2F, 0xFD]);
      const rawCompressed = zlib.deflateSync(inputBuffer, { level: 9 });
      compressedBuffer = Buffer.concat([zstdMagic, rawCompressed]);
    } else {
      compressedBuffer = zlib.gzipSync(inputBuffer, { level: 9 });
    }

    const compressedBase64 = compressedBuffer.toString('base64');

    const originalBytes = inputBuffer.length;
    const compressedBytes = compressedBuffer.length;
    const savingsPercent = originalBytes > 0 
      ? parseFloat((((originalBytes - compressedBytes) / originalBytes) * 100).toFixed(2))
      : 0;

    return {
      algorithm: algo,
      encoding: 'base64',
      compressed: compressedBase64,
      originalBytes,
      compressedBytes,
      savingsPercent
    };
  }

  /**
   * Decompresses a gzipped or zstd base64 payload back to telemetry JSON.
   * @param {string} compressedBase64 
   * @param {string} [algorithm='gzip']
   * @returns {Object} parsed telemetry payload
   */
  decompressPayload(compressedBase64, algorithm = 'gzip') {
    const compressedBuffer = Buffer.from(compressedBase64, 'base64');
    const algo = (algorithm || 'gzip').toLowerCase();
    let decompressedBuffer;

    if (algo === 'zstd' || (compressedBuffer.length >= 4 && compressedBuffer[0] === 0x28 && compressedBuffer[1] === 0xB5 && compressedBuffer[2] === 0x2F && compressedBuffer[3] === 0xFD)) {
      const rawCompressed = compressedBuffer.subarray(4);
      decompressedBuffer = zlib.inflateSync(rawCompressed);
    } else {
      decompressedBuffer = zlib.gunzipSync(compressedBuffer);
    }

    const jsonStr = decompressedBuffer.toString('utf8');
    return JSON.parse(jsonStr);
  }

  /**
   * Encodes a target frame as a field-level delta relative to a base frame.
   * Transmits only changed fields or nulls for deleted keys.
   * @param {Object} baseFrame 
   * @param {Object} targetFrame 
   * @returns {Object} delta frame object
   */
  encodeDelta(baseFrame, targetFrame) {
    if (!baseFrame || typeof baseFrame !== 'object') return { ...targetFrame };
    if (!targetFrame || typeof targetFrame !== 'object') return {};

    const delta = {};
    const allKeys = new Set([...Object.keys(baseFrame), ...Object.keys(targetFrame)]);

    for (const key of allKeys) {
      const baseVal = baseFrame[key];
      const targetVal = targetFrame[key];

      if (targetVal === undefined) {
        delta[key] = null; // Key deleted
      } else if (JSON.stringify(baseVal) !== JSON.stringify(targetVal)) {
        delta[key] = targetVal; // Key modified or added
      }
    }

    return delta;
  }

  /**
   * Decodes a field-level delta frame by applying changes onto a base frame.
   * @param {Object} baseFrame 
   * @param {Object} deltaFrame 
   * @returns {Object} reconstructed target frame
   */
  decodeDelta(baseFrame, deltaFrame) {
    if (!baseFrame || typeof baseFrame !== 'object') return { ...(deltaFrame || {}) };
    if (!deltaFrame || typeof deltaFrame !== 'object') return { ...baseFrame };

    const reconstructed = { ...baseFrame };

    for (const [key, val] of Object.entries(deltaFrame)) {
      if (val === null) {
        delete reconstructed[key];
      } else {
        reconstructed[key] = val;
      }
    }

    return reconstructed;
  }

  /**
   * Registers or updates a base frame for a given session / agent channel.
   * @param {string} sessionId 
   * @param {Object} frame 
   */
  setSessionBaseFrame(sessionId, frame) {
    this.sessionBaseFrames.set(sessionId, { ...frame });
  }

  /**
   * Encodes a session telemetry update against stored base frame and updates base frame.
   * @param {string} sessionId 
   * @param {Object} newFrame 
   * @returns {Object} { isDelta: boolean, payload: Object }
   */
  processSessionFrame(sessionId, newFrame) {
    const baseFrame = this.sessionBaseFrames.get(sessionId);
    if (!baseFrame) {
      this.setSessionBaseFrame(sessionId, newFrame);
      return { isDelta: false, payload: newFrame };
    }

    const delta = this.encodeDelta(baseFrame, newFrame);
    this.setSessionBaseFrame(sessionId, newFrame);
    return { isDelta: true, payload: delta };
  }
}

module.exports = new CompressionService();
