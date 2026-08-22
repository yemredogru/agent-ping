const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const jsonPath = path.join(__dirname, '../docs/openapi.json');
const yamlPath = path.join(__dirname, '../docs/openapi.yaml');

const doc = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

doc.info.version = '4.2.0';
doc.info.description = 'Comprehensive, real-time Application Performance Monitoring (APM), Heartbeat Monitor, Autonomous Multi-Agent Gateway, Multi-LLM Protocol Router, Swarm Governance & Loop Deadlock Prevention, Autonomous Federated Multi-Cloud Telemetry Mesh & Real-Time Security Attestation Engine for multi-agent systems, LLM token tracking, ReAct loop detection, circuit breakers, W3C Trace Context (traceparent/tracestate), Enterprise Edge Proxy Fabric, Cross-Language SDK Suite (@agent-ping/sdk Node/TS & agent-ping-sdk Python), Multi-DB storage abstraction (PostgresDriver, MemoryDriver), and zero-trust mesh attestation.';

// Ensure tags array exists
if (!Array.isArray(doc.tags)) {
  doc.tags = [];
}

const newTags = [
  {
    name: 'Federated Multi-Cloud Mesh (v4.2)',
    description: 'Multi-cloud telemetry event streaming, cross-region vector clock synchronization & node registry across AWS, GCP, Azure, and On-Prem.'
  },
  {
    name: 'Security Attestation Engine (v4.2)',
    description: 'Real-time cryptographic attestation verification, node identity validation & rogue node detection.'
  }
];

newTags.forEach(tag => {
  if (!doc.tags.some(t => t.name === tag.name)) {
    doc.tags.push(tag);
  }
});

