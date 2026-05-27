const kpisUrl = "http://127.0.0.1:8000/api/kpis/health/live";

const grid = document.querySelector("#kpi-grid");
const errorBox = document.querySelector("#error");
const lastUpdated = document.querySelector("#last-updated");
const nodeCount = document.querySelector("#node-count");
const warningCount = document.querySelector("#warning-count");
const criticalCount = document.querySelector("#critical-count");
const refreshButton = document.querySelector("#refresh");

async function loadLiveKpis() {
  const response = await fetch(kpisUrl);

  if (!response.ok) {
    throw new Error(`Unable to load live KPIs: ${response.status}`);
  }

  return response.json();
}

function formatMetricName(metricName) {
  return metricName
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatMetricValue(metricName, metricValue) {
  if (metricName.endsWith("_percent")) {
    return `${metricValue}%`;
  }

  if (metricName.endsWith("_ms")) {
    return `${metricValue} ms`;
  }

  if (metricName.endsWith("_mbps")) {
    return `${metricValue} Mbps`;
  }

  return metricValue;
}

function renderMetricRows(metrics) {
  return Object.entries(metrics)
    .map(([metricName, metric]) => {
      return `
        <div class="metric-row">
          <span class="metric-name">${formatMetricName(metricName)}</span>
          <span class="metric-value ${metric.status}">
            ${formatMetricValue(metricName, metric.value)}
          </span>
        </div>
      `;
    })
    .join("");
}

function renderReasons(reasons) {
  if (!reasons.length) {
    return "";
  }

  return `
    <div class="reason-list">
      ${reasons.map((reason) => `<p>${reason}</p>`).join("")}
    </div>
  `;
}

function renderKpis(kpis) {
  const entries = Object.entries(kpis);
  const statuses = entries.map(([, nodeHealth]) => nodeHealth.status);

  nodeCount.textContent = entries.length;
  warningCount.textContent = statuses.filter((status) => status === "warning").length;
  criticalCount.textContent = statuses.filter((status) => status === "critical").length;

  grid.innerHTML = entries
    .map(([nodeId, nodeHealth]) => {
      return `
        <article class="kpi-card">
          <div class="card-header">
            <h2>${nodeId}</h2>
            <span class="status-pill ${nodeHealth.status}">${nodeHealth.status}</span>
          </div>
          <div class="metric-list">
            ${renderMetricRows(nodeHealth.metrics)}
          </div>
          ${renderReasons(nodeHealth.reasons)}
        </article>
      `;
    })
    .join("");
}

function showError(error) {
  errorBox.hidden = false;
  errorBox.textContent = error.message;
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = "";
}

async function refreshDashboard() {
  refreshButton.disabled = true;
  clearError();

  try {
    const kpis = await loadLiveKpis();
    renderKpis(kpis);
    lastUpdated.textContent = `Updated ${new Date().toLocaleTimeString()}`;
  } catch (error) {
    showError(error);
  } finally {
    refreshButton.disabled = false;
  }
}

refreshButton.addEventListener("click", refreshDashboard);

refreshDashboard();
setInterval(refreshDashboard, 10000);
