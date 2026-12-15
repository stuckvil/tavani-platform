import subprocess
import sys
import urllib.request
import urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API_URL = "http://localhost:8001"
FRONTEND_URL = "http://localhost:5173"

results = []


def report(name, status, details=""):
    results.append((name, status, details))
    symbol = {
        "PASS": "[PASS]",
        "FAIL": "[FAIL]",
        "WARN": "[WARN]",
    }.get(status, "[INFO]")

    print(f"{symbol} {name}")
    if details:
        print(f"       {details}")


def check_url(name, url):
    try:
        with urllib.request.urlopen(url, timeout=8) as response:
            if response.status == 200:
                report(name, "PASS", f"HTTP {response.status}")
            else:
                report(name, "FAIL", f"HTTP {response.status}")
    except Exception as error:
        report(name, "FAIL", str(error))


def run_command(name, command, cwd):
    print(f"\n========== {name} ==========")

    try:
        result = subprocess.run(
            command,
            cwd=cwd,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            timeout=300,
        )

        print(result.stdout)

        if result.returncode == 0:
            report(name, "PASS")
        else:
            report(name, "FAIL", f"Exit code: {result.returncode}")

    except subprocess.TimeoutExpired:
        report(name, "FAIL", "Command timed out.")
    except Exception as error:
        report(name, "FAIL", str(error))


def main():
    print("\n========================================")
    print("       TAVANI FULL-STACK TEST RUNNER")
    print("========================================\n")

    # 1. Backend availability
    print("========== BACKEND CONNECTIVITY ==========")
    check_url("Backend health", f"{API_URL}/health")
    check_url("Backend root", f"{API_URL}/")
    check_url("Backend OpenAPI schema", f"{API_URL}/openapi.json")

    # 2. Frontend availability
    print("\n========== FRONTEND CONNECTIVITY ==========")
    try:
        with urllib.request.urlopen(FRONTEND_URL, timeout=5) as response:
            report("Frontend development server", "PASS",
                   f"HTTP {response.status}")
    except Exception:
        report(
            "Frontend development server",
            "WARN",
            "Not running. Start it with: cd frontend && npm run dev"
        )

    # 3. Existing backend tests
    backend_test = ROOT / "scripts" / "test_backend.py"

    if backend_test.exists():
        run_command(
            "Existing backend integration tests",
            [sys.executable, str(backend_test)],
            ROOT,
        )
    else:
        report("Existing backend tests", "FAIL", "Test file not found.")

    # 4. Frontend TypeScript and production build
    run_command(
        "Frontend TypeScript and production build",
        ["npm", "run", "build"],
        ROOT / "frontend",
    )

    # 5. Frontend lint
    run_command(
        "Frontend lint",
        ["npm", "run", "lint"],
        ROOT / "frontend",
    )

    # 6. Final report
    print("\n========================================")
    print("       TAVANI TEST SUMMARY")
    print("========================================")

    for name, status, details in results:
        print(f"{status:4} | {name}")
        if details:
            print(f"       {details}")

    passed = sum(status == "PASS" for _, status, _ in results)
    failed = sum(status == "FAIL" for _, status, _ in results)
    warnings = sum(status == "WARN" for _, status, _ in results)

    print("----------------------------------------")
    print(f"PASSED:   {passed}")
    print(f"FAILED:   {failed}")
    print(f"WARNINGS: {warnings}")
    print("----------------------------------------")

    if failed:
        print("RESULT: CHECK FAILED ITEMS")
        return 1

    print("RESULT: CHECKS COMPLETED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
