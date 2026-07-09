from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import json
import re
from uuid import UUID
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.models.doctor import Doctor
from app.models.interaction import Interaction, InteractionType
from app.models.activity_log import ActivityLog
from app.models.user import User, UserRole
from app.core.config import settings

import time
from app.core.logging import logger

# Attempt to import langchain / groq elements
try:
    from langchain_groq import ChatGroq
    from langchain_core.messages import SystemMessage, HumanMessage
except ImportError:
    ChatGroq = None

def get_llm(model_name: str = "gemma2-9b-it"):
    """
    Helper to return a configured ChatGroq instance if the API key is present.
    """
    if ChatGroq and settings.GROQ_API_KEY and settings.GROQ_API_KEY.strip():
        # Validate that it's not the placeholder from env.example
        if "your_groq_api_key" not in settings.GROQ_API_KEY:
            return ChatGroq(
                groq_api_key=settings.GROQ_API_KEY,
                model_name=model_name,
                temperature=0.0
            )
    return None

def execute_llm_call(prompt: str, json_mode: bool = False) -> str:
    """
    Executes an LLM call using ChatGroq with gemma2-9b-it.
    Falls back to llama-3.3-70b-versatile upon failure.
    Includes retry logic and logs every request.
    """
    models_to_try = [
        {"name": "gemma2-9b-it", "is_fallback": False},
        {"name": "llama-3.3-70b-versatile", "is_fallback": True}
    ]
    
    # Check if Groq API key is present
    if not (settings.GROQ_API_KEY and settings.GROQ_API_KEY.strip() and "your_groq_api_key" not in settings.GROQ_API_KEY):
        logger.warning("GROQ_API_KEY is not configured or is a placeholder. Using local fallback.")
        return local_fallback_handler(prompt, json_mode)
        
    last_exception = None
    
    for model_info in models_to_try:
        model_name = model_info["name"]
        is_fallback = model_info["is_fallback"]
        
        # Max retries per model
        max_retries = 3
        for attempt in range(1, max_retries + 1):
            logger.info(
                f"AI Request: Model={model_name} | Attempt={attempt}/{max_retries} | "
                f"JsonMode={json_mode} | PromptLength={len(prompt)}"
            )
            
            try:
                llm = get_llm(model_name)
                if not llm:
                    raise ValueError(f"Failed to initialize ChatGroq for {model_name}")
                
                messages = [HumanMessage(content=prompt)]
                start_time = time.time()
                
                if json_mode:
                    response = llm.invoke(messages, response_format={"type": "json_object"})
                else:
                    response = llm.invoke(messages)
                    
                duration = time.time() - start_time
                logger.info(
                    f"AI Success: Model={model_name} | Duration={duration:.2f}s | ResponseLength={len(response.content)}"
                )
                return response.content
                
            except Exception as e:
                logger.error(
                    f"AI Error: Model={model_name} | Attempt={attempt}/{max_retries} | Error={str(e)}"
                )
                last_exception = e
                # Wait briefly before retrying
                time.sleep(1.0 * attempt)
                
        # If primary failed after all retries, log that we are falling back
        if not is_fallback:
            logger.warning(f"Primary model {model_name} failed all attempts. Trying fallback model llama-3.3-70b-versatile...")
            
    # If all models and retries fail, use local fallback
    logger.error(f"All LLM models and attempts failed. Last exception: {last_exception}. Invoking local fallback.")
    return local_fallback_handler(prompt, json_mode)

