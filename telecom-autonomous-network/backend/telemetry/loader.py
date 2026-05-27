import json
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[2]
KPIS_FILE = PROJECT_ROOT / "data" / "kpis.json"


def load_kpis():
    if not KPIS_FILE.exists():
        raise FileNotFoundError(f"KPIs file not found: {KPIS_FILE}")

    with KPIS_FILE.open("r", encoding="utf-8") as file:
        kpis = json.load(file)

    if not isinstance(kpis, dict):
        raise ValueError("KPI data must be a JSON object")

    for node_id, node_kpis in kpis.items():
        if not isinstance(node_id, str):
            raise ValueError("KPI node IDs must be strings")

        if not isinstance(node_kpis, dict):
            raise ValueError(f"KPI values for '{node_id}' must be a JSON object")

        for metric_name, metric_value in node_kpis.items():
            if not isinstance(metric_name, str):
                raise ValueError(f"KPI metric names for '{node_id}' must be strings")

            if not isinstance(metric_value, (int, float, str, bool)) and metric_value is not None:
                raise ValueError(
                    f"KPI metric '{metric_name}' for '{node_id}' must be a simple value"
                )

    return kpis
