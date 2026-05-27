const topologyUrl = "http://127.0.0.1:8000/api/topology";
const kpisUrl = "http://127.0.0.1:8000/api/kpis/live";

const domainColors = {
  RAN: "#2563eb",
  Transport: "#059669",
  "5G Core": "#dc2626",
  "Cloud/NFV": "#7c3aed",
  "Service/Slice": "#d97706",
};

const svg = document.querySelector("#topology-map");
const details = document.querySelector("#details");
const domainList = document.querySelector("#domain-list");
const nodeCount = document.querySelector("#node-count");
const linkCount = document.querySelector("#link-count");
const kpiCount = document.querySelector("#kpi-count");
const refreshKpisButton = document.querySelector("#refresh-kpis");

let currentTopology = null;
let currentKpis = {};
let selectedNode = null;

async function loadTopology() {
  const response = await fetch(topologyUrl);

  if (!response.ok) {
    throw new Error(`Unable to load topology: ${response.status}`);
  }

  return response.json();
}

async function loadKpis() {
  const response = await fetch(kpisUrl);

  if (!response.ok) {
    throw new Error(`Unable to load KPIs: ${response.status}`);
  }

  return response.json();
}

function colorForDomain(domain) {
  return domainColors[domain] || "#475569";
}

function groupByDomain(nodes) {
  return nodes.reduce((domains, node) => {
    domains[node.domain] = (domains[node.domain] || 0) + 1;
    return domains;
  }, {});
}

function renderDomainList(nodes) {
  const domains = groupByDomain(nodes);

  domainList.innerHTML = Object.entries(domains)
    .map(([domain, count]) => {
      const color = colorForDomain(domain);
      return `
        <div class="domain-item" style="--domain-color: ${color}">
          <span class="swatch" aria-hidden="true"></span>
          <span class="domain-name">${domain}</span>
          <span class="domain-count">${count}</span>
        </div>
      `;
    })
    .join("");
}

function positionNodes(nodes, width, height) {
  const centerX = width / 2;
  const centerY = height / 2;
  const radiusX = Math.max(180, width * 0.34);
  const radiusY = Math.max(170, height * 0.3);

  return nodes.map((node, index) => {
    const angle = (Math.PI * 2 * index) / nodes.length - Math.PI / 2;
    return {
      ...node,
      x: centerX + Math.cos(angle) * radiusX,
      y: centerY + Math.sin(angle) * radiusY,
    };
  });
}

