from fastapi import APIRouter, HTTPException

from topology.loader import load_topology


router = APIRouter(prefix="/api", tags=["topology"])


@router.get("/topology")
def get_topology():
    try:
        return load_topology()
    except FileNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
