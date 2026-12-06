"""
API endpoints for Open Data Hubs (Hugging Face, Kaggle BYOK, Direct URL / GitHub).
Includes 2-second Hugging Face Quick Health Peek and SSE live import progress.
"""

from __future__ import annotations

import json
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel, Field
from sse_starlette.sse import EventSourceResponse

from app.core.auth import AuthenticatedUser, get_current_user
from app.services.hubs_service import hubs_service

router = APIRouter(prefix="/hubs", tags=["Open Data Hubs"])


class HubImportRequest(BaseModel):
    provider: str = Field(..., pattern="^(huggingface|kaggle|url)$")
    source_id: Optional[str] = Field(default=None, max_length=200)
    url: Optional[str] = Field(default=None, max_length=1000)
    config: Optional[str] = Field(default=None, max_length=120)
    split: Optional[str] = Field(default=None, max_length=120)
    max_rows: int = Field(default=100_000, ge=100, le=100_000)


@router.get("/search", response_model=Dict[str, Any])
async def search_hubs(
    provider: str = Query("huggingface", pattern="^(huggingface|kaggle)$"),
    q: str = Query("", max_length=150),
    limit: int = Query(18, ge=1, le=30),
    x_kaggle_username: Optional[str] = Header(default=None),
    x_kaggle_key: Optional[str] = Header(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """Searches public datasets on Hugging Face (zero-auth) or Kaggle (BYOK headers)."""
    try:
        if provider == "huggingface":
            items = await hubs_service.search_huggingface(query=q, limit=limit)
        else:
            items = await hubs_service.search_kaggle(
                query=q,
                username=x_kaggle_username or "",
                api_key=x_kaggle_key or "",
                limit=limit,
            )
        return {"status": "success", "provider": provider, "items": items}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Hub search failed: {str(e)}")


@router.get("/huggingface/{repo_id:path}/peek", response_model=Dict[str, Any])
async def peek_huggingface_health(
    repo_id: str,
    config: Optional[str] = Query(default=None),
    split: Optional[str] = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """2-second Quick Health Peek on 100 sample rows from Hugging Face before importing."""
    try:
        data = await hubs_service.peek_huggingface_health(repo_id=repo_id, config=config, split=split)
        return {"status": "success", "data": data}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Health peek failed: {str(e)}")


@router.get("/huggingface/{repo_id:path}/info", response_model=Dict[str, Any])
async def inspect_huggingface(
    repo_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """Lists available configs, splits, and Parquet shards for a Hugging Face dataset."""
    try:
        data = await hubs_service.inspect_huggingface(repo_id=repo_id)
        return {"status": "success", "data": data}
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Inspect failed: {str(e)}")


def _select_import_generator(
    req: HubImportRequest,
    owner_id: str,
    kaggle_user: Optional[str],
    kaggle_key: Optional[str],
):
    if req.provider == "huggingface":
        if not req.source_id:
            raise ValueError("source_id is required for Hugging Face imports.")
        return hubs_service.import_huggingface_stream(
            repo_id=req.source_id.strip(),
            owner_id=owner_id,
            config=req.config,
            split=req.split,
            max_rows=req.max_rows,
        )
    if req.provider == "kaggle":
        if not req.source_id:
            raise ValueError("source_id ('owner/slug') is required for Kaggle imports.")
        return hubs_service.import_kaggle_stream(
            dataset_ref=req.source_id.strip(),
            username=kaggle_user or "",
            api_key=kaggle_key or "",
            owner_id=owner_id,
        )
    if not req.url:
        raise ValueError("url is required for Direct URL imports.")
    return hubs_service.import_direct_url_stream(url=req.url.strip(), owner_id=owner_id)


@router.post("/import/stream")
async def import_from_hub_stream(
    req: HubImportRequest,
    x_kaggle_username: Optional[str] = Header(default=None),
    x_kaggle_key: Optional[str] = Header(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """Streams live SSE progress events (fetching -> parsing -> profiling -> ready) for hub imports."""
    async def event_generator():
        try:
            gen = _select_import_generator(req, current_user.user_id, x_kaggle_username, x_kaggle_key)
            async for event in gen:
                yield {"event": event.get("stage", "progress"), "data": json.dumps(event)}
        except Exception as e:
            yield {"event": "error", "data": json.dumps({"stage": "error", "message": str(e)})}

    return EventSourceResponse(event_generator())


@router.post("/import", response_model=Dict[str, Any])
async def import_from_hub(
    req: HubImportRequest,
    x_kaggle_username: Optional[str] = Header(default=None),
    x_kaggle_key: Optional[str] = Header(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """Non-streaming fallback endpoint for hub dataset imports."""
    try:
        gen = _select_import_generator(req, current_user.user_id, x_kaggle_username, x_kaggle_key)
        final_event: Dict[str, Any] = {}
        async for event in gen:
            final_event = event
        return {"status": "success", "data": final_event}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Hub import failed: {str(e)}")
