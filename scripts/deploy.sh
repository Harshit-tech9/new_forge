#!/bin/bash
set -e

# Insight Forge — One-shot EC2 deployment script
# Run from your LOCAL machine: bash scripts/deploy.sh <user>@<ec2-host>
# Example: bash scripts/deploy.sh ubuntu@54.123.45.67

if [ -z "$1" ]; then
  echo "Usage: bash scripts/deploy.sh <user>@<ec2-host>"
  echo "Example: bash scripts/deploy.sh ubuntu@54.123.45.67"
  exit 1
fi

REMOTE="$1"
REPO_URL="${REPO_URL:-https://github.com/YOUR_USERNAME/insight_forge.git}"
DEPLOY_DIR="/home/ubuntu/insight_forge"

echo "=== Insight Forge Deployment ==="
echo "Target: $REMOTE"
echo ""

# Check for API keys
if [ -z "$GROQ_API_KEY" ] || [ -z "$TAVILY_API_KEY" ]; then
  echo "ERROR: Set GROQ_API_KEY and TAVILY_API_KEY environment variables before running."
  echo "Example: GROQ_API_KEY=gsk_xxx TAVILY_API_KEY=tvly_xxx bash scripts/deploy.sh ..."
  exit 1
fi

# ---- Step 1: Install system dependencies ----
echo "[1/6] Installing system packages..."
ssh "$REMOTE" << 'ENDSSH'
  sudo apt-get update -qq
  sudo apt-get install -y -qq python3.10-venv python3-pip nginx git > /dev/null 2>&1
  echo "System packages installed."
ENDSSH

# ---- Step 2: Clone / update repo ----
echo "[2/6] Cloning repo..."
ssh "$REMOTE" << ENDSSH
  if [ -d "$DEPLOY_DIR" ]; then
    cd "$DEPLOY_DIR" && git pull
  else
    git clone "$REPO_URL" "$DEPLOY_DIR"
  fi
ENDSSH

# ---- Step 3: Backend setup ----
echo "[3/6] Setting up backend..."
ssh "$REMOTE" << ENDSSH
  cd "$DEPLOY_DIR/backend"

  # Create venv
  python3 -m venv venv
  source venv/bin/activate

  # Install deps
  pip install -q -r requirements.txt

  # Write .env
  cat > .env << ENVEOF
GROQ_API_KEY=$GROQ_API_KEY
TAVILY_API_KEY=$TAVILY_API_KEY
ENVEOF

  echo "Backend ready."
ENDSSH

# ---- Step 4: Frontend build ----
echo "[4/6] Building frontend..."
ssh "$REMOTE" << ENDSSH
  cd "$DEPLOY_DIR/frontend"

  # Install node deps
  npm install --silent 2>/dev/null

  # Build
  npm run build
  echo "Frontend built."
ENDSSH

# ---- Step 5: Nginx config ----
echo "[5/6] Configuring Nginx..."
ssh "$REMOTE" << ENDSSH
  sudo cp "$DEPLOY_DIR/nginx/insight_forge.conf" /etc/nginx/sites-available/insight_forge
  sudo ln -sf /etc/nginx/sites-available/insight_forge /etc/nginx/sites-enabled/insight_forge
  sudo rm -f /etc/nginx/sites-enabled/default  # remove default site
  sudo nginx -t && sudo systemctl reload nginx
  echo "Nginx configured."
ENDSSH

# ---- Step 6: Systemd service ----
echo "[6/6] Starting Gunicorn service..."
ssh "$REMOTE" << ENDSSH
  sudo cp "$DEPLOY_DIR/backend/systemd/insight_forge.service" /etc/systemd/system/
  sudo systemctl daemon-reload
  sudo systemctl enable insight_forge
  sudo systemctl restart insight_forge

  sleep 2
  sudo systemctl status insight_forge --no-pager | head -5
  echo ""
  echo "Deployment complete!"
  echo "Open http://$(curl -s ifconfig.me) in your browser."
ENDSSH