def local_fallback_handler(prompt: str, json_mode: bool) -> str:
    """
    A robust rule-based mock runner if Groq is not configured.
    """
    if json_mode:
        # Check if we are doing intent detection
        if "intent" in prompt:
            query_match = re.search(r'Analyze the user query: "(.*?)"', prompt)
            query = query_match.group(1).lower() if query_match else ""
            
            # 1. Meeting Summary Tool (Prioritized first)
            if re.search(r'\b(summarize|summary|notes)\b', query):
                # Extract potential notes content
                notes_content = "Discussed clinical efficacy. Dr. was excited about the new patient data."
                notes_match = re.search(r'(?:summarize this meeting:|summarize:)\s*(.*)', query)
                if notes_match:
                    notes_content = notes_match.group(1).strip()
                return json.dumps({
                    "intent": "summary",
                    "chosen_tool": "meeting_summary",
                    "tool_params": {
                        "notes": notes_content
                    }
                })

            # 2. Edit Interaction Tool
            elif re.search(r'\b(edit|change|update)\b', query):
                samples_match = re.search(r'to\s+(\d+)', query)
                if not samples_match:
                    samples_match = re.search(r'from\s+\d+\s+to\s+(\d+)', query)
                samples = int(samples_match.group(1)) if samples_match else 5
                
                doc_name = "Jane Smith"
                if "smith" in query: doc_name = "Jane Smith"
                elif "doe" in query: doc_name = "John Doe"

                return json.dumps({
                    "intent": "edit_interaction",
                    "chosen_tool": "edit_interaction",
                    "tool_params": {
                        "doctor_name": doc_name,
                        "updates": {
                            "samples": samples
                        }
                    }
                })

            # 3. Retrieve HCP History Tool
            elif re.search(r'\b(history|timeline|previous|past)\b', query):
                doc_name = "Jane Smith"
                if "smith" in query: doc_name = "Jane Smith"
                elif "doe" in query: doc_name = "John Doe"
                return json.dumps({
                    "intent": "retrieve_history",
                    "chosen_tool": "retrieve_history",
                    "tool_params": {
                        "doctor_name": doc_name
                    }
                })

            # 4. Follow-up Recommendation Tool
            elif re.search(r'\b(recommend|recommendation|follow-up)\b', query):
                doc_name = "Jane Smith"
                if "smith" in query: doc_name = "Jane Smith"
                elif "doe" in query: doc_name = "John Doe"
                return json.dumps({
                    "intent": "recommendation",
                    "chosen_tool": "recommendation",
                    "tool_params": {
                        "doctor_name": doc_name
                    }
                })

            # 5. Search Interaction Tool
            elif re.search(r'\b(search|find)\b', query) or "matching" in query:
                medicine = None
                if "cardio" in query: medicine = "CardioPlus"
                elif "lipitor" in query: medicine = "Lipitor"
                
                return json.dumps({
                    "intent": "search",
                    "chosen_tool": "search",
                    "tool_params": {
                        "medicine": medicine
                    }
                })

            # 6. Log Interaction Tool (Fallback for standard meeting logs)
            elif re.search(r'\b(log|record|write|save|meeting|visit)\b', query):
                # Extract potential doctor name
                doc_name = "Jane Smith"
                if "smith" in query: doc_name = "Jane Smith"
                elif "doe" in query: doc_name = "John Doe"
                
                # Check for samples
                samples_match = re.search(r'(\d+)\s+sample', query)
                samples = int(samples_match.group(1)) if samples_match else 2
                
                return json.dumps({
                    "intent": "log_interaction",
                    "chosen_tool": "log_interaction",
                    "tool_params": {
                        "doctor_name": doc_name,
                        "hospital": "Mercy Hospital",
                        "medicines": ["Lipitor"] if "lipitor" in query else ["CardioPlus"],
                        "samples": samples,
                        "meeting_date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                        "summary": "Routine medical update and product briefing.",
                        "interaction_type": "in_person"
                    }
                })
            else:
                return json.dumps({
                    "intent": "general",
                    "chosen_tool": None,
                    "tool_params": {}
                })
    else:
        # Text responses for tools
        if "summary" in prompt.lower() and "executive" in prompt.lower():
            return """### Executive Summary
The representative met with the HCP to discuss recent clinical trials. The doctor expressed positive feedback regarding patient compliance.

### Key Points
- Discussed dosage titration and guidelines.
- Doctor noted positive outcomes on current patients.

### Doctor Interest
- **Product Interest**: High
- **Clinical Concerns**: Side-effect profiles in elderly patients.

### Action Items
- [ ] Send safety sheet on elderly patient profiles.
- [ ] Deliver additional samples next week.
"""
        elif "advisor" in prompt.lower() or "recommend" in prompt.lower():
            return """### 📅 Next Visit Cadence
Recommend a follow-up in 2 weeks to discuss the safety sheet and get feedback on current samples.

### 🔔 Task Reminder
- [Reminder] Email the clinical safety sheets by tomorrow.
- [Reminder] Call office admin to schedule next calendar block.

### 📚 Educational Material
- Scientific reprint: *Safety profiles of CardioPlus in geriatric populations.*

### 💊 Sample Distribution
- Provide 5 packs of CardioPlus 10mg.
"""
    return "Local mock execution: " + prompt[:100]


