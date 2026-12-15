
#!/usr/bin/env bash

# TAVANI AUTO-FIX AND TEST SYSTEM
# Safely fixes supported formatting/lint issues,
# then tests and builds the project.

set +e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT" || exit 1

mkdir -p logs
LOG_FILE="$PROJECT_ROOT/logs/tavani_fix_latest.log"

exec > >(tee "$LOG_FILE") 2>&1

declare -a RESULTS=()
FAILURES=0

run_step() {
    local description="$1"
    shift

    echo
    echo "================================================"
    echo "STEP: $description"
    echo "================================================"

    "$@"
    local result=$?

    if [ "$result" -eq 0 ]; then
        echo "RESULT: PASS"
        RESULTS+=("PASS - $description")
    else
        echo "RESULT: NEEDS ATTENTION"
        RESULTS+=("CHECK - $description")
        FAILURES=$((FAILURES + 1))
    fi
}

echo "=============================================="
echo "       TAVANI AUTO-FIX SYSTEM"
echo "=============================================="
echo "Project: $PROJECT_ROOT"
echo "Started: $(date)"
echo

# 1. Check Git working tree
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    run_step "Check Git changes" git status --short
else
    echo "Git repository not detected. Skipping Git status."
fi

# 2. Check whitespace and patch errors
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    run_step "Check Git whitespace" git diff --check
fi

# 3. Safely fix Python lint issues, if Ruff is installed
if [ -x "$PROJECT_ROOT/backend/.venv/bin/ruff" ]; then
    run_step "Fix Python lint issues" \
        "$PROJECT_ROOT/backend/.venv/bin/ruff" check --fix backend
elif command -v ruff >/dev/null 2>&1; then
    run_step "Fix Python lint issues" ruff check --fix backend
else
    echo "Ruff not installed. Skipping Python auto-fix."
fi

# 4. Format Python, if Ruff is installed
if [ -x "$PROJECT_ROOT/backend/.venv/bin/ruff" ]; then
    run_step "Format Python files" \
        "$PROJECT_ROOT/backend/.venv/bin/ruff" format backend
elif command -v ruff >/dev/null 2>&1; then
    run_step "Format Python files" ruff format backend
fi

# 5. Safely fix frontend ESLint issues, if installed
if [ -x "$PROJECT_ROOT/frontend/node_modules/.bin/eslint" ]; then
    run_step "Fix frontend lint issues" \
        "$PROJECT_ROOT/frontend/node_modules/.bin/eslint" \
        "$PROJECT_ROOT/frontend/src" --fix
else
    echo "ESLint not installed locally. Skipping frontend auto-fix."
fi

# 6. Format frontend files, if Prettier is installed
if [ -x "$PROJECT_ROOT/frontend/node_modules/.bin/prettier" ]; then
    run_step "Format frontend files" \
        "$PROJECT_ROOT/frontend/node_modules/.bin/prettier" \
        --write "frontend/src/**/*.{ts,tsx,js,jsx,css}"
else
    echo "Prettier not installed locally. Skipping frontend formatting."
fi

# 7. Check frontend TypeScript and production build
if [ -f "$PROJECT_ROOT/frontend/package.json" ]; then
    run_step "Build frontend" npm run build --prefix frontend
else
    echo "Frontend package.json not found."
    FAILURES=$((FAILURES + 1))
fi

# 8. Run existing full-stack test suite
if [ -f "$PROJECT_ROOT/scripts/test_full_stack.py" ]; then
    run_step "Run TAVANI full-stack tests" \
        python3 scripts/test_full_stack.py
else
    echo "Full-stack test script not found. Skipping."
fi

# 9. Final report
echo
echo "=============================================="
echo "          TAVANI REPAIR REPORT"
echo "=============================================="

for result in "${RESULTS[@]}"; do
    echo "$result"
done

echo
echo "Checks needing attention: $FAILURES"
echo "Log saved at: $LOG_FILE"
echo "Finished: $(date)"
echo "=============================================="

if [ "$FAILURES" -gt 0 ]; then
    echo "TAVANI needs further investigation."
    exit 1
fi

echo "TAVANI checks completed successfully."
exit 0

