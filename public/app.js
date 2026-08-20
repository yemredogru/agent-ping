document.addEventListener('DOMContentLoaded', () => {
  // Navigation Menu Toggling
  const menuItems = document.querySelectorAll('.menu-item');
  const tabContents = document.querySelectorAll('.tab-content');
  const pageTitle = document.getElementById('page-title');
  const pageSubtitle = document.getElementById('page-subtitle');

  const tabMeta = {
    overview: { title: 'Genel Durum', subtitle: 'Ajan Uptime verileri ve LLM erişilebilirlik grafikleri.' },
    llms: { title: 'LLM Monitörleri', subtitle: 'Ajanların bağlandığı dil modelleri ve API uç noktalarının durumları.' },
    agents: { title: 'Ajan Kayıtları', subtitle: 'Çalışan alt ajanların aktiflik durumları ve deadlock kontrolü.' },
    tokens: { title: 'Token Analitiği', subtitle: 'LLM modelleri ve ajanlar bazında harcanan token istatistikleri.' },
    alerts: { title: 'Sistem Uyarıları', subtitle: 'Erişilemeyen API ve kapanan ajan bildirimlerinin geçmişi.' }
  };

  menuItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const tabId = item.getAttribute('data-tab');
      
      menuItems.forEach(i => i.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      item.classList.add('active');
      const targetSection = document.getElementById(`tab-${tabId === 'llms' ? 'llms' : tabId === 'agents' ? 'agents' : tabId === 'tokens' ? 'tokens' : tabId === 'alerts' ? 'alerts' : 'overview'}`);
      if (targetSection) targetSection.classList.add('active');

      // Update Header Titles
      if (tabMeta[tabId]) {
        pageTitle.textContent = tabMeta[tabId].title;
        pageSubtitle.textContent = tabMeta[tabId].subtitle;
      }
    });
  });

  // Modal Control
  const addLlmModal = document.getElementById('add-llm-modal');
  const openAddLlmModalBtn = document.getElementById('open-add-llm-modal');
  const closeLlmModalBtn = document.getElementById('close-llm-modal');
  const cancelAddLlmBtn = document.getElementById('cancel-add-llm');
  const addLlmForm = document.getElementById('add-llm-form');

  function openModal() {
    addLlmModal.classList.add('active');
  }

  function closeModal() {
    addLlmModal.classList.remove('active');
    addLlmForm.reset();
  }

  if (openAddLlmModalBtn) openAddLlmModalBtn.addEventListener('click', openModal);
  if (closeLlmModalBtn) closeLlmModalBtn.addEventListener('click', closeModal);
  if (cancelAddLlmBtn) cancelAddLlmBtn.addEventListener('click', closeModal);

  // Add LLM target form submission
  if (addLlmForm) {
    addLlmForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('monitor-name').value;
      const type = document.getElementById('monitor-type').value;
      const url = document.getElementById('monitor-url').value;
      const apiKey = document.getElementById('monitor-apikey').value;

      try {
        const response = await fetch('/api/config/llms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, type, url, apiKey })
        });

        if (response.ok) {
          closeModal();
          fetchData(); // Reload UI
        } else {
          const errData = await response.json();
          alert(`Monitör eklenemedi: ${errData.error || 'Bilinmeyen hata'}`);
        }
      } catch (err) {
        console.error('Error adding LLM:', err);
        alert('Sunucuyla iletişim kurulurken bir hata oluştu.');
      }
    });
  }

  // Delete LLM target handler
  async function deleteLlmMonitor(id) {
    if (!confirm('Bu LLM monitör adresini kaldırmak istediğinize emin misiniz?')) return;
    try {
      const response = await fetch(`/api/config/llms/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        fetchData();
      } else {
        alert('Monitör kaldırılamadı.');
      }
    } catch (err) {
      console.error('Error deleting monitor:', err);
    }
  }

  // Trigger manual diagnostics check
  const manualCheckBtn = document.getElementById('trigger-diagnostic-btn');
  if (manualCheckBtn) {
    manualCheckBtn.addEventListener('click', async () => {
      manualCheckBtn.disabled = true;
      manualCheckBtn.innerHTML = '<i class="ri-loader-4-line ri-spin"></i> Test ediliyor...';
      
      try {
        const response = await fetch('/api/trigger-check', { method: 'POST' });
        if (response.ok) {
          fetchData();
        } else {
          alert('Uç noktaları test edilirken sunucu hatası oluştu.');
        }
      } catch (err) {
        console.error('Error executing check:', err);
      } finally {
        manualCheckBtn.disabled = false;
        manualCheckBtn.innerHTML = '<i class="ri-refresh-line"></i> Elle Test Et';
      }
    });
  }

  // Fetch UI details from Backend APIs
  async function fetchData() {
    try {
      // 1. Get current status
      const statusRes = await fetch('/api/status');
      const status = await statusRes.ok ? await statusRes.json() : null;

      // 2. Get history log data
      const dataRes = await fetch('/api/data');
      const data = await dataRes.ok ? await dataRes.json() : null;

      if (!status || !data) return;

      updateOverviewKPIs(status, data);
      updateDiagnosticList(status);
      updateUptimeChart(data.uptimeLogs);
      updateLlmTable(status.checks?.llms || []);
      updateAgentTable(data.agents || {}, status.agentsReport || {});
      updateTokenAnalytics(data.tokenLogs || {});
      updateAlertsHistory(data.alerts || []);

      // Update global last updated time
      document.getElementById('last-update-time').textContent = new Date().toLocaleTimeString();

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      document.getElementById('system-running-status').textContent = 'Bağlantı Hatası';
      const indicator = document.querySelector('.pulse-dot');
      if (indicator) {
        indicator.className = 'pulse-dot red';
      }
    }
  }

  // Format duration in seconds to human readable string (e.g. 45 sn, 2 dk 10 sn, 1 sa 5 dk)
  function formatDuration(seconds) {
    if (seconds === undefined || seconds === null || seconds < 0) return '0 sn';
    const s = Math.floor(seconds);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;

    const parts = [];
    if (hrs > 0) parts.push(`${hrs} sa`);
    if (mins > 0) parts.push(`${mins} dk`);
    if (secs > 0 || parts.length === 0) parts.push(`${secs} sn`);
    return parts.join(' ');
  }

  let currentAgentsMap = {};

  // UPDATE KPIs
  function updateOverviewKPIs(status, data) {
    const agents = Object.values(data.agents || {});
    const inactiveCount = agents.filter(a => a.status !== 'ACTIVE').length;
    
    document.getElementById('kpi-agents-count').textContent = agents.length;
    document.getElementById('kpi-agents-inactive').textContent = `${inactiveCount} Pasif / Beklemede`;

    const llms = status.checks?.llms || [];
    const offlineLlmsCount = llms.filter(l => l.status !== 'OK').length;
    document.getElementById('kpi-llms-count').textContent = llms.length;
    document.getElementById('kpi-llms-offline').textContent = offlineLlmsCount > 0 ? `${offlineLlmsCount} Servis Çevrimdışı` : 'Tüm Servisler Aktif';

    // Calculate tokens
    const tokenLogs = data.tokenLogs || [];
    const totalTokens = tokenLogs.reduce((acc, log) => acc + log.totalTokens, 0);
    const totalCost = tokenLogs.reduce((acc, log) => acc + log.cost, 0);

    document.getElementById('kpi-total-tokens').textContent = totalTokens.toLocaleString();
    document.getElementById('kpi-token-cost').textContent = `$${totalCost.toFixed(4)} Toplam Maliyet`;

    const alerts = data.alerts || [];
    document.getElementById('kpi-active-alerts').textContent = alerts.length;

    // Sidebar status color
    const systemStatusText = document.getElementById('system-running-status');
    const indicator = document.querySelector('.pulse-dot');
    
    const hasCriticalIssues = offlineLlmsCount > 0 || agents.some(a => a.status === 'ERROR' || a.status === 'CRITICAL');
    if (hasCriticalIssues) {
      systemStatusText.textContent = 'Derece Kaybı (Degraded)';
      if (indicator) indicator.className = 'pulse-dot orange';
    } else {
      systemStatusText.textContent = 'Sistem Çevrimiçi';
      if (indicator) indicator.className = 'pulse-dot green';
    }
  }

  // UPDATE DIAGNOSTICS
  function updateDiagnosticList(status) {
    const memory = status.checks?.memory || { status: 'OK', details: 'Awaiting run' };
    const tools = status.checks?.tools || { status: 'OK', details: 'Awaiting run' };

    document.getElementById('diag-memory-details').textContent = `${memory.freeMemoryGB || 0}GB Boş / ${memory.totalMemoryGB || 0}GB Toplam (${memory.freeMemoryPercent || '0%'})`;
    const memoryBadge = document.getElementById('diag-memory-status');
    memoryBadge.textContent = memory.status;
    memoryBadge.className = `status-indicator-badge status-${memory.status.toLowerCase()}`;

    document.getElementById('diag-tools-details').textContent = tools.details || (tools.status === 'OK' ? 'Bash araçları başarıyla çalıştırılabiliyor.' : tools.error);
    const toolsBadge = document.getElementById('diag-tools-status');
    toolsBadge.textContent = tools.status;
    toolsBadge.className = `status-indicator-badge status-${tools.status.toLowerCase()}`;
  }

  // UPDATE UPTIME CHART (Draw 40 bars)
  function updateUptimeChart(logs = []) {
    const barsContainer = document.getElementById('uptime-bars-container');
    barsContainer.innerHTML = '';

    const maxBars = 40;
    const paddingCount = Math.max(0, maxBars - logs.length);
    
    // Inject empty placeholders if logs are sparse
    for (let i = 0; i < paddingCount; i++) {
      const bar = document.createElement('div');
      bar.className = 'uptime-bar empty';
      bar.setAttribute('data-tooltip', 'Ölçüm yok');
      barsContainer.appendChild(bar);
    }

    // Slice last 40 entries
    const activeLogs = logs.slice(-maxBars);
    let healthyCount = 0;

    activeLogs.forEach(log => {
      const bar = document.createElement('div');
      const timeStr = new Date(log.timestamp).toLocaleTimeString();
      const statusText = log.healthy ? 'SAĞLIKLI' : 'UYARI/KRİTİK';
      
      bar.className = log.healthy ? 'uptime-bar healthy' : 'uptime-bar unhealthy';
      bar.setAttribute('data-tooltip', `[${timeStr}] Durum: ${statusText} (LLM: ${log.llmsCount}, Ajan: ${log.agentsCount})`);
      barsContainer.appendChild(bar);

      if (log.healthy) healthyCount++;
    });

    // Calculate percentage
    const totalRuns = activeLogs.length;
    const uptimePct = totalRuns > 0 ? Math.round((healthyCount / totalRuns) * 100) : 100;
    document.getElementById('uptime-percentage-avg').textContent = `Ort. Uptime: ${uptimePct}%`;
  }

  // UPDATE LLMs TABLE
  function updateLlmTable(llms = []) {
    const body = document.getElementById('llms-table-body');
    body.innerHTML = '';

    if (llms.length === 0) {
      body.innerHTML = `<tr><td colspan="6" class="text-center">Kayıtlı Monitör Bulunmuyor.</td></tr>`;
      return;
    }

    llms.forEach(llm => {
      const tr = document.createElement('tr');
      
      const statusBadge = `<span class="status-indicator-badge status-${llm.status.toLowerCase()}">${llm.status === 'OK' ? 'Aktif' : 'Erişilemez'}</span>`;
      
      tr.innerHTML = `
        <td><strong>${llm.name}</strong></td>
        <td><span class="status-indicator-badge status-ok">${llm.type.toUpperCase()}</span></td>
        <td><code>${llm.url || 'Sistem Varsayılanı'}</code></td>
        <td>${statusBadge}</td>
        <td>${llm.latencyMs ? `${llm.latencyMs} ms` : '-'}</td>
        <td>
          <button class="btn btn-secondary btn-sm delete-monitor-btn" data-id="${llm.id}">
            <i class="ri-delete-bin-line"></i> Sil
          </button>
        </td>
      `;
      body.appendChild(tr);
    });

    // Attach delete event listeners
    document.querySelectorAll('.delete-monitor-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-id');
        deleteLlmMonitor(id);
      });
    });
  }

  // UPDATE AGENT REGISTRY TABLE
  function updateAgentTable(agents = {}, report = {}) {
    currentAgentsMap = agents;
    const body = document.getElementById('agents-table-body');
    body.innerHTML = '';

    const agentList = Object.entries(agents).map(([id, agent]) => ({ id, ...agent }));

    if (agentList.length === 0) {
      body.innerHTML = `<tr><td colspan="7" class="text-center">Kayıtlı ajan bulunmuyor. Ajanlarınızı bu adrese ping gönderecek şekilde entegre edin.</td></tr>`;
      return;
    }

    const now = Date.now();

    agentList.forEach((agent, index) => {
      const tr = document.createElement('tr');
      const activeTime = new Date(agent.lastActive).toLocaleTimeString();
      
      // Calculate real-time duration
      let durationHtml = '';
      if (agent.status === 'ACTIVE') {
        const start = agent.startTime || agent.lastActive;
        const elapsedSecs = Math.max(1, Math.floor((now - start) / 1000));
        durationHtml = `<span class="duration-badge active" data-agent-id="${agent.id}" data-start-time="${start}"><i class="ri-timer-flash-line"></i> <span class="duration-counter">${formatDuration(elapsedSecs)}</span> (Çalışıyor)</span>`;
      } else if (agent.status === 'ERROR') {
        const duration = agent.durationSeconds || (agent.endTime && agent.startTime ? Math.floor((agent.endTime - agent.startTime) / 1000) : 0);
        durationHtml = `<span class="duration-badge error"><i class="ri-error-warning-line"></i> ${formatDuration(duration)} (Hata)</span>`;
      } else {
        const duration = agent.durationSeconds || (agent.endTime && agent.startTime ? Math.floor((agent.endTime - agent.startTime) / 1000) : 0);
        durationHtml = `<span class="duration-badge stopped"><i class="ri-time-line"></i> ${formatDuration(duration)}</span>`;
      }

      let statusBadge = '';
      if (agent.status === 'ACTIVE') {
        statusBadge = '<span class="status-indicator-badge status-ok"><i class="ri-play-circle-fill"></i> AKTİF</span>';
      } else if (agent.status === 'PASSIVE' || agent.status === 'STOPPED' || agent.status === 'COMPLETED') {
        statusBadge = '<span class="status-indicator-badge status-passive"><i class="ri-pause-circle-line"></i> PASİF / DURDU</span>';
      } else if (agent.status === 'ERROR') {
        const tooltip = agent.errorDetails ? `title="${agent.errorDetails.replace(/"/g, '&quot;')}"` : '';
        statusBadge = `<span class="status-indicator-badge status-critical" ${tooltip}><i class="ri-alert-fill"></i> HATA VERDİ</span>`;
      } else if (agent.status === 'UNRESPONSIVE') {
        statusBadge = '<span class="status-indicator-badge status-warning"><i class="ri-time-line"></i> CEVAPSIZ</span>';
      } else {
        statusBadge = '<span class="status-indicator-badge status-critical"><i class="ri-shut-down-line"></i> ÇEVRİMDIŞI</span>';
      }

      tr.innerHTML = `
        <td style="text-align: center;"><span class="seq-num-badge">${index + 1}</span></td>
        <td><code>${agent.id}</code></td>
        <td><strong>${agent.name || agent.id}</strong></td>
        <td>${agent.role || 'Alt Görev Ajanı'}</td>
        <td>${durationHtml}</td>
        <td>${activeTime}</td>
        <td>${statusBadge}</td>
      `;
      body.appendChild(tr);
    });
  }

  // Real-time ticking interval for running durations (every 1 second)
  setInterval(() => {
    const activeCounters = document.querySelectorAll('.duration-badge.active');
    const now = Date.now();
    activeCounters.forEach(badge => {
      const startTime = parseInt(badge.getAttribute('data-start-time'));
      if (startTime) {
        const elapsed = Math.max(1, Math.floor((now - startTime) / 1000));
        const counterSpan = badge.querySelector('.duration-counter');
        if (counterSpan) {
          counterSpan.textContent = formatDuration(elapsed);
        }
      }
    });
  }, 1000);

  // UPDATE TOKEN ANALYTICS
  function updateTokenAnalytics(tokenLogs = []) {
    const body = document.getElementById('token-logs-body');
    body.innerHTML = '';

    if (tokenLogs.length === 0) {
      body.innerHTML = `<tr><td colspan="7" class="text-center">Harcanan token verisi bulunmamaktadır.</td></tr>`;
      return;
    }

    // Sort by timestamp descending
    const sortedLogs = [...tokenLogs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const recentLogs = sortedLogs.slice(0, 15); // Show last 15 in table

    recentLogs.forEach(log => {
      const tr = document.createElement('tr');
      const timeStr = new Date(log.timestamp).toLocaleTimeString();
      
      tr.innerHTML = `
        <td>${timeStr}</td>
        <td><code>${log.agentId}</code></td>
        <td><span class="status-indicator-badge status-ok">${log.model}</span></td>
        <td>${log.inputTokens.toLocaleString()}</td>
        <td>${log.outputTokens.toLocaleString()}</td>
        <td><strong>${log.totalTokens.toLocaleString()}</strong></td>
        <td>$${log.cost.toFixed(5)}</td>
      `;
      body.appendChild(tr);
    });

    // 1. Tokens by Agent aggregation
    const agentStats = {};
    const modelStats = {};
    let grandTotalTokens = 0;

    tokenLogs.forEach(log => {
      agentStats[log.agentId] = (agentStats[log.agentId] || 0) + log.totalTokens;
      modelStats[log.model] = (modelStats[log.model] || 0) + log.totalTokens;
      grandTotalTokens += log.totalTokens;
    });

    // Render agents bar chart
    const agentContainer = document.getElementById('tokens-by-agent');
    agentContainer.innerHTML = '';
    
    Object.entries(agentStats)
      .sort((a, b) => b[1] - a[1])
      .forEach(([agentId, tokens]) => {
        const pct = grandTotalTokens > 0 ? (tokens / grandTotalTokens) * 100 : 0;
        const progressItem = document.createElement('div');
        progressItem.className = 'token-progress-item';
        progressItem.innerHTML = `
          <div class="token-progress-info">
            <span><code>${agentId}</code></span>
            <span>${tokens.toLocaleString()} token (${pct.toFixed(1)}%)</span>
          </div>
          <div class="token-progress-bar-bg">
            <div class="token-progress-fill" style="width: ${pct}%"></div>
          </div>
        `;
        agentContainer.appendChild(progressItem);
      });

    // Render models bar chart
    const modelContainer = document.getElementById('tokens-by-model');
    modelContainer.innerHTML = '';

    Object.entries(modelStats)
      .sort((a, b) => b[1] - a[1])
      .forEach(([model, tokens]) => {
        const pct = grandTotalTokens > 0 ? (tokens / grandTotalTokens) * 100 : 0;
        const progressItem = document.createElement('div');
        progressItem.className = 'token-progress-item';
        progressItem.innerHTML = `
          <div class="token-progress-info">
            <span><strong>${model}</strong></span>
            <span>${tokens.toLocaleString()} token (${pct.toFixed(1)}%)</span>
          </div>
          <div class="token-progress-bar-bg">
            <div class="token-progress-fill" style="width: ${pct}%"></div>
          </div>
        `;
        modelContainer.appendChild(progressItem);
      });
  }

  // UPDATE ALERTS HISTORY
  function updateAlertsHistory(alerts = []) {
    const container = document.getElementById('alerts-history-container');
    container.innerHTML = '';

    if (alerts.length === 0) {
      container.innerHTML = `<div class="text-center p-4">Gönderilen uyarı bulunmuyor. Sistem kararlı.</div>`;
      return;
    }

    const sortedAlerts = [...alerts].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    sortedAlerts.forEach(alert => {
      const timeStr = new Date(alert.timestamp).toLocaleString();
      const div = document.createElement('div');
      
      let badgeClass = 'ok';
      if (alert.type.includes('OFFLINE') || alert.type.includes('CRITICAL')) {
        badgeClass = 'critical';
      } else if (alert.type.includes('WARNING') || alert.type.includes('STATUS_CHANGE')) {
        badgeClass = 'warning';
      }

      div.className = `alert-item ${badgeClass}`;
      div.innerHTML = `
        <div class="alert-meta">
          <span>${alert.type}</span>
          <span>${timeStr}</span>
        </div>
        <div class="alert-title">${alert.subject}</div>
        <div class="alert-body">${alert.details}</div>
      `;
      container.appendChild(div);
    });
  }

  // Startup Init
  fetchData();
  
  // Refresh loop: every 5 seconds
  setInterval(fetchData, 5000);
});
