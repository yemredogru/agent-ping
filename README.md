# Agent-Ping 🚀

Agent-Ping, LLM tabanlı yapay zeka ajanları (AI Agents) için geliştirilmiş modern ve kapsamlı bir **Gelişmiş İzleme (Monitoring), Uptime Takip ve Token/Maliyet Analiz** aracıdır. Geleneksel yazılımlar için kullanılan NewRelic veya Datadog gibi sistemlerin ajan ekosistemine uyarlanmış halidir.

## 🌟 Temel Özellikler

*   **Ajan Uptime Takibi:** Ajanların aktiflik durumunu (heartbeat pinglemesiyle) kayıt altına alır.
*   **LLM Erişilebilirlik İzleme:** Ajanların kullandığı dil modellerinin (Gemini, OpenAI, Claude veya Özel LLM/API sunucuları) ayakta olup olmadığını ve yanıt sürelerini (latency) anlık olarak ölçer.
*   **Token ve Maliyet Hesaplama:** Ajanların tükettiği girdi/çıktı token sayılarını toplar, modele göre maliyetlerini (USD) hesaplar ve görsel grafiklerle sunar.
*   **Telegram Uyarı Entegrasyonu:** İzlenen bir LLM veya aktif çalışan bir ajan çevrimdışı kaldığında (veya sonsuz döngü/deadlock durumu tespit edildiğinde) anında Telegram kanallarına uyarı mesajları gönderir.
*   **Modern Web Arayüzü (GUI):** HSL neon paletleri ve glassmorphic (cam efekti) tasarımıyla donatılmış, responsive, canlı güncellenen karanlık mod gösterge paneli.

---

## 🛠️ Nasıl Çalışır? (Mimari Yapı)

1.  **Arka Plan Tarayıcısı (Background Monitor):** Sistem, arka planda her 60 saniyede bir belirlenen LLM adreslerine sorgu atar, yanıt sürelerini ölçer ve sistem kaynaklarını kontrol eder.
2.  **Dosya Tabanlı Veritabanı:** `data/db.json` ve `data/monitored_llms.json` dosyaları aracılığıyla veriler (loglar, maliyetler, uyarılar ve hedefler) kalıcı olarak saklanır.
3.  **Ajan Entegrasyon API'si:** Ajanlarınız sisteme basit HTTP istekleri (ping ve token loglama) göndererek kendilerini kaydeder ve veri sağlar.

---

## 📦 Çalıştırma ve Kurulum Kılavuzları

### 1. Docker Compose ile Çalıştırma (En Pratik Yol)

Docker Compose, uygulamanın ve PostgreSQL veritabanının tek bir komutla ayağa kaldırılmasını ve birbirleriyle otomatik ağ kurmasını sağlar.

#### Başlatma:
```bash
docker-compose up -d --build
```
Bu komut veritabanını (`db`) ve monitör uygulamasını (`app`) arka planda çalıştıracaktır. Verileriniz Docker volume (`pgdata`) aracılığıyla kalıcı olarak saklanır.

#### Durdurma:
```bash
docker-compose down
```

---

### 2. Windows Üzerinde Yerel Çalıştırma

1.  **Gereksinimler:** Node.js (v18+) ve aktif bir **PostgreSQL** sunucusu kurulu olmalıdır.
2.  **Bağımlılıkları Yükleme:**
    ```powershell
    npm install
    ```
3.  **Çevre Değişkenleri:** `.env` dosyasındaki alanları doldurun. PostgreSQL bağlantı bilgilerini ekleyin (Aşağıdaki Yapılandırma başlığına bakın).
4.  **Uygulamayı Başlatma:**
    ```powershell
    npm start
    ```
    Tarayıcınızdan `http://localhost:3000` adresine gidin.

---

### 3. macOS Üzerinde Yerel Çalıştırma

1.  **Gereksinimler:** Node.js (v18+) ve aktif bir **PostgreSQL** veritabanı.
2.  **Bağımlılıkları Yükleme:**
    ```bash
    npm install
    ```