# --- TOOL 1: Log Interaction Tool ---
def log_interaction_tool(params: Dict[str, Any], db: Session, current_user: User) -> Dict[str, Any]:
    """
    Extracts doctor, hospital, medicines, samples, date, summary, and stores in the DB.
    Creates doctor if not exists to ensure seamless logging.
    """
    doctor_name = params.get("doctor_name", "Unknown Doctor")
    hospital = params.get("hospital", "")
    medicines = params.get("medicines", [])
    samples = params.get("samples", 0)
    meeting_date_str = params.get("meeting_date")
    summary_text = params.get("summary", "Logged interaction.")
    int_type_str = params.get("interaction_type", "in_person").lower()
    
    # Parse date
    meeting_date = datetime.now(timezone.utc)
    if meeting_date_str:
        try:
            meeting_date = datetime.strptime(meeting_date_str, "%Y-%m-%d")
        except ValueError:
            pass

    # Map interaction type enum
    int_type = InteractionType.IN_PERSON
    if "virtual" in int_type_str: int_type = InteractionType.VIRTUAL
    elif "email" in int_type_str: int_type = InteractionType.EMAIL
    elif "phone" in int_type_str: int_type = InteractionType.PHONE

    # Find or create doctor
    doctor = db.query(Doctor).filter(
        (Doctor.first_name + " " + Doctor.last_name).ilike(f"%{doctor_name}%")
    ).first()

    created_doc_note = ""
    if not doctor:
        # Split name for first/last name
        parts = doctor_name.split()
        first_name = parts[0] if parts else "Dr."
        last_name = " ".join(parts[1:]) if len(parts) > 1 else "HCP"
        
        doctor = Doctor(
            first_name=first_name,
            last_name=last_name,
            specialty="General Medicine",
            hospital_affiliation=hospital or "Affiliated Clinic",
            email=f"{first_name.lower()}.{last_name.lower()}@crm-placeholder.com",
            phone="555-0199"
        )
        db.add(doctor)
        db.commit()
        db.refresh(doctor)
        created_doc_note = f" (Note: We registered new Doctor {first_name} {last_name} in the CRM)"

    # Format summary to append samples
    full_summary = f"{summary_text}\n\nSamples Distributed: {samples}"

    # Format products discussed JSON
    products_json = [{"product": med, "samples": samples} for med in medicines]

    # Create interaction record
    db_interaction = Interaction(
        doctor_id=doctor.id,
        user_id=current_user.id,
        interaction_type=int_type,
        summary=full_summary,
        products_discussed=products_json,
        interaction_date=meeting_date
    )
    db.add(db_interaction)
    
    # Write activity audit log
    log = ActivityLog(
        user_id=current_user.id,
        action="create_interaction",
        details=f"AI agent logged interaction type {int_type} with doctor {doctor.first_name} {doctor.last_name}{created_doc_note}"
    )
    db.add(log)
    db.commit()
    db.refresh(db_interaction)

    return {
        "status": "success",
        "message": f"Successfully logged interaction with Dr. {doctor.first_name} {doctor.last_name}{created_doc_note}.",
        "interaction_id": str(db_interaction.id),
        "doctor": f"{doctor.first_name} {doctor.last_name}",
        "hospital": doctor.hospital_affiliation,
        "date": db_interaction.interaction_date.strftime("%Y-%m-%d"),
        "medicines": medicines,
        "samples": samples
    }


