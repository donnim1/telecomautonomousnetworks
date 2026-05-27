from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.telemetry import router as telemetry_router
from api.topology import router as topology_router


app = FastAPI(title="Telecom Autonomous Network")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:8080", "http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(topology_router)
app.include_router(telemetry_router)


@app.get("/")
def health_check():
    return {"status": "ok", "service": "telecom-autonomous-network"}
