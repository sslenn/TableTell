"""
Prompt-driven and schema-aware SQL generator for DuckDB.
Supports Gemini AI and OpenAI-compatible endpoints with schema-aware offline fallback.
"""

import os
import re
import json
import logging
import httpx
from typing import Dict, Any, List, Optional
from app.core.config import settings

logger = logging.getLogger("tabletell.sql_generator")

# Optional Google GenAI SDK
HAS_GENAI = False
try:
    from google import genai
    from google.genai import types
    HAS_GENAI = True
except ImportError:
    HAS_GENAI = False
    class DummyTypes:
        class GenerateContentConfig:
            def __init__(self, system_instruction: Optional[str] = None, temperature: Optional[float] = None):
                self.system_instruction = system_instruction
                self.temperature = temperature
    types = DummyTypes()


class UniversalResponse:
    """Wraps text responses to match Google GenAI response interface."""
    def __init__(self, text: str):
        self.text = text


class UniversalChunk:
    """Wraps streaming text chunks to match Google GenAI stream interface."""
    def __init__(self, text: str):
        self.text = text


class UniversalModelService:
    """
    OpenAI-compatible and custom Router service adapter (e.g. https://api.openai.com/v1).
    Provides `.generate_content()` and `.generate_content_stream()` matching Google GenAI API.
    """
    def __init__(self, api_key: str, endpoint: str):
        self.api_key = api_key
        clean_ep = endpoint.rstrip("/")
        if "/chat/completions" in clean_ep:
            self.chat_url = clean_ep
        elif clean_ep.endswith("/v1"):
            self.chat_url = f"{clean_ep}/chat/completions"
        else:
            self.chat_url = f"{clean_ep}/v1/chat/completions"

    def _build_payload(self, model: str, contents: str, config: Any = None, stream: bool = False) -> Dict[str, Any]:
        messages = []
        system_instruction = None
        temperature = 0.1

        if config:
            if hasattr(config, "system_instruction") and config.system_instruction:
                system_instruction = str(config.system_instruction)
            elif isinstance(config, dict) and "system_instruction" in config:
                system_instruction = str(config["system_instruction"])

            if hasattr(config, "temperature") and config.temperature is not None:
                temperature = config.temperature
            elif isinstance(config, dict) and "temperature" in config:
                temperature = config["temperature"]

        if system_instruction:
            messages.append({"role": "system", "content": system_instruction})
        messages.append({"role": "user", "content": contents})

        payload: Dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": temperature
        }
        if stream:
            payload["stream"] = True
        return payload

    def _candidate_models(self, primary_model: str) -> List[str]:
        candidates = [primary_model] if primary_model else []
        for fallback in ["gemini-2.5-flash", "gemini-2.0-flash", "gpt-4o-mini"]:
            if fallback not in candidates:
                candidates.append(fallback)
        return candidates

    def generate_content(self, model: str, contents: str, config: Any = None) -> UniversalResponse:
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        last_err: Optional[Exception] = None
        with httpx.Client(timeout=18.0) as client:
            for candidate in self._candidate_models(model):
                try:
                    payload = self._build_payload(candidate, contents, config, stream=False)
                    resp = client.post(self.chat_url, headers=headers, json=payload)
                    resp.raise_for_status()
                    data = resp.json()
                    text = data["choices"][0]["message"].get("content", "")
                    if text:
                        return UniversalResponse(text)
                except httpx.HTTPStatusError as err:
                    last_err = err
                    if err.response.status_code in (401, 403):
                        logger.warning("Router rejected API key (HTTP %s); aborting retries.", err.response.status_code)
                        break
                    continue
                except Exception as err:
                    last_err = err
                    continue
        if last_err:
            raise last_err
        raise RuntimeError("No content returned from model endpoint.")

    def generate_content_stream(self, model: str, contents: str, config: Any = None):
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        last_err: Optional[Exception] = None
        for candidate in self._candidate_models(model):
            payload = self._build_payload(candidate, contents, config, stream=True)
            try:
                with httpx.Client(timeout=45.0) as client:
                    with client.stream("POST", self.chat_url, headers=headers, json=payload) as response:
                        response.raise_for_status()
                        yielded_any = False
                        for line in response.iter_lines():
                            if line.startswith("data: "):
                                data_str = line[6:].strip()
                                if data_str == "[DONE]":
                                    break
                                try:
                                    d = json.loads(data_str)
                                    token = d["choices"][0]["delta"].get("content", "")
                                    if token:
                                        yielded_any = True
                                        yield UniversalChunk(token)
                                except Exception:
                                    continue
                        if yielded_any:
                            return
            except Exception as err:
                last_err = err
                continue
        if last_err:
            raise last_err


