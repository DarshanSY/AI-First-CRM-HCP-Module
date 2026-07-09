import pytest

def test_register_user(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "testrep@crm.com",
            "password": "testpassword123",
            "full_name": "Test Representative",
            "role": "sales_rep"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "testrep@crm.com"
    assert data["full_name"] == "Test Representative"
    assert data["role"] == "sales_rep"
    assert "id" in data

def test_register_duplicate_email(client):
    # Register first user
    client.post(
        "/api/v1/auth/register",
        json={
            "email": "dup@crm.com",
            "password": "password123",
            "full_name": "Dup One",
            "role": "sales_rep"
        }
    )
    # Register duplicate user
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "dup@crm.com",
            "password": "password123",
            "full_name": "Dup Two",
            "role": "sales_rep"
        }
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "The email is already registered."

def test_login_and_me(client):
    # Register user
    client.post(
        "/api/v1/auth/register",
        json={
            "email": "loginrep@crm.com",
            "password": "securepassword",
            "full_name": "Login Representative",
            "role": "sales_rep"
        }
    )
    # Login
    login_response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "loginrep@crm.com",
            "password": "securepassword"
        }
    )
    assert login_response.status_code == 200
    token_data = login_response.json()
    assert "access_token" in token_data
    assert token_data["token_type"] == "bearer"
    
    # Get current user profile
    headers = {"Authorization": f"Bearer {token_data['access_token']}"}
    me_response = client.get("/api/v1/auth/me", headers=headers)
    assert me_response.status_code == 200
    me_data = me_response.json()
    assert me_data["email"] == "loginrep@crm.com"
    assert me_data["full_name"] == "Login Representative"
