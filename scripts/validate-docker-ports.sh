#!/bin/bash

# ===================================================
# TruthLens Docker Port Configuration Validation
# ===================================================

set -e

echo "🔍 TruthLens Docker Port Configuration Validation"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test Docker Compose syntax
echo -e "\n${YELLOW}1. Validating Docker Compose syntax...${NC}"
if docker compose config --quiet; then
    echo -e "${GREEN}✅ Docker Compose configuration is valid${NC}"
else
    echo -e "${RED}❌ Docker Compose configuration has errors${NC}"
    exit 1
fi

# Check port configurations
echo -e "\n${YELLOW}2. Checking port configurations...${NC}"

# Extract port mappings from docker-compose.yml
BACKEND_PORT=$(grep -A2 "Backend Service" -A20 docker-compose.yml | grep "ports:" -A1 | grep -o '"[0-9]*:[0-9]*"' | head -1)
FRONTEND_PORT=$(grep -A2 "Frontend Service" -A20 docker-compose.yml | grep "ports:" -A1 | grep -o '"[0-9]*:[0-9]*"' | head -1)

echo "Backend port mapping: $BACKEND_PORT"
echo "Frontend port mapping: $FRONTEND_PORT"

# Validate expected ports
if [[ $BACKEND_PORT == *"8000:8000"* ]]; then
    echo -e "${GREEN}✅ Backend port correctly configured (8000)${NC}"
else
    echo -e "${RED}❌ Backend port not configured correctly (expected 8000:8000)${NC}"
    exit 1
fi

if [[ $FRONTEND_PORT == *"3010:3010"* ]]; then
    echo -e "${GREEN}✅ Frontend port correctly configured (3010)${NC}"
else
    echo -e "${RED}❌ Frontend port not configured correctly (expected 3010:3010)${NC}"
    exit 1
fi

# Check environment variables
echo -e "\n${YELLOW}3. Checking environment variables...${NC}"

# Check backend PORT environment variable
BACKEND_ENV_PORT=$(grep -A30 "backend:" docker-compose.yml | grep "PORT=" | head -1)
if [[ $BACKEND_ENV_PORT == *"PORT=8000"* ]]; then
    echo -e "${GREEN}✅ Backend PORT environment variable correct (8000)${NC}"
else
    echo -e "${RED}❌ Backend PORT environment variable incorrect${NC}"
    exit 1
fi

# Check CORS origins
CORS_ORIGINS=$(grep -A30 "backend:" docker-compose.yml | grep "CORS_ORIGINS=" | head -1)
if [[ $CORS_ORIGINS == *"localhost:3010"* ]]; then
    echo -e "${GREEN}✅ CORS origins updated for new frontend port (3010)${NC}"
else
    echo -e "${RED}❌ CORS origins not updated for new frontend port${NC}"
    exit 1
fi

# Check frontend API URL
VITE_API_URL=$(grep -A20 "frontend:" docker-compose.yml | grep "VITE_API_BASE_URL=" | head -1)
if [[ $VITE_API_URL == *"localhost:8000"* ]]; then
    echo -e "${GREEN}✅ Frontend API URL points to correct backend port (8000)${NC}"
else
    echo -e "${RED}❌ Frontend API URL not pointing to correct backend port${NC}"
    exit 1
fi

# Check Vite config
echo -e "\n${YELLOW}4. Checking Vite configuration...${NC}"

VITE_PORT=$(grep -A5 "server:" frontend/vite.config.ts | grep "port:" | grep -o '[0-9]*')
VITE_PROXY=$(grep -A3 "proxy:" frontend/vite.config.ts | grep "target:" | grep -o 'localhost:[0-9]*')

if [[ $VITE_PORT == "3010" ]]; then
    echo -e "${GREEN}✅ Vite dev server port correct (3010)${NC}"
else
    echo -e "${RED}❌ Vite dev server port incorrect (expected 3010, got $VITE_PORT)${NC}"
    exit 1
fi

if [[ $VITE_PROXY == "localhost:8000" ]]; then
    echo -e "${GREEN}✅ Vite proxy target correct (localhost:8000)${NC}"
else
    echo -e "${RED}❌ Vite proxy target incorrect (expected localhost:8000, got $VITE_PROXY)${NC}"
    exit 1
fi

# Check OpenAPI spec
echo -e "\n${YELLOW}5. Checking OpenAPI specification...${NC}"

OPENAPI_SERVER=$(grep -A3 "servers:" specs/002-truthlens-ai-writing/contracts/analyze.openapi.yaml | grep "localhost" | grep -o 'localhost:[0-9]*')
if [[ $OPENAPI_SERVER == "localhost:8000" ]]; then
    echo -e "${GREEN}✅ OpenAPI server URL correct (localhost:8000)${NC}"
else
    echo -e "${RED}❌ OpenAPI server URL incorrect (expected localhost:8000, got $OPENAPI_SERVER)${NC}"
    exit 1
fi

# Summary
echo -e "\n${GREEN}🎉 All Docker port configurations are correct!${NC}"
echo -e "\n${YELLOW}📋 Configuration Summary:${NC}"
echo "  • Backend: port 8000"
echo "  • Frontend: port 3010"
echo "  • Vite dev server: port 5173 (unchanged)"
echo "  • API proxy: frontend → backend:8000"
echo "  • CORS: allows requests from localhost:3010"
echo ""
echo -e "${YELLOW}🚀 Ready to start:${NC}"
echo "  docker compose up --build"
echo ""
echo -e "${YELLOW}🌐 Access URLs:${NC}"
echo "  • Frontend: http://localhost:3010"
echo "  • Backend API: http://localhost:8000/api/v1"
echo "  • Health check: http://localhost:8000/health"

exit 0