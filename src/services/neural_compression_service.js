const { StorageAdapter } = require('../db/storage_adapter');

class NeuralCompressionService {
  async compressTelemetry(workspaceId, { source_agent_id = 'agent_main', raw_payload = '', quantization_level = 8 }) {
    const compressionId = `ncomp_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const originalSizeBytes = Buffer.byteLength(typeof raw_payload === 'string' ? raw_payload : JSON.stringify(raw_payload || {}), 'utf8') || 1024;
    
    // Simulate neural vector quantization and entropy coding compression (10x to 50x reduction ratio)
    const factor = Math.max(10, Math.min(50, Math.round(15 + quantization_level * 2)));
    const compressedSizeBytes = Math.max(1, Math.round(originalSizeBytes / factor));
    const compressionRatio = Math.round((originalSizeBytes / compressedSizeBytes) * 100) / 100;
    const entropyLossiness = Math.round((0.001 * (10 - Math.min(quantization_level, 10))) * 10000) / 10000;

    const record = {
      workspace_id: workspaceId || 'default',
      compression_id: compressionId,
      source_agent_id: source_agent_id,
      original_size_bytes: originalSizeBytes,
      compressed_size_bytes: compressedSizeBytes,
      compression_ratio: compressionRatio,
      entropy_lossiness: entropyLossiness,
      compressed_vector_payload: `nvec_quantized_${quantization_level}bit_${compressedSizeBytes}b`,
      status: 'COMPRESSED',
      created_at: new Date().toISOString()
    };

    await StorageAdapter.saveNeuralCompressionRecord(record);
    return record;
  }

  async getCompressionStats(workspaceId) {
    const records = await StorageAdapter.getNeuralCompressionRecords({ workspace_id: workspaceId });
    const count = records.length;
    const totalOriginal = records.reduce((acc, r) => acc + (r.original_size_bytes || 0), 0);
    const totalCompressed = records.reduce((acc, r) => acc + (r.compressed_size_bytes || 0), 0);
    const avgRatio = count ? records.reduce((acc, r) => acc + (r.compression_ratio || 1.0), 0) / count : 1.0;
    const avgLossiness = count ? records.reduce((acc, r) => acc + (r.entropy_lossiness || 0.0), 0) / count : 0.0;

    return {
      workspace_id: workspaceId || 'default',
      total_compressed_records: count,
      total_original_bytes: totalOriginal,
      total_compressed_bytes: totalCompressed,
      bytes_saved: totalOriginal - totalCompressed,
      average_compression_ratio: Math.round(avgRatio * 100) / 100,
      average_entropy_lossiness: Math.round(avgLossiness * 10000) / 10000,
      status: 'OPTIMAL'
    };
  }
}

module.exports = new NeuralCompressionService();