// Define v4.2.0 Paths
doc.paths['/api/v4.2/federated-mesh/nodes/register'] = {
  post: {
    summary: 'Register Multi-Cloud Mesh Node',
    description: 'Registers a multi-cloud telemetry mesh node across AWS, GCP, Azure, or On-Prem environments with region and capacity weights.',
    operationId: 'registerFederatedMeshNodeV42',
    tags: ['Federated Multi-Cloud Mesh (v4.2)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/FederatedMeshNodeRegistrationRequest' },
          example: {
            node_id: 'node-aws-us-east-1',
            endpoint: 'http://aws-mesh-01.internal:3000',
            cluster_id: 'cluster_us_east',
            region: 'us-east-1',
            cloud_provider: 'AWS',
            weight: 1.5
          }
        }
      }
    },
    responses: {
      '201': {
        description: 'Multi-cloud mesh node registered successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/FederatedMeshNodeRegistrationResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v4.2/federated-mesh/sync'] = {
  post: {
    summary: 'Synchronize Multi-Cloud Telemetry Event Stream & Vector Clock',
    description: 'Synchronizes telemetry event streams across federated multi-cloud clusters using cross-region vector clock state.',
    operationId: 'syncFederatedMeshV42',
    tags: ['Federated Multi-Cloud Mesh (v4.2)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/FederatedMeshSyncRequest' },
          example: {
            cluster_id: 'cluster_us_east',
            region_id: 'us-east-1',
            vector_clock: { 'us-east-1': 42, 'eu-west-1': 18, 'ap-southeast-1': 9 },
            events: [
              { event_id: 'evt_1001', type: 'AGENT_PING', timestamp: '2026-08-22T14:00:00Z' }
            ]
          }
        }
      }
    },
    responses: {
      '200': {
        description: 'Multi-cloud telemetry event stream synchronized successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/FederatedMeshSyncResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v4.2/federated-mesh/topology'] = {
  get: {
    summary: 'Get Multi-Cloud Mesh Topology & Vector Clock Status',
    description: 'Retrieves multi-cloud mesh topology, active cluster nodes, and vector clock sync state.',
    operationId: 'getFederatedMeshTopologyV42',
    tags: ['Federated Multi-Cloud Mesh (v4.2)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      {
        name: 'cluster_id',
        in: 'query',
        required: false,
        schema: { type: 'string', default: 'all' },
        description: 'Filter topology by cluster ID'
      }
    ],
    responses: {
      '200': {
        description: 'Multi-cloud mesh topology retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/FederatedMeshTopologyResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v4.2/attestation/verify'] = {
  post: {
    summary: 'Verify Security Attestation Token & Check Rogue Nodes',
    description: 'Performs real-time cryptographic verification of node/agent attestation tokens and checks for rogue node intrusions.',
    operationId: 'verifySecurityAttestationV42',
    tags: ['Security Attestation Engine (v4.2)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/AttestationVerificationRequest' },
          example: {
            token: 'attest_v42_signed_jwt_token_hash_value',
            agent_id: 'crewai-researcher-agent-01',
            workspace_id: 'ws_prod_01'
          }
        }
      }
    },
    responses: {
      '200': {
        description: 'Cryptographic attestation token verified successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AttestationVerificationResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v4.2/attestation/tokens/issue'] = {
  post: {
    summary: 'Issue Cryptographic Attestation Token',
    description: 'Issues a signed cryptographic attestation token for agent identity and capability verification.',
    operationId: 'issueAttestationTokenV42',
    tags: ['Security Attestation Engine (v4.2)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/AttestationTokenIssueRequest' },
          example: {
            agent_id: 'paperclip-swe-agent-02',
            target_agent_id: 'mesh-gateway-01',
            workspace_id: 'ws_prod_01',
            scope: 'read_write',
            ttl_seconds: 3600
          }
        }
      }
    },
    responses: {
      '201': {
        description: 'Cryptographic attestation token issued successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AttestationTokenIssueResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v4.2/attestation/rogue-nodes'] = {
  get: {
    summary: 'List Rogue Nodes and Attestation Violations',
    description: 'Retrieves flagged rogue nodes, unverified agent identities, and security attestation violation logs.',
    operationId: 'getRogueNodesV42',
    tags: ['Security Attestation Engine (v4.2)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Rogue nodes and security attestation violation logs retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RogueNodesResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v4.2/health'] = {
  get: {
    summary: 'Check v4.2.0 Telemetry Mesh & Attestation Engine Health',
    description: 'Returns health status for v4.2.0 multi-cloud telemetry mesh, vector clock sync, and attestation engine.',
    operationId: 'getV42Health',
    tags: ['Federated Multi-Cloud Mesh (v4.2)'],
    responses: {
      '200': {
        description: 'v4.2.0 Telemetry Mesh and Attestation Engine components are healthy',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/V42HealthResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

// Add Schemas to components.schemas
doc.components.schemas.FederatedMeshNodeRegistrationRequest = {
  type: 'object',
  required: ['node_id'],
  properties: {
    node_id: { type: 'string', example: 'node-aws-us-east-1' },
    endpoint: { type: 'string', example: 'http://aws-mesh-01.internal:3000' },
    cluster_id: { type: 'string', example: 'cluster_us_east' },
    region: { type: 'string', example: 'us-east-1' },
    cloud_provider: { type: 'string', enum: ['AWS', 'GCP', 'Azure', 'On-Prem'], example: 'AWS' },
    weight: { type: 'number', example: 1.5 }
  }
};

doc.components.schemas.FederatedMeshNodeRegistrationResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    version: { type: 'string', example: '4.2.0' },
    node: {
      type: 'object',
      properties: {
        node_id: { type: 'string', example: 'node-aws-us-east-1' },
        cluster_id: { type: 'string', example: 'cluster_us_east' },
        endpoint: { type: 'string', example: 'http://aws-mesh-01.internal:3000' },
        region: { type: 'string', example: 'us-east-1' },
        cloud_provider: { type: 'string', example: 'AWS' },
        weight: { type: 'number', example: 1.5 },
        status: { type: 'string', example: 'ONLINE' },
        registered_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.FederatedMeshSyncRequest = {
  type: 'object',
  properties: {
    cluster_id: { type: 'string', example: 'cluster_us_east' },
    region_id: { type: 'string', example: 'us-east-1' },
    vector_clock: {
      type: 'object',
      additionalProperties: { type: 'integer' },
      example: { 'us-east-1': 42, 'eu-west-1': 18, 'ap-southeast-1': 9 }
    },
    events: {
      type: 'array',
      items: { type: 'object' }
    }
  }
};

doc.components.schemas.FederatedMeshSyncResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    version: { type: 'string', example: '4.2.0' },
    cluster_id: { type: 'string', example: 'cluster_us_east' },
    region_id: { type: 'string', example: 'us-east-1' },
    vector_clock: { type: 'object' },
    synced_events: { type: 'integer', example: 1 },
    sync: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'FEDERATED_SYNC_COMPLETE' },
        cluster_id: { type: 'string', example: 'cluster_us_east' },
        synced_at: { type: 'string', format: 'date-time' },
        total_nodes: { type: 'integer', example: 4 },
        online_nodes: { type: 'integer', example: 4 }
      }
    }
  }
};

doc.components.schemas.FederatedMeshTopologyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    version: { type: 'string', example: '4.2.0' },
    topology: {
      type: 'object',
      properties: {
        mesh_version: { type: 'string', example: 'v4.2.0-FederatedMesh' },
        total_clusters: { type: 'integer', example: 3 },
        total_nodes: { type: 'integer', example: 4 },
        cloud_providers: { type: 'array', items: { type: 'string' } },
        vector_clock_sync_state: { type: 'string', example: 'SYNCHRONIZED' },
        nodes: { type: 'array', items: { type: 'object' } }
      }
    }
  }
};

doc.components.schemas.AttestationVerificationRequest = {
  type: 'object',
  properties: {
    token: { type: 'string', example: 'attest_v42_signed_jwt_token_hash_value' },
    agent_id: { type: 'string', example: 'crewai-researcher-agent-01' },
    workspace_id: { type: 'string', example: 'ws_prod_01' }
  }
};

doc.components.schemas.AttestationVerificationResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    version: { type: 'string', example: '4.2.0' },
    verification: {
      type: 'object',
      properties: {
        valid: { type: 'boolean', example: true },
        agentId: { type: 'string', example: 'crewai-researcher-agent-01' },
        attestation: { type: 'object' }
      }
    },
    rogue_node_detected: { type: 'boolean', example: false }
  }
};

doc.components.schemas.AttestationTokenIssueRequest = {
  type: 'object',
  required: ['agent_id'],
  properties: {
    agent_id: { type: 'string', example: 'paperclip-swe-agent-02' },
    target_agent_id: { type: 'string', example: 'mesh-gateway-01' },
    workspace_id: { type: 'string', example: 'ws_prod_01' },
    scope: { type: 'string', example: 'read_write' },
    ttl_seconds: { type: 'integer', example: 3600 }
  }
};

doc.components.schemas.AttestationTokenIssueResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    version: { type: 'string', example: '4.2.0' },
    workspace_id: { type: 'string', example: 'ws_prod_01' },
    attestation_token: {
      type: 'object',
      properties: {
        token: { type: 'string', example: 'attest_token_8f9e2a4b' },
        issuerAgentId: { type: 'string', example: 'paperclip-swe-agent-02' },
        targetAgentId: { type: 'string', example: 'mesh-gateway-01' },
        scope: { type: 'string', example: 'read_write' },
        expires_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.RogueNodesResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    version: { type: 'string', example: '4.2.0' },
    rogue_nodes_count: { type: 'integer', example: 0 },
    rogue_nodes: { type: 'array', items: { type: 'object' } },
    security_status: { type: 'string', example: 'HEALTHY' }
  }
};

doc.components.schemas.V42HealthResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'healthy' },
    version: { type: 'string', example: '4.2.0' },
    components: {
      type: 'object',
      properties: {
        federated_multi_cloud_mesh: { type: 'string', example: 'active' },
        security_attestation_engine: { type: 'string', example: 'active' },
        rogue_node_detector: { type: 'string', example: 'active' },
        vector_clock_synchronizer: { type: 'string', example: 'active' }
      }
    },
    timestamp: { type: 'string', format: 'date-time' }
  }
};

fs.writeFileSync(jsonPath, JSON.stringify(doc, null, 2), 'utf8');
const yamlString = yaml.dump(doc, { indent: 2, lineWidth: -1 });
fs.writeFileSync(yamlPath, yamlString, 'utf8');

console.log('Successfully updated docs/openapi.json and docs/openapi.yaml to v4.2.0!');
