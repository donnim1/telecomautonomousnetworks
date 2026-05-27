THRESHOLDS = {
    "availability_percent": {
        "warning_below": 99.9,
        "critical_below": 99.5,
        "unit": "%",
    },
    "latency_ms": {
        "warning_above": 20,
        "critical_above": 35,
        "unit": "ms",
    },
    "packet_loss_percent": {
        "warning_above": 0.5,
        "critical_above": 1.0,
        "unit": "%",
    },
    "throughput_mbps": {
        "warning_below": 300,
        "critical_below": 100,
        "unit": "Mbps",
    },
    "cpu_percent": {
        "warning_above": 75,
        "critical_above": 90,
        "unit": "%",
    },
    "memory_percent": {
        "warning_above": 80,
        "critical_above": 95,
        "unit": "%",
    },
}
 

def _format_reason(metric_name, metric_value, status, rule_name, threshold):
    unit = THRESHOLDS.get(metric_name, {}).get("unit", "")
    direction = "below" if rule_name.endswith("_below") else "above"
    suffix = f" {unit}" if unit else ""
    return (
        f"{metric_name} is {status}: {metric_value}{suffix} is "
        f"{direction} threshold {threshold}{suffix}"
    )


def evaluate_metric(metric_name, metric_value):
    rules = THRESHOLDS.get(metric_name)

    if rules is None:
        return {
            "value": metric_value,
            "status": "unknown",
            "reason": f"No threshold configured for {metric_name}",
        }

    if not isinstance(metric_value, (int, float)):
        return {
            "value": metric_value,
            "status": "unknown",
            "reason": f"{metric_name} must be numeric to evaluate health",
        }

    if "critical_below" in rules and metric_value < rules["critical_below"]:
        return {
            "value": metric_value,
            "status": "critical",
            "reason": _format_reason(
                metric_name, metric_value, "critical", "critical_below", rules["critical_below"]
            ),
        }

    if "critical_above" in rules and metric_value > rules["critical_above"]:
        return {
            "value": metric_value,
            "status": "critical",
            "reason": _format_reason(
                metric_name, metric_value, "critical", "critical_above", rules["critical_above"]
            ),
        }

    if "warning_below" in rules and metric_value < rules["warning_below"]:
        return {
            "value": metric_value,
            "status": "warning",
            "reason": _format_reason(
                metric_name, metric_value, "warning", "warning_below", rules["warning_below"]
            ),
        }

    if "warning_above" in rules and metric_value > rules["warning_above"]:
        return {
            "value": metric_value,
            "status": "warning",
            "reason": _format_reason(
                metric_name, metric_value, "warning", "warning_above", rules["warning_above"]
            ),
        }

    return {
        "value": metric_value,
        "status": "good",
        "reason": None,
    }


def evaluate_node(node_kpis):
    metrics = {
        metric_name: evaluate_metric(metric_name, metric_value)
        for metric_name, metric_value in node_kpis.items()
    }
    statuses = [metric["status"] for metric in metrics.values()]
    reasons = [
        metric["reason"]
        for metric in metrics.values()
        if metric["status"] in {"warning", "critical"} and metric["reason"]
    ]

    if "critical" in statuses:
        status = "critical"
    elif "warning" in statuses:
        status = "warning"
    elif statuses and all(metric_status == "unknown" for metric_status in statuses):
        status = "unknown"
    else:
        status = "good"

    return {
        "status": status,
        "reasons": reasons,
        "metrics": metrics,
    }


def evaluate_kpis(kpis):
    return {
        node_id: evaluate_node(node_kpis)
        for node_id, node_kpis in kpis.items()
    }
