import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath('.'))

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

def test_python_sdk(server_url):
    print(f"[Python SDK] Testing Python SDK against {server_url}...")
    from src.client.agent_ping_sdk import AgentPingClient, AsyncAgentPingClient, send_telemetry_ping, async_send_telemetry_ping

    # 1. Sync AgentPingClient tests
    print("  1. Testing Sync AgentPingClient...")
    client = AgentPingClient(base_url=server_url, workspace_id="ws_py_test")
    # 1. Health check
    health = client.get_health()
    assert health["status"] == "healthy"
    assert health["version"] == "4.0.0"

    ping_res = client.send_ping(
        agent_name="py-agent-sync",
        model="gpt-4o",
        prompt_tokens=1000,
        completion_tokens=500,
        task_id="py_task_01"
    )
    assert ping_res["status"] == "success"
    assert ping_res["data"]["metrics"]["total_tokens"] == 1500

    bcast_res = client.broadcast(
        event_type="LOG_STREAM",
        message="Python Sync Broadcast Test",
        agent_id="py-agent-sync"
    )
    assert bcast_res["status"] == "success"

    replay_res = client.start_telemetry_replay({"replay_name": "py_sync_replay"})
    assert replay_res["status"] == "success"

    probe_res = client.register_synthetic_probe({"probe_name": "py_sync_probe"})
    assert probe_res["status"] == "success"

    rem_res = client.register_anomaly_remediation_policy({"policy_name": "py_sync_policy"})
    assert rem_res["status"] == "success"
    print("     [OK] Sync Python AgentPingClient passed.")

    # 2. Async AgentPingClient tests
    print("  2. Testing Async AgentPingClient...")
    async def run_async_tests():
        async_client = AsyncAgentPingClient(base_url=server_url, workspace_id="ws_py_test")
        
        a_health = await async_client.get_health()
        assert a_health["status"] == "healthy"

        a_ping = await async_client.send_ping(
            agent_name="py-agent-async",
            model="openrouter/anthropic/claude-3.5-sonnet",
            prompt_tokens=1250,
            completion_tokens=420,
            task_id="py_task_02"
        )
        assert a_ping["status"] == "success"
        assert a_ping["data"]["agent_id"] == "py-agent-async"

        a_bcast = await async_client.broadcast(
            event_type="GUARDRAIL_ALERT",
            message="Python Async Guardrail Alert Test",
            agent_id="py-agent-async"
        )
        assert a_bcast["status"] == "success"

        # Standalone async helper test
        h_ping = await async_send_telemetry_ping(
            server_url=server_url,
            workspace_id="ws_py_test",
            agent_name="py-helper-agent",
            prompt_tokens=300,
            completion_tokens=100
        )
        assert h_ping["status"] == "success"

    asyncio.run(run_async_tests())
    print("     [OK] Async Python AgentPingClient passed.")

    # 3. Standalone sync helper test
    print("  3. Testing Standalone Sync Helper...")
    sh_ping = send_telemetry_ping(
        server_url=server_url,
        workspace_id="ws_py_test",
        agent_name="py-sync-helper",
        prompt_tokens=400,
        completion_tokens=200
    )
    assert sh_ping["status"] == "success"
    print("     [OK] Standalone Sync Helper passed.")

    print("ALL PYTHON SDK VERIFICATION TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
    test_python_sdk(url)
