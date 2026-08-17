# Agent-Ping 🚀

<div align="center">

**Advanced Monitoring, Live Uptime, Execution Duration & Token/Cost Analytics for AI Multi-Agent Ecosystems**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/Node.js-18%2B-brightgreen.svg)](https://nodejs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14%2B-blue.svg)](https://www.postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg)](https://www.docker.com)

[ 🇬🇧 English ](#-english-documentation) | [ 🇹🇷 Türkçe ](#-türkçe-dokümantasyon)

</div>

---

<details open>
<summary><h2>🇬🇧 English Documentation (Default)</h2></summary>

Agent-Ping is a modern, comprehensive **Monitoring, Uptime Tracking, Live Execution Duration & Token/Cost Analytics** platform designed specifically for LLM-based autonomous AI agents (such as Paperclip, Hermes-Agent, AutoGen, and custom multi-agent architectures). Think of it as Datadog or NewRelic tailored for the AI Agent generation.

### 🌟 Key Features

*   **Agent Uptime & Live Execution Timers:** Tracks agent activity in real time. Measures live runtime execution (`45s (Running)`) second-by-second and freezes duration upon task completion or error.
*   **Agent Lifecycle & Error Management (`/api/log/status`):** Real-time reporting for task completion (`PASSIVE`) or execution crashes (`ERROR`). In case of an error, Telegram instant alert is dispatched, and error traces are pinned to the dashboard.
*   **Auto-Sequential ID Indexing (`# 1, 2, 3...`):** Clean and structured table listing with automatic sequential numbers.
*   **LLM Latency & Health Checks:** Continuously pings LLM endpoints (OpenRouter, Google Gemini, OpenAI, Anthropic Claude, or Custom local models) and measures response latency (ms).
*   **Automated Token & Cost Calculator:** Gathers input/output token usage from model responses, parses OpenRouter model names, and calculates dollar-for-dollar USD costs based on official rates.
*   **Telegram Incident Publisher:** Dispatches instant alerts when an LLM is unreachable or an agent encounters a deadlock/error.
*   **Global HTTP API Request Logger:** Formatted console logger capturing all incoming requests, payload bodies, status codes, and execution latency.
*   **Glassmorphic Dark UI (GUI):** Cyberpunk neon accents, glassmorphic panels, responsive graphs, and live updates on `localhost:3000`.

---

### 🛠️ Architecture

```
[ AI Agent / Paperclip / Hermes ] 
       │
       ├── (1) LLM Calls ───────────────────► [ OpenRouter / LLM Providers ]
       │                                              │
       │◄── (2) Response + Token Usage ───────────────┘
       │
       └── (3) HTTP POST /api/log/... ────────► [ Agent-Ping Server (localhost:3000) ]
                                                       │
                                                       ├── 💾 PostgreSQL Database
                                                       ├── 📊 Live Web Dashboard
                                                       └── 🚨 Telegram Alerts
```

---

### 📦 Quick Start & Installation

#### 1. Running with Docker Compose (Recommended)

```bash
docker-compose up -d --build
```
Access the dashboard at `http://localhost:3000`.

#### 2. Running Locally (Node.js & PostgreSQL)

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (.env)
PORT=3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/agent_ping
TELEGRAM_BOT_TOKEN=your-bot-token
TELEGRAM_CHAT_ID=your-chat-id

# 3. Start development server (with hot-reload)
npm run dev
```

---

### 🤖 Integration & API Endpoints

#### 1. Start Agent / Heartbeat (`POST /api/log/ping`)
Triggered when an agent initiates a task or sends a periodic heartbeat.
```bash
POST http://localhost:3000/api/log/ping
Content-Type: application/json

{
  "agentId": "software-architect",
  "name": "Software Architect",
  "role": "CEO & Tech Lead",
  "status": "ACTIVE"
}
```

#### 2. Log Tokens & Calculate Cost (`POST /api/log/token`)
Logs consumed tokens and computes the exact USD cost.
```bash
POST http://localhost:3000/api/log/token
Content-Type: application/json

{
  "agentId": "software-architect",
  "model": "openrouter/meta/llama-3.1-70b",
  "inputTokens": 1500,
  "outputTokens": 450
}
```

#### 3. Stop Agent / Report Error (`POST /api/log/status`)
Locks the execution duration timer and updates state to `PASSIVE` or `ERROR`.
```bash
POST http://localhost:3000/api/log/status
Content-Type: application/json

# Success / Stop:
{
  "agentId": "software-architect",
  "status": "PASSIVE"
}

# Error Report:
{
  "agentId": "software-architect",
  "status": "ERROR",
  "error": "OpenRouter 401: Invalid API Key"
}
```

---

### 💻 Client Code Examples

#### TypeScript / JavaScript Service (Paperclip / Node.js)
```typescript
import axios from 'axios';

const AGENT_PING_URL = 'http://localhost:3000';

export class AgentPingService {
  static async start(agentId: string, name: string, role: string) {
    await axios.post(`${AGENT_PING_URL}/api/log/ping`, { agentId, name, role, status: 'ACTIVE' });
  }

  static async logTokens(agentId: string, model: string, inputTokens: number, outputTokens: number) {
    await axios.post(`${AGENT_PING_URL}/api/log/token`, { agentId, model, inputTokens, outputTokens });
  }

  static async stop(agentId: string, status: 'PASSIVE' | 'ERROR' = 'PASSIVE', error?: string) {
    await axios.post(`${AGENT_PING_URL}/api/log/status`, { agentId, status, error });
  }
}
```

#### Python Client
```python
import requests

PING_URL = "http://localhost:3000"

def start_agent(agent_id, name, role):
    requests.post(f"{PING_URL}/api/log/ping", json={"agentId": agent_id, "name": name, "role": role, "status": "ACTIVE"})

def log_tokens(agent_id, model, input_tokens, output_tokens):
    requests.post(f"{PING_URL}/api/log/token", json={"agentId": agent_id, "model": model, "inputTokens": input_tokens, "outputTokens": output_tokens})

def stop_agent(agent_id, status="PASSIVE", error_msg=None):
    requests.post(f"{PING_URL}/api/log/status", json={"agentId": agent_id, "status": status, "error": error_msg})
```

</details>

---

<details>
<summary><h2>🇹🇷 Türkçe Dokümantasyon</h2></summary>

Agent-Ping, LLM tabanlı yapay zeka ajanları (AI Agents) için geliştirilmiş modern ve kapsamlı bir **Gelişmiş İzleme (Monitoring), Uptime Takip, Canlı Çalışma Süresi ve Token/Maliyet Analiz** aracıdır. Geleneksel yazılımlar için kullanılan NewRelic veya Datadog gibi sistemlerin yapay zeka ajan ekosistemine uyarlanmış halidir.

### 🌟 Temel Özellikler

*   **Ajan Uptime & Canlı Çalışma Süresi Takibi:** Ajanların aktiflik durumunu kayıt altına alır. Ajan başladığında çalışma süresini (`12 sn (Çalışıyor)`) saniye saniye canlı olarak sayar, bittiğinde veya durduğunda süreyi kilitler.
*   **Hata & Durdurma Yönetimi (`/api/log/status`):** Ajanlar görevini bitirdiğinde (`PASSIVE`) veya hata aldığında (`ERROR`) anında sisteme bildirir. Hata durumlarında Telegram'a kritik alarm gönderilir ve hata detayı panoya işlenir.
*   **Otomatik Sıralı ID (# 1, 2, 3...):** Ajan panosunda çalışan tüm alt ajanlar düzenli sıra numaralarıyla listelenir.
*   **LLM Erişilebilirlik & Latency İzleme:** Ajanların kullandığı dil modellerinin (OpenRouter, Gemini, OpenAI, Claude veya Özel API sunucuları) ayakta olup olmadığını ve yanıt sürelerini (ms) anlık olarak ölçer.
*   **Token ve Maliyet Hesaplama:** Ajanların tükettiği girdi/çıktı token sayılarını toplar, modele göre maliyetlerini (USD) hesaplar ve görsel grafiklerle sunar.
*   **Telegram Uyarı Entegrasyonu:** İzlenen bir LLM erişilemez olduğunda veya bir ajan hata verip çöktüğünde anında Telegram kanallarına bildirim gönderir.
*   **Global HTTP API Logger:** Sunucuya gelen tüm API isteklerini gövde (body), HTTP kodu ve işlem süresiyle konsola basar.
*   **Modern Web Arayüzü (GUI):** HSL neon paletleri ve glassmorphic tasarımıyla donatılmış, responsive, canlı güncellenen karanlık mod gösterge paneli.

---

### 📦 Çalıştırma ve Kurulum

#### 1. Docker Compose ile Çalıştırma (Tavsiye Edilen)
```bash
docker-compose up -d --build
```

#### 2. Yerel Çalıştırma (Node.js & PostgreSQL)
```bash
# 1. Bağımlılıkları yükleyin
npm install

# 2. .env dosyasını yapılandırın
PORT=3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/agent_ping

# 3. Geliştirme modunda başlatın
npm run dev
```

---

### 🤖 API Uç Noktaları

*   **Ajan Başlatma (Ping):** `POST http://localhost:3000/api/log/ping` (Gövde: `agentId`, `name`, `role`, `status: "ACTIVE"`)
*   **Token Kaydı:** `POST http://localhost:3000/api/log/token` (Gövde: `agentId`, `model`, `inputTokens`, `outputTokens`)
*   **Durdurma & Hata:** `POST http://localhost:3000/api/log/status` (Gövde: `agentId`, `status: "PASSIVE" | "ERROR"`, `error?: string`)

</details>

---

## 📊 Supported LLM Models & Pricing

*   **Google Gemini:** `gemini-1.5-flash` ($0.075 / $0.30), `gemini-1.5-pro` ($1.25 / $5.00)
*   **Anthropic Claude:** `claude-3-5-sonnet` ($3.00 / $15.00), `claude-3-opus` ($15.00 / $75.00), `claude-3-haiku` ($0.25 / $1.25)
*   **OpenAI:** `gpt-4o` ($5.00 / $15.00), `gpt-4o-mini` ($0.15 / $0.60), `gpt-4-turbo` ($10.00 / $30.00)
*   **OpenRouter & Open Source:** `llama-3.1-405b`, `llama-3.1-70b`, `llama-3.1-8b`, `deepseek-chat`, `deepseek-coder`, `mistral-large`, `mixtral-8x7b`, `command-r-plus`

---

## 📜 License

MIT License © 2026 Agent-Ping Contributors
