from langgraph.graph import StateGraph, END
from app.langgraph.state import AgentState
from app.langgraph.nodes import intent_detector, tool_executor, response_generator
from app.langgraph.memory import memory

# Define the workflow graph representing the agent state machine
workflow = StateGraph(AgentState)

# Register modular node functions
workflow.add_node("intent_detector", intent_detector)
workflow.add_node("tool_executor", tool_executor)
workflow.add_node("response_generator", response_generator)

# Define entry point and transition edges
workflow.set_entry_point("intent_detector")
workflow.add_edge("intent_detector", "tool_executor")
workflow.add_edge("tool_executor", "response_generator")
workflow.add_edge("response_generator", END)

# Compile into a runnable agent graph bound with conversational session memory
graph = workflow.compile(checkpointer=memory)
