import json
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[2]
TOPOLOGY_FILE = PROJECT_ROOT / "data" / "topology.json"


def load_topology():
    if not TOPOLOGY_FILE.exists():
        raise FileNotFoundError(f"Topology file not found: {TOPOLOGY_FILE}")

    with TOPOLOGY_FILE.open("r", encoding="utf-8") as file:
        topology = json.load(file)

    if not isinstance(topology, dict):
        raise ValueError("Topology data must be a JSON object")

    if "nodes" not in topology or "links" not in topology:
        raise ValueError("Topology data must include 'nodes' and 'links'")

    if not isinstance(topology["nodes"], list):
        raise ValueError("Topology 'nodes' must be a list")

    if not isinstance(topology["links"], list):
        raise ValueError("Topology 'links' must be a list")

    return topology
