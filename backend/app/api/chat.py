"""
API endpoints for LangGraph Agent Chat (Synchronous and SSE Streaming).
"""

import json
import asyncio
import logging
from typing import Any
from fastapi import APIRouter, HTTPException, Request, Depends
from sse_starlette.sse import EventSourceResponse
from app.agent.graph import tabletell_agent
from app.services.dataset_service import dataset_service
from app.services.quality_service import quality_service
from app.schemas.analytics import ChatRequest
from app.core.auth import get_current_user, AuthenticatedUser
from app.core.rate_limit import check_and_apply_ai_access

logger = logging.getLogger("tabletell.chat")

router = APIRouter(prefix="/chat", tags=["Agent Chat & Analysis"])


@router.post("")
async def chat_endpoint(
    req: ChatRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user)
):
    """Standard synchronous chat endpoint returning complete analytical payload."""
    access = check_and_apply_ai_access(request, current_user, increment=True)

    try:
        dataset_service.get_dataset_detail(req.dataset_id, owner_id=current_user.user_id)
        schema_digest = quality_service.get_schema_digest(req.dataset_id, version=req.version)
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Dataset error: {str(e)}")

    initial_state = {
        "dataset_id": req.dataset_id,
        "version": req.version,
        "user_query": req.query,
        "schema_digest": schema_digest,
        "generated_sql": None,
        "execution_result": None,
        "retry_count": 0,
        "max_retries": req.max_retries,
        "self_healed": False,
        "plotly_spec": None,
        "summary_markdown": None,
        "error": None,
        "status": "planning",
        "history": [],
        "run_id": None,
        "api_key": access.get("api_key")
    }

    try:
        final_state = tabletell_agent.invoke(initial_state)
        exec_res = final_state.get("execution_result") or {}

        return {
            "status": "success",
            "summary": final_state.get("summary_markdown"),
            "sql": final_state.get("generated_sql"),
            "plotly_spec": final_state.get("plotly_spec"),
            "table": {
                "columns": exec_res.get("columns", []),
                "rows": exec_res.get("rows", []),
                "row_count": exec_res.get("row_count", 0),
                "duration_ms": exec_res.get("duration_ms", 0)
            },
            "self_healed": final_state.get("self_healed", False),
            "retries": final_state.get("retry_count", 0),
            "dataset_id": req.dataset_id,
            "version": req.version or 1,
            "run_id": final_state.get("run_id")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent workflow error: {str(e)}")


@router.post("/stream")
async def chat_stream_endpoint(
    req: ChatRequest,
    request: Request,
    current_user: AuthenticatedUser = Depends(get_current_user)
):
    """
    Server-Sent Events (SSE) streaming endpoint.
    Emits real-time progression events (planning -> executing -> self-healing -> complete).
    Supports client-side query cancellation and connection abort.
    """
    access = check_and_apply_ai_access(request, current_user, increment=True)

    try:
        dataset_service.get_dataset_detail(req.dataset_id, owner_id=current_user.user_id)
        schema_digest = quality_service.get_schema_digest(req.dataset_id, version=req.version)
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Dataset error: {str(e)}")

    initial_state = {
        "dataset_id": req.dataset_id,
        "version": req.version,
        "user_query": req.query,
        "schema_digest": schema_digest,
        "generated_sql": None,
        "execution_result": None,
        "retry_count": 0,
        "max_retries": req.max_retries,
        "self_healed": False,
        "plotly_spec": None,
        "summary_markdown": None,
        "error": None,
        "status": "planning",
        "history": [],
        "run_id": None,
        "api_key": access.get("api_key")
    }

    async def event_generator():
        if await request.is_disconnected():
            logger.info("Client already disconnected before stream init; skipping.")
            return

        yield {
            "event": "status",
            "data": json.dumps({"step": "planning", "message": "Analyzing schema & generating DuckDB SQL..."})
        }

        loop = asyncio.get_running_loop()
        queue: asyncio.Queue[tuple[str, Any]] = asyncio.Queue()
        cancel_flag = {"cancelled": False}

        def _run_agent_stream():
            try:
                for step_state in tabletell_agent.stream(initial_state):
                    if cancel_flag["cancelled"]:
                        return
                    loop.call_soon_threadsafe(queue.put_nowait, ("step", step_state))
                loop.call_soon_threadsafe(queue.put_nowait, ("done", None))
            except Exception as exc:
                loop.call_soon_threadsafe(queue.put_nowait, ("error", exc))

        worker_future = loop.run_in_executor(None, _run_agent_stream)

        try:
            final_state = dict(initial_state)
            while True:
                if await request.is_disconnected():
                    cancel_flag["cancelled"] = True
                    logger.info("Client aborted connection during LangGraph execution; halting.")
                    return

                try:
                    kind, item = await asyncio.wait_for(queue.get(), timeout=8.0)
                except asyncio.TimeoutError:
                    # Keepalive heartbeat prevents reverse-proxy / browser SSE timeouts
                    yield {"event": "ping", "data": json.dumps({"status": "working"})}
                    continue

                if kind == "done":
                    break
                if kind == "error":
                    raise item

                step_state = item
                for node_name, node_output in step_state.items():
                    if await request.is_disconnected():
                        cancel_flag["cancelled"] = True
                        return

                    if node_name == "generate_sql":
                        yield {
                            "event": "sql",
                            "data": json.dumps({"sql": node_output.get("generated_sql")})
                        }
                    elif node_name == "self_heal":
                        yield {
                            "event": "self_heal",
                            "data": json.dumps({
                                "message": "Interpreting error traceback and auto-repairing SQL...",
                                "repaired_sql": node_output.get("generated_sql"),
                                "retry_count": node_output.get("retry_count")
                            })
                        }
                    elif node_name == "execute_sql":
                        yield {
                            "event": "status",
                            "data": json.dumps({"step": "executing", "message": "Running query on DuckDB engine..."})
                        }
                    final_state = {**final_state, **node_output}

            if await request.is_disconnected():
                return

            exec_res = final_state.get("execution_result") or {}
            payload = {
                "status": "success",
                "summary": final_state.get("summary_markdown"),
                "sql": final_state.get("generated_sql"),
                "plotly_spec": final_state.get("plotly_spec"),
                "table": {
                    "columns": exec_res.get("columns", []),
                    "rows": exec_res.get("rows", []),
                    "row_count": exec_res.get("row_count", 0),
                    "duration_ms": exec_res.get("duration_ms", 0)
                },
                "self_healed": final_state.get("self_healed", False),
                "retries": final_state.get("retry_count", 0),
                "dataset_id": req.dataset_id,
                "version": req.version or 1,
                "run_id": final_state.get("run_id")
            }

            yield {
                "event": "complete",
                "data": json.dumps(payload, default=str)
            }
        except asyncio.CancelledError:
            cancel_flag["cancelled"] = True
            logger.info("SSE streaming connection cancelled by client.")
            return
        except Exception as e:
            cancel_flag["cancelled"] = True
            if not await request.is_disconnected():
                yield {
                    "event": "error",
                    "data": json.dumps({"error": str(e)}, default=str)
                }
        finally:
            cancel_flag["cancelled"] = True
            if not worker_future.done():
                worker_future.cancel()

    return EventSourceResponse(event_generator())
