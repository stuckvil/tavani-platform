import requests
import uuid

BASE_URL = "http://localhost:8001"

passed = 0
failed = 0


def test(name, condition):
    global passed, failed

    if condition:
        print(f"PASSED: {name}")
        passed += 1
    else:
        print(f"FAILED: {name}")
        failed += 1


def create_user():
    unique_id = uuid.uuid4().hex[:8]

    data = {
        "full_name": f"TAVANI Social {unique_id}",
        "username": f"social_{unique_id}",
        "email": f"social_{unique_id}@example.com",
        "password": "TavaniTest#2026"
    }

    response = requests.post(
        f"{BASE_URL}/users/register",
        json=data
    )

    if response.status_code not in (200, 201):
        print("Registration failed:", response.text)
        raise SystemExit(1)

    login = requests.post(
        f"{BASE_URL}/users/login",
        json={
            "email": data["email"],
            "password": data["password"]
        }
    )

    if login.status_code != 200:
        print("Login failed:", login.text)
        raise SystemExit(1)

    token = login.json()["access_token"]

    profile = requests.get(
        f"{BASE_URL}/users/me",
        headers={"Authorization": f"Bearer {token}"}
    )

    return profile.json()["id"], {
        "Authorization": f"Bearer {token}"
    }


# Create three independent test accounts
user_a, headers_a = create_user()
user_b, headers_b = create_user()
user_c, headers_c = create_user()

print("\nTAVANI SOCIAL TESTS")
print("===================")

# 1. User A sends a request to User B
response = requests.post(
    f"{BASE_URL}/social/users/{user_b}/friend-request",
    headers=headers_a
)

test("Send friend request", response.status_code == 201)

request_id = response.json().get("request_id")

# 2. User A sees outgoing request
response = requests.get(
    f"{BASE_URL}/social/friend-requests/outgoing",
    headers=headers_a
)

test(
    "View outgoing requests",
    response.status_code == 200
    and any(r["request_id"] == request_id
            for r in response.json()["requests"])
)

# 3. User B sees incoming request
response = requests.get(
    f"{BASE_URL}/social/friend-requests/incoming",
    headers=headers_b
)

test(
    "View incoming requests",
    response.status_code == 200
    and any(r["request_id"] == request_id
            for r in response.json()["requests"])
)

# 4. User C cannot accept User B's request
response = requests.patch(
    f"{BASE_URL}/social/friend-requests/{request_id}/accept",
    headers=headers_c
)

test("Prevent unauthorized acceptance", response.status_code == 403)

# 5. User B accepts the request
response = requests.patch(
    f"{BASE_URL}/social/friend-requests/{request_id}/accept",
    headers=headers_b
)

test("Accept friend request", response.status_code == 200)

# 6. Verify mutual following
followers_a = requests.get(
    f"{BASE_URL}/social/users/{user_a}/followers",
    headers=headers_a
)

followers_b = requests.get(
    f"{BASE_URL}/social/users/{user_b}/followers",
    headers=headers_b
)

test(
    "Accepted friendship creates mutual following",
    followers_a.status_code == 200
    and followers_b.status_code == 200
    and any(u["id"] == user_b
            for u in followers_a.json()["followers"])
    and any(u["id"] == user_a
            for u in followers_b.json()["followers"])
)

# 7. Prevent duplicate accepted friendship
response = requests.post(
    f"{BASE_URL}/social/users/{user_b}/friend-request",
    headers=headers_a
)

test("Prevent duplicate accepted request", response.status_code == 409)

# 8. User A sends a request to User C
response = requests.post(
    f"{BASE_URL}/social/users/{user_c}/friend-request",
    headers=headers_a
)

test("Send second friend request", response.status_code == 201)

request_id_c = response.json().get("request_id")

# 9. User C rejects the request
response = requests.patch(
    f"{BASE_URL}/social/friend-requests/{request_id_c}/reject",
    headers=headers_c
)

test("Reject friend request", response.status_code == 200)

# 10. User A sends another request to User C
response = requests.post(
    f"{BASE_URL}/social/users/{user_c}/friend-request",
    headers=headers_a
)

test(
    "Resend previously rejected request",
    response.status_code == 201
    and response.json().get("request_id") == request_id_c
)

# 11. User A cancels the request
response = requests.patch(
    f"{BASE_URL}/social/friend-requests/{request_id_c}/cancel",
    headers=headers_a
)

test("Cancel outgoing request", response.status_code == 200)

# 12. Verify the accepted friend appears in the Friends List
response = requests.get(
    f"{BASE_URL}/social/friends",
    headers=headers_a
)

test(
    "Retrieve accepted friends list",
    response.status_code == 200
    and response.json()["total_friends"] >= 1
    and any(friend["id"] == user_b
            for friend in response.json()["friends"])
)

print("\n===================")
# 13. User A follows User C
response = requests.post(
    f"{BASE_URL}/social/users/{user_c}/follow",
    headers=headers_a
)

test("Follow a member", response.status_code == 201)

# 14. Prevent duplicate following
response = requests.post(
    f"{BASE_URL}/social/users/{user_c}/follow",
    headers=headers_a
)

test("Prevent duplicate follow", response.status_code == 409)

# 15. Verify User C appears in User A's following list
response = requests.get(
    f"{BASE_URL}/social/users/{user_a}/following",
    headers=headers_a
)

test(
    "Verify following list",
    response.status_code == 200
    and any(u["id"] == user_c
            for u in response.json()["following"])
)

# 16. Verify User A appears in User C's followers list
response = requests.get(
    f"{BASE_URL}/social/users/{user_c}/followers",
    headers=headers_c
)

test(
    "Verify followers list",
    response.status_code == 200
    and any(u["id"] == user_a
            for u in response.json()["followers"])
)

# 17. User A unfollows User C
response = requests.delete(
    f"{BASE_URL}/social/users/{user_c}/follow",
    headers=headers_a
)

test("Unfollow a member", response.status_code == 200)

# 18. Verify the follow relationship was removed
response = requests.get(
    f"{BASE_URL}/social/users/{user_a}/following",
    headers=headers_a
)

test(
    "Verify unfollow removal",
    response.status_code == 200
    and not any(u["id"] == user_c
                for u in response.json()["following"])
)
print(f"PASSED: {passed}")
print(f"FAILED: {failed}")
print("===================")