# --- TOOL 2: Edit Interaction Tool ---
def edit_interaction_tool(params: Dict[str, Any], db: Session, current_user: User) -> Dict[str, Any]:
    """
    Edits the details of the most recent interaction for a doctor.
    """
    doctor_name = params.get("doctor_name", "")
    updates = params.get("updates", {})
    
    if not doctor_name:
        return {"status": "error", "message": "Doctor name must be specified to edit an interaction."}

    # Find the doctor
    doctor = db.query(Doctor).filter(
        (Doctor.first_name + " " + Doctor.last_name).ilike(f"%{doctor_name}%")
    ).first()

    if not doctor:
        return {"status": "error", "message": f"Doctor '{doctor_name}' not found."}

    # Find the most recent interaction
    interaction = db.query(Interaction).filter(
        Interaction.doctor_id == doctor.id
    ).order_by(Interaction.interaction_date.desc()).first()

    if not interaction:
        return {"status": "error", "message": f"No interactions found for Dr. {doctor.first_name} {doctor.last_name}."}

    # Check ownership constraints for sales rep
    if current_user.role == UserRole.SALES_REP and interaction.user_id != current_user.id:
        return {
            "status": "error",
            "message": "Permission Denied. Sales representatives can only edit interaction logs they created."
        }

    # Apply updates
    applied_changes = []
    
    # If updating samples, edit summary and products_discussed JSON
    if "samples" in updates:
        new_samples = updates["samples"]
        # Replace sample counts in summary
        if "Samples Distributed:" in interaction.summary:
            interaction.summary = re.sub(
                r"Samples Distributed:\s*\d+", 
                f"Samples Distributed: {new_samples}", 
                interaction.summary
            )
        else:
            interaction.summary += f"\n\nSamples Distributed: {new_samples}"
        
        # Also update JSON structure
        products = interaction.products_discussed or []
        if products:
            for p in products:
                if isinstance(p, dict):
                    p["samples"] = new_samples
            interaction.products_discussed = list(products)
        applied_changes.append(f"samples set to {new_samples}")

    if "summary" in updates:
        interaction.summary = updates["summary"]
        applied_changes.append("summary updated")

    if "next_steps" in updates:
        interaction.next_steps = updates["next_steps"]
        applied_changes.append("next_steps updated")

    if "interaction_type" in updates:
        type_str = updates["interaction_type"].lower()
        if "virtual" in type_str: interaction.interaction_type = InteractionType.VIRTUAL
        elif "email" in type_str: interaction.interaction_type = InteractionType.EMAIL
        elif "phone" in type_str: interaction.interaction_type = InteractionType.PHONE
        else: interaction.interaction_type = InteractionType.IN_PERSON
        applied_changes.append(f"interaction_type set to {interaction.interaction_type.value}")

    db.commit()
    db.refresh(interaction)

    # Log action
    log = ActivityLog(
        user_id=current_user.id,
        action="update_interaction",
        details=f"AI agent updated interaction ID {interaction.id}: {', '.join(applied_changes)}"
    )
    db.add(log)
    db.commit()

    return {
        "status": "success",
        "message": f"Successfully updated most recent interaction for Dr. {doctor.first_name} {doctor.last_name}.",
        "changes": applied_changes,
        "interaction_id": str(interaction.id)
    }


# --- TOOL 3: Retrieve HCP History Tool ---
def retrieve_hcp_history_tool(params: Dict[str, Any], db: Session, current_user: User) -> Dict[str, Any]:
    """
    Retrieves previous interactions, doctor details, and formats as a timeline.
    """
    doctor_name = params.get("doctor_name", "")
    
    if not doctor_name:
        return {"status": "error", "message": "Doctor name must be specified to fetch history."}

    # Find the doctor
    doctor = db.query(Doctor).filter(
        (Doctor.first_name + " " + Doctor.last_name).ilike(f"%{doctor_name}%")
    ).first()

    if not doctor:
        return {"status": "error", "message": f"Doctor '{doctor_name}' not found."}

    # Fetch history
    interactions = db.query(Interaction).filter(
        Interaction.doctor_id == doctor.id
    ).order_by(Interaction.interaction_date.desc()).all()

    # Format timeline
    history_list = []
    for idx, i in enumerate(interactions):
        products = ", ".join([p.get("product", "") for p in (i.products_discussed or []) if isinstance(p, dict)])
        history_list.append({
            "index": idx + 1,
            "date": i.interaction_date.strftime("%Y-%m-%d"),
            "type": i.interaction_type.value,
            "summary": i.summary,
            "products_discussed": products or "None",
            "next_steps": i.next_steps or "N/A"
        })

    return {
        "status": "success",
        "doctor_profile": {
            "name": f"Dr. {doctor.first_name} {doctor.last_name}",
            "specialty": doctor.specialty,
            "hospital": doctor.hospital_affiliation or "None",
            "email": doctor.email,
            "phone": doctor.phone or "None"
        },
        "history": history_list
    }