function formatMetricName(metricName) {
  return metricName
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatMetricValue(metricName, metricValue) {
  if (metricValue === null || metricValue === undefined) {
    return "N/A";
  }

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

function metricStatus(metricName, metricValue) {
  if (metricName === "availability_percent") {
    return metricValue >= 99.9 ? "is-good" : "is-warning";
  }

  if (metricName === "latency_ms") {
    return metricValue <= 20 ? "is-good" : "is-warning";
  }

  if (metricName === "packet_loss_percent") {
    return metricValue <= 0.5 ? "is-good" : "is-critical";
  }

  if (metricName === "cpu_percent" || metricName === "memory_percent") {
    return metricValue <= 75 ? "is-good" : "is-warning";
  }

  return "";
}

function renderKpiRows(nodeId) {
  const nodeKpis = currentKpis[nodeId];

  if (!nodeKpis) {
    return `<div class="detail-row"><span>Status</span><span>No KPI data</span></div>`;
  }

  return Object.entries(nodeKpis)
    .map(([metricName, metricValue]) => {
      const statusClass = metricStatus(metricName, metricValue);
      return `
        <div class="detail-row">
          <span>${formatMetricName(metricName)}</span>
          <span class="metric-value ${statusClass}">${formatMetricValue(metricName, metricValue)}</span>
        </div>
      `;
    })
    .join("");
}

function renderDetails(node) {
  selectedNode = node;

  details.innerHTML = `
    <h2>${node.name}</h2>
    <p>${node.id}</p>
    <div class="detail-grid">
      <div class="detail-row"><span>Type</span><span>${node.type}</span></div>
      <div class="detail-row"><span>Domain</span><span>${node.domain}</span></div>
      <div class="detail-row"><span>Criticality</span><span>${node.criticality}</span></div>
      <div class="section-title">Live KPIs</div>
      ${renderKpiRows(node.id)}
    </div>
  `;
}

function renderTopology(topology) {
  currentTopology = topology;

  const width = svg.clientWidth || 1000;
  const height = svg.clientHeight || 640;
  const nodes = positionNodes(topology.nodes, width, height);
  const nodeById = Object.fromEntries(nodes.map((node) => [node.id, node]));

  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = `<title id="map-title">Telecom network topology</title>`;

  const linkLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  const nodeLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");

  topology.links.forEach((link) => {
    const source = nodeById[link.source];
    const target = nodeById[link.target];

    if (!source || !target) {
      return;
    }

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("class", "link");
    line.setAttribute("x1", source.x);
    line.setAttribute("y1", source.y);
    line.setAttribute("x2", target.x);
    line.setAttribute("y2", target.y);
    linkLayer.appendChild(line);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("class", "link-label");
    label.setAttribute("x", (source.x + target.x) / 2);
    label.setAttribute("y", (source.y + target.y) / 2 - 8);
    label.setAttribute("text-anchor", "middle");
    label.textContent = link.type;
    linkLayer.appendChild(label);
  });

  nodes.forEach((node) => {
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("class", "node");
    group.setAttribute("tabindex", "0");
    group.setAttribute("role", "button");
    group.setAttribute("aria-label", node.name);
    group.setAttribute("transform", `translate(${node.x}, ${node.y})`);
    group.style.setProperty("--node-color", colorForDomain(node.domain));

    group.innerHTML = `
      <circle class="node-ring" r="32"></circle>
      <circle class="node-core" r="18"></circle>
      <text class="node-label" y="54">${node.id}</text>
      <text class="node-type" y="70">${node.type}</text>
    `;

    const selectNode = () => {
      document.querySelectorAll(".node").forEach((item) => item.classList.remove("is-selected"));
      group.classList.add("is-selected");
      renderDetails(node);
    };

    group.addEventListener("click", selectNode);
    group.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectNode();
      }
    });

    nodeLayer.appendChild(group);
  });

  svg.append(linkLayer, nodeLayer);

  nodeCount.textContent = topology.nodes.length;
  linkCount.textContent = topology.links.length;
  kpiCount.textContent = Object.keys(currentKpis).length;
  renderDomainList(topology.nodes);

  if (nodes.length > 0) {
    const nodeToSelect = nodes.find((node) => node.id === selectedNode?.id) || nodes[0];
    const nodeElement = Array.from(nodeLayer.querySelectorAll(".node")).find(
      (item) => item.getAttribute("aria-label") === nodeToSelect.name
    );

    if (nodeElement) {
      nodeElement.classList.add("is-selected");
    }

    renderDetails(nodeToSelect);
  }
}

function renderError(error) {
  document.querySelector(".map-wrap").innerHTML = `
    <div class="error">${error.message}</div>
  `;
}

async function refreshKpis() {
  currentKpis = await loadKpis();
  kpiCount.textContent = Object.keys(currentKpis).length;

  if (selectedNode) {
    renderDetails(selectedNode);
  }
}

async function startTopologyView() {
  const [topology, kpis] = await Promise.all([loadTopology(), loadKpis()]);
  currentKpis = kpis;
  renderTopology(topology);
}

refreshKpisButton.addEventListener("click", () => {
  refreshKpis().catch(renderError);
});

startTopologyView().catch(renderError);

window.addEventListener("resize", () => {
  if (currentTopology) {
    renderTopology(currentTopology);
  }
});

setInterval(() => {
  refreshKpis().catch(renderError);
}, 10000);
