# Agent-Ping 🚀

Agent-Ping, LLM tabanlı yapay zeka ajanları (AI Agents) için geliştirilmiş modern ve kapsamlı bir **Gelişmiş İzleme (Monitoring), Uptime Takip, Canlı Çalışma Süresi ve Token/Maliyet Analiz** aracıdır. Geleneksel yazılımlar için kullanılan NewRelic veya Datadog gibi sistemlerin yapay zeka ajan ekosistemine uyarlanmış halidir.

---

## 🌟 Temel Özellikler

*   **Ajan Uptime & Canlı Çalışma Süresi Takibi:** Ajanların aktiflik durumunu (heartbeat pinglemesiyle) kayıt altına alır. Ajan başladığında çalışma süresini (`12 sn (Çalışıyor)`) saniye saniye canlı olarak sayar, bittiğinde veya durduğunda süreyi sabitler.
*   **Hata & Durdurma Yönetimi (`/api/log/status`):** Ajanlar görevini bitirdiğinde (`PASSIVE`) veya hata aldığında (`ERROR`) bunu anında sisteme bildirir. Hata durumlarında Telegram'a kritik alarm gönderilir ve hata detayı panoya işlenir.
*   **Otomatik Sıralı ID (# 1, 2, 3...):** Ajan panosunda çalışan tüm alt ajanlar düzenli sıra numaralarıyla listelenir.
*   **LLM Erişilebilirlik & Latency İzleme:** Ajanların kullandığı dil modellerinin (OpenRouter, Gemini, OpenAI, Claude veya Özel API sunucuları) ayakta olup olmadığını ve yanıt sürelerini (ms) anlık olarak ölçer.
*   **Token ve Maliyet Hesaplama:** Ajanların tükettiği girdi/çıktı token sayılarını toplar, modele göre maliyetlerini (USD) hesaplar ve görsel grafiklerle sunar.
*   **Telegram Uyarı Entegrasyonu:** İzlenen bir LLM erişilemez olduğunda veya bir ajan hata verip çöktüğünde anında Telegram kanallarına bildirim gönderir.
*   **Global HTTP API Logger:** Sunucuya gelen tüm API isteklerini gövde (body), HTTP kodu ve işlem süresiyle konsola basar.
*   **Modern Web Arayüzü (GUI):** HSL neon paletleri ve glassmorphic (cam efekti) tasarımıyla donatılmış, responsive, canlı güncellenen karanlık mod gösterge paneli.

---

## 🛠️ Mimari Yapı

```
[ AI Agent / Paperclip / Hermes ] 
       │
       ├── (1) LLM İstekleri ───────────────► [ OpenRouter / LLM Providers ]
       │                                              │
       │◄── (2) Yanıt + Token Sayıları ───────────────┘
       │
       └── (3) HTTP POST /api/log/... ────────► [ Agent-Ping Server (localhost:3000) ]
                                                       │
                                                       ├── 💾 PostgreSQL Veritabanı
                                                       ├── 📊 Canlı Web Gösterge Paneli
                                                       └── 🚨 Telegram Uyarı Sistemi
```

---

## 📦 Çalıştırma ve Kurulum

### 1. Docker Compose ile Çalıştırma (Tavsiye Edilen)

```bash
# Başlatma:
docker-compose up -d --build

# Durdurma:
docker-compose down
```

### 2. Yerel Çalıştırma (Node.js & PostgreSQL)

1.  **Bağımlılıkları Yükleme:**
    ```bash
    npm install
    ```
2.  **Çevre Değişkenleri (`.env`):**
    ```env
    PORT=3000
    DATABASE_URL=postgres://postgres:postgres@localhost:5432/agent_ping
    TELEGRAM_BOT_TOKEN=your-bot-token
    TELEGRAM_CHAT_ID=your-chat-id
    ```
3.  **Uygulamayı Başlatma (Geliştirme / Watch Modu):**
    ```bash
    npm run dev
    ```
    Tarayıcınızdan `http://localhost:3000` adresine gidin.

---

## 🤖 API Uç Noktaları ve Entegrasyon Kılavuzu

Sistem 3 temel loglama uç noktası sunar:

### 1. Ajan Başlatma / Canlılık (`POST /api/log/ping`)
Ajan çalışmaya başladığında veya döngüsel canlılık sinyali gönderdiğinde tetiklenir. Ajanı `ACTIVE` yapar ve canlı süreyi başlatır.

* **URL:** `http://localhost:3000/api/log/ping`
* **Gövde (JSON):**
```json
{
  "agentId": "devops-agent",
  "name": "DevOps Engineer Agent",
  "role": "DevOps & Infrastructure",
  "status": "ACTIVE"
}
```

---

### 2. Token & Maliyet Kaydı (`POST /api/log/token`)
Ajan LLM çağrısı yaptıktan sonra harcanan token sayılarını bildirir. Sistem resmi USD birim fiyatı üzerinden anında maliyet hesabı yapar.

* **URL:** `http://localhost:3000/api/log/token`
* **Gövde (JSON):**
```json
{
  "agentId": "devops-agent",
  "model": "openrouter/meta/llama-3.1-70b",
  "inputTokens": 1500,
  "outputTokens": 450
}
```

---

### 3. Ajan Durdurma ve Hata Bildirimi (`POST /api/log/status`)
Ajan görevini tamamladığında (`PASSIVE`) veya bir hata ile durduğunda (`ERROR`) çağrılır. Süre sayacını kilitler.

* **URL:** `http://localhost:3000/api/log/status`
* **Başarılı Bitiş / Pasif Gövdesi:**
```json
{
  "agentId": "devops-agent",
  "status": "PASSIVE"
}
```
* **Hata Bildirimi Gövdesi:**
```json
{
  "agentId": "devops-agent",
  "status": "ERROR",
  "error": "OpenRouter API Timeout: Connection refused after 30s."
}
```

---

## 💻 Hazır Entegrasyon Kodları

### TypeScript / JavaScript (Paperclip / Hermes Agent İçin)

```typescript
import axios from 'axios';

const AGENT_PING_URL = 'http://localhost:3000';

export class AgentPingService {
  // 1. Ajanı Başlat
  static async start(agentId: string, name: string, role: string) {
    await axios.post(`${AGENT_PING_URL}/api/log/ping`, {
      agentId, name, role, status: 'ACTIVE'
    });
  }

  // 2. Token Kaydet
  static async logTokens(agentId: string, model: string, inputTokens: number, outputTokens: number) {
    await axios.post(`${AGENT_PING_URL}/api/log/token`, {
      agentId, model, inputTokens, outputTokens
    });
  }

  // 3. Durdur veya Hata Bildir
  static async stop(agentId: string, status: 'PASSIVE' | 'ERROR' = 'PASSIVE', error?: string) {
    await axios.post(`${AGENT_PING_URL}/api/log/status`, {
      agentId, status, error
    });
  }
}
```

### Python İstemci Örneği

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

---

## 📊 Desteklenen ve Fiyatlandırılan Modeller

Agent-Ping popüler tüm dil modellerini ve OpenRouter modellerini tanır:

*   **Google Gemini:** `gemini-1.5-flash`, `gemini-1.5-pro`, `gemini-1.0-pro`
*   **Anthropic Claude:** `claude-3-5-sonnet`, `claude-3-opus`, `claude-3-haiku`
*   **OpenAI:** `gpt-4o`, `gpt-4o-mini`, `gpt-4-turbo`, `gpt-3.5-turbo`
*   **OpenRouter / Açık Kaynak:** `llama-3.1-405b`, `llama-3.1-70b`, `llama-3.1-8b`, `deepseek-chat`, `deepseek-coder`, `mistral-large`, `mixtral-8x7b`, `command-r-plus`
*   **Bilinmeyen Modeller:** Otomatik fallback tarifesi üzerinden hesaplanır.

---

## 📜 Lisans

MIT License © 2026 Agent-Ping Contributors