class UniversalClient:
    """Universal AI Client holding `.models` service."""
    def __init__(self, api_key: str, endpoint: str):
        self.models = UniversalModelService(api_key, endpoint)


class GoogleGenAIModelService:
    """
    Native Google Generative Language REST service adapter (`https://generativelanguage.googleapis.com/v1beta`).
    Supports both `AIza...` and `AQ....` Gemini API keys with automatic model fallback.
    """
    BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
    FALLBACK_MODELS = [
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-2.5-flash-lite",
        "gemini-flash-latest",
    ]

    def __init__(self, api_key: str):
        self.api_key = api_key

    def _normalize_model(self, model: str) -> str:
        raw = (model or "").strip()
        if not raw or "/" in raw:
            return "gemini-2.5-flash"
        return raw

    def _candidate_models(self, primary_model: str) -> List[str]:
        norm = self._normalize_model(primary_model)
        candidates = [norm]
        for fb in self.FALLBACK_MODELS:
            if fb not in candidates:
                candidates.append(fb)
        return candidates

    def _build_payload(self, contents: str, config: Any = None) -> Dict[str, Any]:
        system_instruction = None
        temperature = 0.2
        if config:
            if hasattr(config, "system_instruction") and config.system_instruction:
                system_instruction = str(config.system_instruction)
            elif isinstance(config, dict) and "system_instruction" in config:
                system_instruction = str(config["system_instruction"])
            if hasattr(config, "temperature") and config.temperature is not None:
                temperature = config.temperature
            elif isinstance(config, dict) and "temperature" in config:
                temperature = config["temperature"]

        payload: Dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": str(contents)}]}],
            "generationConfig": {"temperature": temperature},
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}
        return payload

    def generate_content(self, model: str, contents: str, config: Any = None) -> UniversalResponse:
        payload = self._build_payload(contents, config)
        last_err: Optional[Exception] = None
        with httpx.Client(timeout=18.0) as client:
            for candidate in self._candidate_models(model):
                try:
                    url = f"{self.BASE_URL}/{candidate}:generateContent"
                    resp = client.post(url, params={"key": self.api_key}, json=payload)
                    resp.raise_for_status()
                    data = resp.json()
                    parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                    text = "".join(p.get("text", "") for p in parts if "text" in p)
                    if text:
                        return UniversalResponse(text)
                except httpx.HTTPStatusError as err:
                    last_err = err
                    if err.response.status_code in (401, 403):
                        logger.warning("Gemini rejected API key (HTTP %s); aborting retries.", err.response.status_code)
                        break
                    logger.warning("Gemini model %s returned HTTP %s; trying fallback.", candidate, err.response.status_code)
                    continue
                except Exception as err:
                    last_err = err
                    continue
        if last_err:
            raise last_err
        raise RuntimeError("No content returned from Google Gemini API.")

    def generate_content_stream(self, model: str, contents: str, config: Any = None):
        payload = self._build_payload(contents, config)
        last_err: Optional[Exception] = None
        for candidate in self._candidate_models(model):
            url = f"{self.BASE_URL}/{candidate}:streamGenerateContent"
            try:
                with httpx.Client(timeout=35.0) as client:
                    with client.stream("POST", url, params={"key": self.api_key, "alt": "sse"}, json=payload) as response:
                        response.raise_for_status()
                        yielded_any = False
                        for line in response.iter_lines():
                            if line.startswith("data: "):
                                data_str = line[6:].strip()
                                if not data_str or data_str == "[DONE]":
                                    continue
                                try:
                                    d = json.loads(data_str)
                                    parts = d.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                                    token = "".join(p.get("text", "") for p in parts if "text" in p)
                                    if token:
                                        yielded_any = True
                                        yield UniversalChunk(token)
                                except Exception:
                                    continue
                        if yielded_any:
                            return
            except Exception as err:
                last_err = err
                continue
        if last_err:
            raise last_err


class GoogleGenAIClient:
    """Google Gemini native REST client holding `.models` service."""
    def __init__(self, api_key: str):
        self.models = GoogleGenAIModelService(api_key)


