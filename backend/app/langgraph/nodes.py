import json
import re
from datetime import datetime, timezone
from typing import Dict, Any
from langchain_core.runnables import RunnableConfig

from app.langgraph.state import AgentState
from app.langgraph.prompts import INTENT_DETECTOR_PROMPT, RESPONSE_GENERATOR_PROMPT
from app.langgraph.tools import (
    execute_llm_call,
    log_interaction_tool,
    edit_interaction_tool,
    retrieve_hcp_history_tool,
    meeting_summary_tool,
    follow_up_recommendation_tool,
    search_interaction_tool
)

def clean_json_response(response_str: str) -> str:
    """
    Cleans up any markdown fencing (e.g., ```json) around the response string
    to ensure it is parseable as JSON.
    """
    cleaned = response_str.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*\n", "", cleaned)
        cleaned = re.sub(r"\n```$", "", cleaned)
    return cleaned.strip()

# ================= Node 1: Intent Detector =================
def intent_detector(state: AgentState, config: RunnableConfig) -> Dict[str, Any]:
    """
    Node: intent_detector
    Purpose: Detect user intent, identify the tool to run, and extract its parameters.
    
    This node takes the user query, templates it with the current local time context,
    and runs it through the LLM. The LLM returns a structured JSON mapping out the intent,
    selected tool, and necessary arguments parsed from the message.
    """
    query = state.get("query", "")
    current_time = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    
    # Render the intent detection prompt
    prompt = INTENT_DETECTOR_PROMPT.format(
        query=query,
        current_time=current_time
    )
    
    # Request JSON response from the LLM
    response_str = execute_llm_call(prompt, json_mode=True)
    cleaned_response = clean_json_response(response_str)
    
    intent = "general"
    chosen_tool = None
    tool_params = {}
    
    try:
        parsed = json.loads(cleaned_response)
        intent = parsed.get("intent", "general")
        chosen_tool = parsed.get("chosen_tool")
        tool_params = parsed.get("tool_params", {})
    except Exception as e:
        # Graceful fallback: log warning and proceed as conversational agent
        print(f"Error parsing intent detector response: {e}. Raw response: {response_str}")
        # Apply rule-based fallback check on the text as a backup
        fallback_res = execute_llm_call(prompt, json_mode=True) # retry or fallback
        try:
            parsed = json.loads(clean_json_response(fallback_res))
            intent = parsed.get("intent", "general")
            chosen_tool = parsed.get("chosen_tool")
            tool_params = parsed.get("tool_params", {})
        except Exception:
            pass

    return {
        "intent": intent,
        "chosen_tool": chosen_tool,
        "tool_params": tool_params,
        "error": None
    }


# ================= Node 2: Tool Executor =================
def tool_executor(state: AgentState, config: RunnableConfig) -> Dict[str, Any]:
    """
    Node: tool_executor
    Purpose: Execute the tool determined by the intent_detector node.
    
    This node extracts the active SQLAlchemy database session and current logged-in User
    from the graph run config (under configurable). It matches the chosen_tool name
    and delegates execution to the corresponding python tool implementation.
    """
    chosen_tool = state.get("chosen_tool")
    tool_params = state.get("tool_params", {})
    
    # Retrieve DB session and current user injected from route boundary
    print(f"DEBUG NODES: config keys: {list(config.keys()) if isinstance(config, dict) else type(config)}")
    print(f"DEBUG NODES: configurable: {config.get('configurable', {}) if isinstance(config, dict) else 'None'}")
    db = config.get("configurable", {}).get("db")
    current_user = config.get("configurable", {}).get("current_user")
    
    if not chosen_tool:
        # No tool selected, skip execution and return empty result
        return {"tool_result": "No tool executed."}
        
    if not db or not current_user:
        return {
            "error": "Internal Error: Database session or user context not found in agent configuration."
        }

    try:
        result = None
        if chosen_tool == "log_interaction":
            result = log_interaction_tool(tool_params, db, current_user)
        elif chosen_tool == "edit_interaction":
            result = edit_interaction_tool(tool_params, db, current_user)
        elif chosen_tool == "retrieve_history":
            result = retrieve_hcp_history_tool(tool_params, db, current_user)
        elif chosen_tool == "meeting_summary":
            result = meeting_summary_tool(tool_params, db, current_user)
        elif chosen_tool == "recommendation":
            result = follow_up_recommendation_tool(tool_params, db, current_user)
        elif chosen_tool == "search":
            result = search_interaction_tool(tool_params, db, current_user)
        else:
            return {"error": f"Unknown tool specified: '{chosen_tool}'."}

        return {"tool_result": result}
    except Exception as e:
        return {"error": f"Exception encountered during tool '{chosen_tool}' execution: {str(e)}"}


# ================= Node 3: Response Generator =================
def response_generator(state: AgentState, config: RunnableConfig) -> Dict[str, Any]:
    """
    Node: response_generator
    Purpose: Formulate a conversational and professional Markdown response to the user.
    
    Takes the execution outcome (or errors if any), intent context, and initial query,
    then prompts the LLM to format the response as a friendly copilot for the representative.
    """
    query = state.get("query", "")
    intent = state.get("intent", "general")
    chosen_tool = state.get("chosen_tool", "None")
    tool_result = state.get("tool_result")
    error = state.get("error")
    
    # Convert structured tool result to a readable string format for prompt inclusion
    if isinstance(tool_result, dict):
        tool_result_str = json.dumps(tool_result, indent=2)
    else:
        tool_result_str = str(tool_result)

    prompt = RESPONSE_GENERATOR_PROMPT.format(
        query=query,
        intent=intent,
        tool_name=chosen_tool,
        tool_result=tool_result_str,
        error=error or "None"
    )
    
    # Call the LLM to synthesize final user text
    response_text = execute_llm_call(prompt, json_mode=False)
    
    return {"response": response_text}
