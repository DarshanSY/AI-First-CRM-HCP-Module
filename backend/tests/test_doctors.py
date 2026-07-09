import pytest

def test_doctors_access_control(client):
    # Register Sales Rep
    client.post(
        "/api/v1/auth/register",
        json={
            "email": "rep@crm.com",
            "password": "password123",
            "full_name": "Sales Rep",
            "role": "sales_rep"
        }
    )
    # Register Admin
    client.post(
        "/api/v1/auth/register",
        json={
            "email": "admin@crm.com",
            "password": "password123",
            "full_name": "System Admin",
            "role": "admin"
        }
    )
    
    # Login Sales Rep
    rep_login = client.post("/api/v1/auth/login", json={"email": "rep@crm.com", "password": "password123"})
    rep_token = rep_login.json()["access_token"]
    
    # Login Admin
    admin_login = client.post("/api/v1/auth/login", json={"email": "admin@crm.com", "password": "password123"})
    admin_token = admin_login.json()["access_token"]
    
    # 1. Sales Rep trying to CREATE doctor -> should return 403 Forbidden
    rep_headers = {"Authorization": f"Bearer {rep_token}"}
    doctor_payload = {
        "first_name": "Sarah",
        "last_name": "Connor",
        "specialty": "Cardiology",
        "email": "sarah.connor@citymed.com",
        "hospital_affiliation": "City Hospital",
        "phone": "555-0102"
    }
    create_response_rep = client.post(
        "/api/v1/doctors/",
        json=doctor_payload,
        headers=rep_headers
    )
    assert create_response_rep.status_code == 403
    
    # 2. Admin CREATE doctor -> should succeed (201)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    create_response_admin = client.post(
        "/api/v1/doctors/",
        json=doctor_payload,
        headers=admin_headers
    )
    assert create_response_admin.status_code == 201
    created_doc = create_response_admin.json()
    assert created_doc["first_name"] == "Sarah"
    assert created_doc["specialty"] == "Cardiology"
    
    # 3. GET Doctors -> Sales rep can view list
    get_response = client.get("/api/v1/doctors/", headers=rep_headers)
    assert get_response.status_code == 200
    assert len(get_response.json()) >= 1
    
    # 4. Sales Rep DELETE doctor -> should return 403
    delete_response_rep = client.delete(
        f"/api/v1/doctors/{created_doc['id']}",
        headers=rep_headers
    )
    assert delete_response_rep.status_code == 403
    
    # 5. Admin DELETE doctor -> should succeed (204)
    delete_response_admin = client.delete(
        f"/api/v1/doctors/{created_doc['id']}",
        headers=admin_headers
    )
    assert delete_response_admin.status_code == 204
