from random import uniform

from topology.loader import load_topology


def generate_kpis():
    topology = load_topology()
    kpis = {}

    for node in topology["nodes"]:
        node_id = node["id"]
        kpis[node_id] = {
            "availability_percent": round(uniform(99.5, 100.0), 3),
            "latency_ms": round(uniform(3.0, 35.0), 2),
            "packet_loss_percent": round(uniform(0.0, 1.5), 3),
            "throughput_mbps": round(uniform(100.0, 2500.0), 2),
            "cpu_percent": round(uniform(15.0, 85.0), 2),
            "memory_percent": round(uniform(20.0, 90.0), 2),
        }

    return kpis
