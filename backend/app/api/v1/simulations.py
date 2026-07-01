from fastapi import APIRouter, HTTPException

from app.config import settings
from app.schemas.simulation import SimulationRequest, SimulationResponse
from app.services.simulation_engine import run_simulation

router = APIRouter(prefix="/simulations", tags=["simulations"])


@router.post("/run", response_model=SimulationResponse)
async def run_simulation_endpoint(payload: SimulationRequest) -> SimulationResponse:
    if len(payload.criteria) == 0 or len(payload.scenarios) == 0:
        raise HTTPException(status_code=422, detail="At least one criterion and scenario required")

    runs = min(payload.runs, settings.max_simulation_runs)
    return run_simulation(payload.criteria, payload.scenarios, runs=runs)