3.  **Çevre Değişkenleri:** `.env` dosyasını yapılandırın.
4.  **Uygulamayı Başlatma:**
    ```bash
    npm start
    ```
    Tarayıcınızdan `http://localhost:3000` adresine gidin.

---

## 💾 Veritabanı ve PostgreSQL Yapılandırması

Uygulama, çalıştırıldığında veritabanında gerekli tabloları (`monitored_llms`, `uptime_logs`, `agents`, `token_logs`, `alerts`) otomatik olarak oluşturur (Auto-Migration). 

Bağlantı için `.env` dosyanıza aşağıdaki değişkenleri ekleyebilirsiniz:

```env
# Seçenek A: Tam Bağlantı Adresi (Tavsiye Edilen)
DATABASE_URL=postgres://postgres:postgres@localhost:5432/agent_ping

# Seçenek B: Parçalı Bağlantı Bilgileri (DATABASE_URL boş bırakıldığında kullanılır)
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=postgres
PGDATABASE=agent_ping
```

---

## ⚙️ İzlenecek LLM Adresleri Nasıl Girilir?

Uygulamanın web arayüzü (GUI) üzerinden izlenecek modelleri dinamik olarak ekleyebilirsiniz:

1.  Uygulama arayüzünü açın (`http://localhost:3000`).
2.  Sol menüden **LLM Monitörleri** sekmesine geçiş yapın.
3.  Sağ üst köşedeki **Yeni Adres Ekle** butonuna tıklayın.
4.  Açılan pencerede:
    *   **Monitör Adı:** Hatırlatıcı bir isim yazın (Örn: `Ajan-1 Gemini API`).
    *   **Model/Servis Tipi:** API tipini seçin (`Gemini API`, `OpenAI API`, `Claude API` veya `Özel API`).
    *   **Uç Nokta Adresi (URL):** Kendi yerel sunucunuz (Ollama, Local Agent vb.) veya özel proxy adresiniz varsa girin. Boş bırakırsanız varsayılan resmi API adresi (`api.openai.com`, `generativelanguage.googleapis.com` vb.) kullanılır.
    *   **API Anahtarı:** Bağlantının doğrulanabilmesi için ilgili API anahtarını girin. (Bu bilgi şifreli kaydedilir).
5.  **Monitörü Ekle** butonuna tıkladığınızda sistem otomatik olarak ilk testi yapacak ve listeye ekleyecektir.

---

## 🤖 Ajan ve Model Entegrasyonu (Token & Uptime Raporlama)

Agent-Ping, tüm LLM modellerinden gelen token loglarını destekler. Model ismi sistemde kayıtlı olmasa bile, loglar **reddedilmez**; bunun yerine varsayılan yedek fiyatlandırma oranıyla (Fallback Rate) maliyetlendirilir. Bu sayede **desteklenmeyen hiçbir model yoktur**.

### 📊 Özel Fiyatlandırılan Modeller Listesi

Aşağıdaki modeller sistem tarafından tanınır ve kendi resmi birim fiyatları (1 Milyon Token başına USD) üzerinden hesaplanır:

*   **Google Gemini:**
    *   `gemini-1.5-flash` (Girdi: $0.075, Çıktı: $0.30)
    *   `gemini-1.5-pro` (Girdi: $1.25, Çıktı: $5.00)
    *   `gemini-1.0-pro` (Girdi: $0.50, Çıktı: $1.50)
*   **Anthropic Claude:**
    *   `claude-3-5-sonnet` (Girdi: $3.00, Çıktı: $15.00)
    *   `claude-3-opus` (Girdi: $15.00, Çıktı: $75.00)
    *   `claude-3-haiku` (Girdi: $0.25, Çıktı: $1.25)
*   **OpenAI:**
    *   `gpt-4o` (Girdi: $5.00, Çıktı: $15.00)
    *   `gpt-4o-mini` (Girdi: $0.15, Çıktı: $0.60)
    *   `gpt-4-turbo` (Girdi: $10.00, Çıktı: $30.00)
    *   `gpt-3.5-turbo` (Girdi: $0.50, Çıktı: $1.50)
