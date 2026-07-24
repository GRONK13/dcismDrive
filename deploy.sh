#!/usr/bin/env bash
#
# DCISM Drive — Deployment Script
#
# Usage:
#   chmod +x deploy.sh
#   ./deploy.sh
#
# Environment Variables (optional overrides):
#   DEPLOY_BRANCH   - Git branch to deploy (default: current branch)
#   NODE_ENV        - Node environment (default: production)
#   PM2_APP_NAME    - PM2 process name (default: dcism-drive)
#

set -euo pipefail

# ─── Configuration ────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

DEPLOY_BRANCH="${DEPLOY_BRANCH:-$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo 'main')}"
NODE_ENV="${NODE_ENV:-production}"
PM2_APP_NAME="${PM2_APP_NAME:-dcism-drive}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

log()   { echo -e "${CYAN}[DEPLOY]${NC} $1"; }
success() { echo -e "${GREEN}[✓]${NC} $1"; }
warn()  { echo -e "${YELLOW}[!]${NC} $1"; }
error() { echo -e "${RED}[✗]${NC} $1"; exit 1; }

# ─── Pre-flight Checks ───────────────────────────────────
log "Starting DCISM Drive deployment..."
log "Branch: ${DEPLOY_BRANCH} | Node env: ${NODE_ENV}"

# Check for Node.js
command -v node &>/dev/null || error "Node.js is not installed. Please install Node.js 18+ first."
NODE_VER=$(node -v)
log "Node.js version: ${NODE_VER}"

# Check for npm
command -v npm &>/dev/null || error "npm is not installed."

# ─── Step 1: Pull Latest Code ────────────────────────────
if [ -d ".git" ]; then
  log "Pulling latest changes from origin/${DEPLOY_BRANCH}..."
  git fetch origin
  git checkout "${DEPLOY_BRANCH}" 2>/dev/null || warn "Already on ${DEPLOY_BRANCH}"
  git pull origin "${DEPLOY_BRANCH}" --ff-only || {
    warn "Fast-forward pull failed. Attempting reset..."
    git reset --hard "origin/${DEPLOY_BRANCH}"
  }
  success "Code updated to latest commit: $(git log --oneline -1)"
else
  warn "Not a git repository — skipping pull step."
fi

# ─── Step 2: Install Dependencies ────────────────────────
log "Installing dependencies..."
if [ "$NODE_ENV" = "production" ]; then
  npm ci --production --ignore-scripts 2>/dev/null || npm install --production
else
  npm ci 2>/dev/null || npm install
fi
success "Dependencies installed."

# ─── Step 3: Build Frontend ──────────────────────────────
log "Building Vite frontend..."
npm run build
success "Frontend built successfully → ./dist/"

# ─── Step 4: Environment Check ───────────────────────────
if [ ! -f ".env" ]; then
  warn "No .env file found. Copying from .env.example..."
  if [ -f ".env.example" ]; then
    cp .env.example .env
    warn "Please edit .env with your configuration before starting the server."
  else
    warn "No .env.example found either. The server will use default settings."
  fi
fi

# ─── Step 5: Restart Server ──────────────────────────────
log "Restarting server..."

if command -v pm2 &>/dev/null; then
  # PM2 process manager
  if pm2 describe "$PM2_APP_NAME" &>/dev/null; then
    pm2 restart "$PM2_APP_NAME"
    success "PM2 process '${PM2_APP_NAME}' restarted."
  else
    pm2 start server/index.js --name "$PM2_APP_NAME" --node-args="--experimental-modules"
    pm2 save
    success "PM2 process '${PM2_APP_NAME}' started and saved."
  fi
  pm2 status "$PM2_APP_NAME"

elif systemctl is-active --quiet dcism-drive 2>/dev/null; then
  # Systemd service
  sudo systemctl restart dcism-drive
  success "Systemd service 'dcism-drive' restarted."

else
  warn "No process manager (PM2/systemd) detected."
  warn "Start the server manually with:  node server/index.js"
fi

# ─── Done ─────────────────────────────────────────────────
echo ""
success "🚀 DCISM Drive deployment complete!"
log "Server should be running on port ${PORT:-5000}"
echo ""
