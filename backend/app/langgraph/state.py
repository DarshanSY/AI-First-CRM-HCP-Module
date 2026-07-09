from typing import TypedDict, Any, Dict, List, Optional

class AgentState(TypedDict):
    """
    Represents the state of our LangGraph AI agent across nodes.
    """
    query: str
    intent: str
    chosen_tool: Optional[str]
    tool_params: Dict[str, Any]
    tool_result: Any
    response: str
    error: Optional[str]
