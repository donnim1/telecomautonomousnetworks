from fastapi import APIRouter, HTTPException

from telemetry.generator import generate_kpis
from telemetry.health import evaluate_kpis
from telemetry.loader import load_kpis


router = APIRouter(prefix="/api", tags=["telemetry"])


@router.get("/kpis")
def get_kpis():
    try:
        return load_kpis()
    except FileNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@router.get("/kpis/live")
def get_live_kpis():
    try:
        return generate_kpis()
    except FileNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@router.get("/kpis/health/live")
def get_live_kpi_health():
    try:
        return evaluate_kpis(generate_kpis())
    except FileNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
