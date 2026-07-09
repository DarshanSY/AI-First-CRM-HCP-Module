import pytest
from datetime import datetime, timezone

def test_interactions_workflow(client):
    # Register rep & admin
    client.post(
        "/api/v1/auth/register",
        json={"email": "rep1@crm.com", "password": "password123", "full_name": "Rep One", "role": "sales_rep"}
    )
    client.post(
        "/api/v1/auth/register",
        json={"email": "rep2@crm.com", "password": "password123", "full_name": "Rep Two", "role": "sales_rep"}
    )
    client.post(
        "/api/v1/auth/register",
        json={"email": "admin1@crm.com", "password": "password123", "full_name": "Admin One", "role": "admin"}
    )
    
    # Login users
    rep1_login = client.post("/api/v1/auth/login", json={"email": "rep1@crm.com", "password": "password123"})
    rep1_token = rep1_login.json()["access_token"]
    rep1_headers = {"Authorization": f"Bearer {rep1_token}"}
    
    rep2_login = client.post("/api/v1/auth/login", json={"email": "rep2@crm.com", "password": "password123"})
    rep2_token = rep2_login.json()["access_token"]
    rep2_headers = {"Authorization": f"Bearer {rep2_token}"}
    
    admin_login = client.post("/api/v1/auth/login", json={"email": "admin1@crm.com", "password": "password123"})
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    
    # Register a Doctor
    doc_payload = {
        "first_name": "Gregory",
        "last_name": "House",
        "specialty": "Nephrology",
        "email": "house@princeton.com",
        "hospital_affiliation": "Princeton Hospital"
    }
    doc_response = client.post("/api/v1/doctors/", json=doc_payload, headers=admin_headers)
    assert doc_response.status_code == 201
    doctor = doc_response.json()
    
    # 1. Rep 1 logs a detailing call
    interaction_payload = {
        "doctor_id": doctor["id"],
        "interaction_type": "in_person",
        "summary": "Met Dr. House. Detailed Vaxshield Pro.",
        "next_steps": "Send stability sheets.",
        "products_discussed": ["Vaxshield Pro"],
        "interaction_date": datetime.now(timezone.utc).isoformat()
    }
    log_response = client.post("/api/v1/interactions/", json=interaction_payload, headers=rep1_headers)
    assert log_response.status_code == 201
    interaction = log_response.json()
    assert interaction["summary"] == "Met Dr. House. Detailed Vaxshield Pro."
    
    # 2. Rep 2 tries to EDIT Rep 1's logged interaction -> should return 403 Forbidden
    edit_payload = {
        "summary": "Attempted edit by another rep."
    }
    edit_response_rep2 = client.put(
        f"/api/v1/interactions/{interaction['id']}",
        json=edit_payload,
        headers=rep2_headers
    )
    assert edit_response_rep2.status_code == 403
    
    # 3. Rep 1 EDITS their own logged interaction -> should succeed
    edit_response_rep1 = client.put(
        f"/api/v1/interactions/{interaction['id']}",
        json={"summary": "Met Dr. House. Discussed Cardioguard Forte and Vaxshield."},
        headers=rep1_headers
    )
    assert edit_response_rep1.status_code == 200
    assert edit_response_rep1.json()["summary"] == "Met Dr. House. Discussed Cardioguard Forte and Vaxshield."
    
    # 4. Admin can DELETE any interaction log
    delete_response_admin = client.delete(
        f"/api/v1/interactions/{interaction['id']}",
        headers=admin_headers
    )
    assert delete_response_admin.status_code == 204