*   **OpenRouter / Açık Kaynak / Diğerleri:**
    *   `llama-3.1-405b` (Girdi: $2.66, Çıktı: $2.66)
    *   `llama-3.1-70b` (Girdi: $0.52, Çıktı: $0.75)
    *   `llama-3.1-8b` (Girdi: $0.055, Çıktı: $0.055)
    *   `mixtral-8x7b` (Girdi: $0.24, Çıktı: $0.24)
    *   `mistral-large` (Girdi: $2.00, Çıktı: $6.00)
    *   `command-r-plus` (Girdi: $2.50, Çıktı: $10.00)
    *   `deepseek-coder` / `deepseek-chat` (Girdi: $0.14, Çıktı: $0.28)
*   **Bilinmeyen / Özel Model (Fallback):**
    *   Model ismi yukarıdakilerden biriyle eşleşmiyorsa varsayılan oran (Girdi: $1.00, Çıktı: $3.00) ile hesaplanır.

> [!NOTE]
> Eşleştirme algoritması model ismindeki noktaları otomatik temizler (`llama-3.1` -> `llama-3-1` olur) ve OpenRouter prefixlerini (Örn: `openrouter/anthropic/claude-3.5-sonnet` gibi) otomatik olarak doğru model fiyatıyla eşleştirir.

---

### 🐙 Hermes-Agent Entegrasyonu

Hermes-Agent üzerinde çalışan bir ajanın token harcamasını ve uptime bilgisini kaydetmek için, ajanın döngüsel araç (tool) kullanımı veya yanıt üretme adımında `/api/log/token` ve `/api/log/ping` uç noktalarına bildirim yollayabilirsiniz:

```javascript
// Hermes Coder Agent içinde LLM çağrısından sonra tetiklenen loglama fonksiyonu
async function logHermesStep(llmResponse, modelName = 'openrouter/meta/llama-3.1-70b') {
  const agentId = 'hermes-coder-agent';
  
  // 1. Uptime pingi gönder
  await fetch('http://localhost:3000/api/log/ping', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agentId,
      name: 'Hermes Lead Coder',
      role: 'Software Architecture & Development'
    })
  });

  // 2. Token harcamasını gönder
  if (llmResponse.usage) {
    await fetch('http://localhost:3000/api/log/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId,
        model: modelName,
        inputTokens: llmResponse.usage.prompt_tokens,
        outputTokens: llmResponse.usage.completion_tokens
      })
    });
  }
}
```

---

### 📎 Paperclip Altındaki Ajanların Entegrasyonu

Paperclip çatısında çalışan alt ajanların (heartbeat ve model pinglemesi) izlenmesi için, Paperclip execution context veya middleware katmanına aşağıdaki entegrasyonu ekleyebilirsiniz:

```python
import requests

MONITOR_URL = "http://localhost:3000"
AGENT_ID = "paperclip-qa-agent"

def paperclip_post_execution_hook(run_metadata):
    """
    Paperclip agent adımı tamamlandığında tetiklenen kanca (hook)
    """
    # Uptime bildirim gönderimi
    requests.post(f"{MONITOR_URL}/api/log/ping", json={
        "agentId": AGENT_ID,
        "name": "Paperclip QA Inspector",
        "role": "Quality Assurance & Code Compliance"
    })

    # Token harcaması loglaması
    # run_metadata içinden kullanılan modeli ve harcanan tokenları parse edin:
    model = run_metadata.get("model", "claude-3-5-sonnet")
    input_tokens = run_metadata.get("usage", {}).get("input_tokens", 0)
    output_tokens = run_metadata.get("usage", {}).get("output_tokens", 0)

    requests.post(f"{MONITOR_URL}/api/log/token", json={
        "agentId": AGENT_ID,
        "model": model,
        "inputTokens": input_tokens,
        "outputTokens": output_tokens
    })
```