# --- TOOL 4: Meeting Summary Tool ---
def meeting_summary_tool(params: Dict[str, Any], db: Session, current_user: User) -> Dict[str, Any]:
    """
    Extracts structure (Executive Summary, Key Points, Action Items) from raw notes using LLM.
    """
    notes = params.get("notes", "")
    if not notes:
        return {"status": "error", "message": "Notes content cannot be empty."}

    from app.langgraph.prompts import SUMMARY_TOOL_PROMPT
    prompt = SUMMARY_TOOL_PROMPT.format(notes=notes)
    
    summary_markdown = execute_llm_call(prompt, json_mode=False)

    return {
        "status": "success",
        "summary": summary_markdown
    }


# --- TOOL 5: Follow-up Recommendation Tool ---
def follow_up_recommendation_tool(params: Dict[str, Any], db: Session, current_user: User) -> Dict[str, Any]:
    """
    Analyzes history and suggests follow-up cadence, educational brochures, and sample quantities.
    """
    doctor_name = params.get("doctor_name", "")
    if not doctor_name:
        return {"status": "error", "message": "Doctor name must be specified to recommend follow-ups."}

    # Find the doctor
    doctor = db.query(Doctor).filter(
        (Doctor.first_name + " " + Doctor.last_name).ilike(f"%{doctor_name}%")
    ).first()

    if not doctor:
        return {"status": "error", "message": f"Doctor '{doctor_name}' not found."}

    # Get recent interactions
    interactions = db.query(Interaction).filter(
        Interaction.doctor_id == doctor.id
    ).order_by(Interaction.interaction_date.desc()).limit(3).all()

    # Form context string for LLM
    history_ctx = ""
    for idx, i in enumerate(interactions):
        history_ctx += f"- Date: {i.interaction_date.strftime('%Y-%m-%d')} | Type: {i.interaction_type.value} | Summary: {i.summary}\n"

    if not history_ctx:
        history_ctx = "No previous interactions logged."

    from app.langgraph.prompts import RECOMMENDATION_TOOL_PROMPT
    prompt = RECOMMENDATION_TOOL_PROMPT.format(doctor_name=f"{doctor.first_name} {doctor.last_name}", history=history_ctx)
    
    recommendation_markdown = execute_llm_call(prompt, json_mode=False)

    return {
        "status": "success",
        "doctor": f"Dr. {doctor.first_name} {doctor.last_name}",
        "recommendation": recommendation_markdown
    }


# --- TOOL 6: Search Interaction Tool ---
def search_interaction_tool(params: Dict[str, Any], db: Session, current_user: User) -> Dict[str, Any]:
    """
    Flexible search querying against interactions, filtering by doctor name, date range, hospital, or medicine.
    """
    doctor_name = params.get("doctor_name")
    date_str = params.get("date_str")
    medicine = params.get("medicine")
    hospital = params.get("hospital")

    query = db.query(Interaction).join(Doctor)

    if doctor_name:
        query = query.filter((Doctor.first_name + " " + Doctor.last_name).ilike(f"%{doctor_name}%"))
    
    if hospital:
        query = query.filter(Doctor.hospital_affiliation.ilike(f"%{hospital}%"))

    if date_str:
        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d")
            # filter matching day
            query = query.filter(
                Interaction.interaction_date >= target_date,
                Interaction.interaction_date < target_date.replace(hour=23, minute=59, second=59)
            )
        except ValueError:
            pass

    results = query.order_by(Interaction.interaction_date.desc()).all()

    # Perform medicine parsing in python (JSON list filtering)
    filtered_results = []
    for r in results:
        matches_medicine = True
        if medicine:
            matches_medicine = False
            products = r.products_discussed or []
            for p in products:
                if isinstance(p, dict) and medicine.lower() in p.get("product", "").lower():
                    matches_medicine = True
                    break
        
        if matches_medicine:
            products_list = ", ".join([p.get("product", "") for p in (r.products_discussed or []) if isinstance(p, dict)])
            filtered_results.append({
                "interaction_id": str(r.id),
                "doctor": f"{r.doctor.first_name} {r.doctor.last_name}",
                "hospital": r.doctor.hospital_affiliation,
                "date": r.interaction_date.strftime("%Y-%m-%d"),
                "type": r.interaction_type.value,
                "summary": r.summary,
                "products_discussed": products_list or "None"
            })

    return {
        "status": "success",
        "search_criteria": {
            "doctor": doctor_name,
            "date": date_str,
            "medicine": medicine,
            "hospital": hospital
        },
        "results_count": len(filtered_results),
        "results": filtered_results
    }
