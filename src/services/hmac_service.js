/**
 * HMAC Verification Service
 * Fast, timing-safe cryptographic signature verification for audit logs & webhooks
 */

const crypto = require('crypto');

/**
 * Generates an HMAC signature for given payload string or object
 */
function generateSignature(payload, secret, algorithm = 'sha256') {
  const dataString = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const hmac = crypto.createHmac(algorithm, secret);
  hmac.update(dataString);
  return hmac.digest('hex');
}

/**
 * Verifies HMAC signature with constant-time comparison
 */
function verifySignature(payload, signature, secret, algorithm = 'sha256') {
  const startTime = process.hrtime.bigint();

  try {
    const expectedSignature = generateSignature(payload, secret, algorithm);
    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const providedBuf = Buffer.from(signature || '', 'utf8');

    let isValid = false;
    if (expectedBuf.length === providedBuf.length) {
      isValid = crypto.timingSafeEqual(expectedBuf, providedBuf);
    }

    const endTime = process.hrtime.bigint();
    const latencyMs = Number(endTime - startTime) / 1000000;

    return {
      valid: isValid,
      latency_ms: Math.round(latencyMs * 1000) / 1000
    };
  } catch (err) {
    const endTime = process.hrtime.bigint();
    const latencyMs = Number(endTime - startTime) / 1000000;
    return {
      valid: false,
      error: err.message,
      latency_ms: Math.round(latencyMs * 1000) / 1000
    };
  }
}

module.exports = {
  generateSignature,
  verifySignature
};