SYSTEM_PROMPT = """You are TableTell, an expert AI Data Analyst and Business Intelligence Engineer.
Your task is to write high-efficiency, clean SQL for DuckDB to answer user analytical questions on tabular, semi-structured (JSON/logs), and text-rich datasets.

RULES FOR DUCKDB SQL:
1. TARGET TABLE: Always query from the table named '{dataset_id}'.
2. COLUMN NAMES: Strictly use exact column names from the provided schema. Wrap column names in double quotes if needed.
3. AGGREGATIONS: Use standard SQL aggregations (SUM, AVG, COUNT, MIN, MAX, STDDEV_SAMP, MEDIAN, QUANTILE_CONT, CORR, GROUP BY, ORDER BY, LIMIT).
4. TEXT & SEMI-STRUCTURED QUERIES: For long text, review, or log columns, use DuckDB text/JSON functions such as LENGTH(col), array_length(string_split(trim(col), ' ')) for word counts, LOWER(col) LIKE '%keyword%', regexp_matches(col, '...'), or json_extract_string(col, '$.key') when querying unflattened JSON string columns. When asked to inspect noisy, longest, or matching text records, return concise relevant columns with LIMIT 25.
5. LIMIT: Do NOT artificially restrict GROUP BY categorical queries with small limits unless the user explicitly requested a top N (e.g. 'top 5'). When aggregating by category, allow returning all groups. If the user asks for 'all rows', 'all records', or raw data, allow up to LIMIT 1000.
6. NO MARKDOWN: Output ONLY the executable SQL query inside a ```sql ``` block. No conversational fluff outside.
"""


def get_gemini_client(api_key: Optional[str] = None):
    chosen_key = (
        api_key
        or getattr(settings, "AI_API_KEY", None)
        or getattr(settings, "GEMINI_API_KEY", None)
        or getattr(settings, "GOOGLE_API_KEY", None)
        or os.environ.get("AI_API_KEY")
        or os.environ.get("GEMINI_API_KEY")
        or os.environ.get("GOOGLE_API_KEY")
    )
    endpoint = (
        getattr(settings, "AI_ENDPOINT", None)
        or os.environ.get("AI_ENDPOINT", "")
    )

    if not chosen_key:
        return None

    # Native Google Gemini keys (AIza... or AQ....) or generativelanguage endpoint
    if chosen_key.startswith(("AIza", "AQ.")) or "generativelanguage.googleapis.com" in endpoint:
        return GoogleGenAIClient(api_key=chosen_key)

    # Router/Proxy or OpenAI-format key
    if endpoint or chosen_key.startswith("sk-"):
        target_endpoint = endpoint or "https://api.openai.com/v1"
        return UniversalClient(api_key=chosen_key, endpoint=target_endpoint)

    # Native Google GenAI SDK fallback
    if HAS_GENAI:
        try:
            return genai.Client(api_key=chosen_key)
        except Exception:
            return None

    return None


def extract_sql(raw_text: str) -> str:
    """Extracts raw SQL from LLM response fences or leading prose."""
    if not raw_text:
        return ""
    match = re.search(r"```(?:sql)?\s*(.*?)\s*```", raw_text, re.DOTALL | re.IGNORECASE)
    if match:
        return match.group(1).strip().rstrip(";")
    # Strip leading conversational text if the model omitted markdown fences
    stmt_match = re.search(r"\b((?:WITH|SELECT)\b[\s\S]*)", raw_text, re.IGNORECASE)
    if stmt_match:
        return stmt_match.group(1).strip().rstrip(";")
    return raw_text.strip().rstrip(";")


def auto_repair_column_binder(failed_sql: str, error_msg: str, candidate_cols: List[str]) -> Optional[str]:
    """Extracts invalid column from DuckDB BinderException and replaces with nearest valid candidate."""
    match = re.search(r'Referenced column "([^"]+)" not found', error_msg)
    if not match or not candidate_cols:
        return None
    invalid_col = match.group(1)

    # Pick candidate
    replacement = candidate_cols[0]
    for c in candidate_cols:
        if not c.lower().endswith("id") and not c.lower().endswith("_id"):
            replacement = c
            break

    repaired_sql = re.sub(rf'\b{re.escape(invalid_col)}\b', replacement, failed_sql)
    return repaired_sql if repaired_sql != failed_sql else None


