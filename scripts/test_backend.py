
import requests
import uuid
import base64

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


# Generate unique test account details
unique_id = uuid.uuid4().hex[:8]

email = f"tavani.test.{unique_id}@example.com"
username = f"tavani_test_{unique_id}"
password = "TavaniTest#2026"

# 1. API health
try:
    response = requests.get(f"{BASE_URL}/health", timeout=10)
    test("API health", response.status_code == 200)
except requests.RequestException:
    print("API is not reachable. Start Docker Compose first.")
    raise SystemExit(1)

# 2. Root endpoint
response = requests.get(f"{BASE_URL}/")
test("Root endpoint", response.status_code == 200)

# 3. User registration
registration_data = {
    "full_name": "TAVANI Test User",
    "username": username,
    "email": email,
    "password": password
}

response = requests.post(
    f"{BASE_URL}/users/register",
    json=registration_data
)
test("User registration", response.status_code in (200, 201))

# 4. User login
login_data = {
    "email": email,
    "password": password
}

response = requests.post(
    f"{BASE_URL}/users/login",
    json=login_data
)

test("User login", response.status_code == 200)

if response.status_code != 200:
    print("Login failed. Stopping tests that require authentication.")
    raise SystemExit(1)

token = response.json().get("access_token")

headers = {
    "Authorization": f"Bearer {token}"
}

# 5. Protected user profile
response = requests.get(
    f"{BASE_URL}/users/me",
    headers=headers
)
test("Protected user profile", response.status_code == 200)

# 6. Update user profile
updated_username = f"tavani_dev_{unique_id}"

update_data = {
    "full_name": "TAVANI Developer",
    "username": updated_username
}

response = requests.patch(
    f"{BASE_URL}/users/me",
    json=update_data,
    headers=headers
)
test("Profile update", response.status_code == 200)

# 7. Verify profile update
response = requests.get(
    f"{BASE_URL}/users/me",
    headers=headers
)

profile = response.json() if response.status_code == 200 else {}

test(
    "Updated profile verification",
    response.status_code == 200
    and profile.get("username") == updated_username
    and profile.get("full_name") == "TAVANI Developer"
)

# 8. Member directory
response = requests.get(
    f"{BASE_URL}/users/directory",
    headers=headers
)
test("Member directory", response.status_code == 200)

# 9. Public user profile
response = requests.get(
    f"{BASE_URL}/users/{updated_username}"
)
test("Public user profile", response.status_code == 200)

# 10. Reject incorrect password
bad_login = {
    "email": email,
    "password": "WrongPassword#2026"
}

response = requests.post(
    f"{BASE_URL}/users/login",
    json=bad_login
)
test("Reject incorrect password", response.status_code == 401)

# Prepare a tiny valid PNG image using Python's standard library
png_data = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/"
    "l9sAAAAASUVORK5CYII="
)

# 11. Upload valid profile picture
files = {
    "image": ("tavani-test.png", png_data, "image/png")
}

response = requests.post(
    f"{BASE_URL}/users/me/profile-picture",
    headers=headers,
    files=files
)

test("Valid profile picture upload", response.status_code == 200)

# 12. Verify profile picture URL is saved
response = requests.get(
    f"{BASE_URL}/users/me",
    headers=headers
)

profile = response.json() if response.status_code == 200 else {}
picture_url = profile.get("profile_picture")

test(
    "Profile picture URL saved",
    response.status_code == 200
    and bool(picture_url)
)

# 13. Retrieve uploaded image and check PNG signature
image_valid = False

if picture_url:
    image_url = (
        picture_url if picture_url.startswith("http")
        else f"{BASE_URL}{picture_url}"
    )

    image_response = requests.get(image_url)

    image_valid = (
        image_response.status_code == 200
        and image_response.content.startswith(b"\x89PNG\r\n\x1a\n")
    )

test("Retrieve uploaded profile picture", image_valid)

# 14. Reject unsupported file type
invalid_file = {
    "image": ("test.txt", b"This is not an image", "text/plain")
}

response = requests.post(
    f"{BASE_URL}/users/me/profile-picture",
    headers=headers,
    files=invalid_file
)

test("Reject unsupported image type", response.status_code == 400)

# 15. Reject image larger than 5 MB
large_image = b"x" * (5 * 1024 * 1024 + 1)

large_file = {
    "image": ("large.png", large_image, "image/png")
}

response = requests.post(
    f"{BASE_URL}/users/me/profile-picture",
    headers=headers,
    files=large_file
)

test("Reject image larger than 5 MB", response.status_code == 400)

# Final results
print("\n========== TAVANI BACKEND TEST RESULTS ==========")
print(f"PASSED: {passed}")
print(f"FAILED: {failed}")

if failed == 0:
    print("STATUS: ALL TESTS PASSED")
else:
    print("STATUS: SOME TESTS FAILED")
