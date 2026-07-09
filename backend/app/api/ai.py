import json
import re
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.services.ai_agent import crm_ai_agent
from app.models.activity_log import ActivityLog
from app.langgraph.tools import execute_llm_call
from app.langgraph.nodes import clean_json_response
from app.core.logging import logger

router = APIRouter()

class AIQueryRequest(BaseModel):
    query: str

class AIQueryResponse(BaseModel):
    response: str
    intent: str
    filters: dict

class AIExtractRequest(BaseModel):
    text: str
    current_time: Optional[str] = None

class AIExtractResponse(BaseModel):
    doctor: str
    summary: str
    products: List[str]
    sentiment: str
    action_items: str
    follow_up: str
    hospital: str = ""
    samples: str = ""
    diseases: List[str] = []

EXTRACTION_PROMPT_TEMPLATE = """You are a clinical AI CRM assistant. Your job is to analyze the following natural language discussion, notes, or messages from a pharmaceutical representative meeting, and extract key entities, sentiment, summaries, action items, and follow-up recommendations.

User Meeting Notes / Input Text:
"{text}"

Current Local Time Context (use for relative dates like "today", "yesterday", "next week", "July 15th"):
{current_time}

Identify and extract the following fields:
1. "doctor": Name of the doctor / HCP (e.g., "Sarah Connor").
2. "hospital": Name of the hospital or clinic affiliation mentioned (e.g., "City Medical Center").
3. "summary": Summarize the discussion concisely in 2-3 sentences.
4. "products": List of pharmaceutical products or medicines discussed (e.g. ["Cardioguard Forte", "Vaxshield Pro"]).
5. "sentiment": Determine physician's sentiment as exactly one of: "Positive", "Neutral", "Negative".
6. "action_items": Specific follow-up recommendations and next steps.
7. "follow_up": Follow-up date if mentioned or implied, formatted strictly as YYYY-MM-DD. If no specific follow-up date is mentioned, return an empty string "".
8. "samples": Quantity or description of clinical samples distributed.
9. "diseases": List of medical conditions/diseases discussed or mentioned.

You MUST return a valid, clean JSON object and nothing else. No markdown formatting blocks (like ```json), no intro or outro text.

Expected JSON output structure:
{{
  "doctor": "extracted doctor name",
  "hospital": "extracted hospital name",
  "summary": "concise meeting summary",
  "products": ["product 1", "product 2"],
  "sentiment": "Positive" | "Neutral" | "Negative",
  "action_items": "generated action items and next steps",
  "follow_up": "YYYY-MM-DD or empty string",
  "samples": "extracted sample info",
  "diseases": ["disease 1", "disease 2"]
}}
"""

@router.post("/query", response_model=AIQueryResponse)
def execute_ai_query(
    request: AIQueryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        # Run our compiled modular LangGraph workflow
        initial_state = {
            "query": request.query,
            "intent": "general",
            "chosen_tool": None,
            "tool_params": {},
            "tool_result": None,
            "response": "",
            "error": None
        }
        
        # Inject thread session, DB session and User context into the workflow configuration
        config = {
            "configurable": {
                "thread_id": f"session-user-{current_user.id}",
                "db": db,
                "current_user": current_user
            }
        }
        
        # Invoke the graph
        output = crm_ai_agent.invoke(initial_state, config=config)
        
        # Log AI query trigger
        log = ActivityLog(
            user_id=current_user.id,
            action="ai_query",
            details=f"Query: '{request.query}' | Parsed Intent: '{output.get('intent')}'"
        )
        db.add(log)
        db.commit()
        
        # Return response mapping tool_params to filters to keep frontend compatibility
        return AIQueryResponse(
            response=output.get("response", ""),
            intent=output.get("intent", "general"),
            filters=output.get("tool_params", {})
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI execution error: {str(e)}")

@router.post("/extract", response_model=AIExtractResponse)
def execute_ai_extraction(
    request: AIExtractRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        current_time_str = request.current_time or datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        
        prompt = EXTRACTION_PROMPT_TEMPLATE.format(
            text=request.text,
            current_time=current_time_str
        )
        
        response_str = execute_llm_call(prompt, json_mode=True)
        cleaned_response = clean_json_response(response_str)
        
        # Log AI extraction request to the activity_logs database table
        log = ActivityLog(
            user_id=current_user.id,
            action="ai_extraction",
            details=f"Input Text: '{request.text[:150]}...' | User: {current_user.email}"
        )
        db.add(log)
        db.commit()
        
        try:
            parsed = json.loads(cleaned_response)
        except Exception as e:
            # Fallback to local regex parsing if the LLM output was invalid JSON
            logger.warning(f"Failed to parse JSON response from AI: {e}. Raw response: {response_str}")
            parsed = {
                "doctor": "",
                "hospital": "",
                "summary": "Parsed input: " + request.text,
                "products": [],
                "sentiment": "Neutral",
                "action_items": "",
                "follow_up": "",
                "samples": "",
                "diseases": []
            }
            # Simple fallback parser on text:
            text_lower = request.text.lower()
            if "positive" in text_lower or "excited" in text_lower or "great" in text_lower:
                parsed["sentiment"] = "Positive"
            elif "negative" in text_lower or "uninterested" in text_lower or "disliked" in text_lower:
                parsed["sentiment"] = "Negative"
                
            # Attempt to extract doctor (e.g. Dr. Lastname)
            doc_match = re.search(r'(?:dr\.|doctor)\s+([a-za-z]+)', text_lower)
            if doc_match:
                parsed["doctor"] = "Dr. " + doc_match.group(1).capitalize()
                
        # Return structured response
        return AIExtractResponse(
            doctor=parsed.get("doctor", ""),
            summary=parsed.get("summary", ""),
            products=parsed.get("products", []) or [],
            sentiment=parsed.get("sentiment", "Neutral"),
            action_items=parsed.get("action_items", ""),
            follow_up=parsed.get("follow_up", ""),
            hospital=parsed.get("hospital", ""),
            samples=parsed.get("samples", ""),
            diseases=parsed.get("diseases", []) or []
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI extraction error: {str(e)}")