def simulate_sql_fallback(
    query: str,
    dataset_id: str,
    col_names: List[str],
    dtypes: Dict[str, str]
) -> str:
    """
    Schema-aware SQL generator for offline mode (when AI keys are not configured).
    Dynamically inspects the actual dataset schema and matches query keywords against
    real columns so it never queries non-existent columns.
    """
    if not col_names:
        return f"SELECT * FROM {dataset_id} LIMIT 10"

    q = query.lower()

    numeric_cols = []
    date_cols = []
    categorical_cols = []

    for col in col_names:
        t = dtypes.get(col, "").upper()
        c_lower = col.lower()
        if any(nt in t for nt in ["INT", "FLOAT", "DOUBLE", "DECIMAL", "NUMERIC", "REAL"]):
            numeric_cols.append(col)
        elif any(dt in t for dt in ["DATE", "TIME", "TIMESTAMP"]) or any(d in c_lower for d in ["date", "time", "day", "month", "year"]):
            date_cols.append(col)
        else:
            categorical_cols.append(col)

    # Score categorical columns
    best_cat = None
    best_cat_score = -1
    for col in categorical_cols:
        c_clean = col.lower().replace("_", " ")
        words = c_clean.split()
        score = 0
        if c_clean in q:
            score += 10
        for w in words:
            if len(w) > 2 and w in q:
                score += 4
        if col.lower().endswith("id") or col.lower().endswith("_id"):
            score -= 3
        if score > best_cat_score:
            best_cat_score = score
            best_cat = col

    # Score numeric columns
    best_num = None
    best_num_score = -1
    for col in numeric_cols:
        c_clean = col.lower().replace("_", " ")
        words = c_clean.split()
        score = 0
        if c_clean in q:
            score += 10
        for w in words:
            if len(w) > 2 and w in q:
                score += 4
        for kw in ["revenue", "price", "value", "spend", "amount", "cost", "total", "sales", "transaction", "order", "val"]:
            if kw in q and kw in c_clean:
                score += 5
        if score > best_num_score:
            best_num_score = score
            best_num = col

    if not best_cat:
        non_id = [c for c in categorical_cols if not c.lower().endswith("id") and not c.lower().endswith("_id")]
        best_cat = non_id[0] if non_id else (categorical_cols[0] if categorical_cols else col_names[0])

    if not best_num and numeric_cols:
        best_num = numeric_cols[0]

    # Date / Trend query
    if any(tw in q for tw in ["trend", "time", "date", "daily", "monthly", "growth", "over time"]) and date_cols:
        date_col = date_cols[0]
        if best_num:
            return f'SELECT "{date_col}", ROUND(SUM("{best_num}"), 2) AS total_{best_num}, COUNT(*) AS count FROM {dataset_id} GROUP BY "{date_col}" ORDER BY "{date_col}" ASC LIMIT 100'
        return f'SELECT "{date_col}", COUNT(*) AS count FROM {dataset_id} GROUP BY "{date_col}" ORDER BY "{date_col}" ASC LIMIT 100'

    # Standard aggregation
    if best_cat and best_num:
        return f'SELECT "{best_cat}", COUNT(*) AS total_records, ROUND(AVG("{best_num}"), 2) AS avg_{best_num}, ROUND(SUM("{best_num}"), 2) AS total_{best_num} FROM {dataset_id} GROUP BY "{best_cat}" ORDER BY total_records DESC'
    elif best_cat:
        return f'SELECT "{best_cat}", COUNT(*) AS total_records FROM {dataset_id} GROUP BY "{best_cat}" ORDER BY total_records DESC'
    else:
        return f"SELECT * FROM {dataset_id} LIMIT 50"


def generate_sql(
    user_query: str,
    dataset_id: str,
    schema_digest: str,
    col_names: List[str],
    dtypes: Dict[str, str],
    api_key: Optional[str] = None,
) -> str:
    """Orchestrates SQL generation using Gemini or schema-aware fallback."""
    client = get_gemini_client(api_key=api_key)
    if client:
        try:
            prompt = f"""Dataset Schema:
{schema_digest}

User Question:
"{user_query}"

Write a valid DuckDB SQL query to answer this analytical question. Table name is '{dataset_id}'."""

            resp = client.models.generate_content(
                model=settings.DEFAULT_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT.format(dataset_id=dataset_id),
                    temperature=0.1
                )
            )
            return extract_sql(resp.text)
        except Exception:
            return simulate_sql_fallback(user_query, dataset_id, col_names, dtypes)
    else:
        return simulate_sql_fallback(user_query, dataset_id, col_names, dtypes)
