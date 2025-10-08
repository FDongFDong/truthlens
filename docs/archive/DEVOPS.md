# TruthLens DevOps Infrastructure

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- Git

### Development Setup
```bash
# Clone and setup
git clone <repository-url>
cd TruthLens
./scripts/setup-dev.sh

# Start development environment
docker-compose up
```

### Services
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001/api/v1
- **Health Check**: http://localhost:3001/health

## 🏗️ Architecture

### Multi-Stage Docker Builds
- **Development**: Hot reload with volume mounts
- **Testing**: Automated quality gate execution
- **Production**: Optimized Alpine-based images

### Service Communication
```
Frontend (Port 3000) → Nginx → Backend (Port 3001)
                    ↓
              API Proxy (/api/*)
```

## 🛡️ Quality Gates (헌법 준수)

Our CI/CD pipeline enforces strict quality standards:

### 1. **Lint Check** - `eslint --max-warnings=0`
```bash
npm run lint
```

### 2. **Type Check** - `tsc --noEmit`
```bash
npm run type-check    # backend
npm run typecheck     # frontend
```

### 3. **Unit Tests** - Vitest (80% coverage required)
```bash
npm run test:coverage
```

### 4. **Build Verification**
```bash
npm run build
```

### 5. **Security Audit**
```bash
npm audit --audit-level moderate
```

### 6. **E2E Tests** - Playwright
```bash
npm run test:e2e
```

### 7. **Performance Tests**
- **Lite Mode**: ≤2 seconds response time
- **Pro Mode**: ≤5 seconds response time

### 8. **Integration Tests**
```bash
docker-compose -f docker-compose.test.yml up
```

## 🐳 Docker Usage

### Development
```bash
# Start all services
docker-compose up

# Start specific service
docker-compose up backend
docker-compose up frontend

# View logs
docker-compose logs -f backend
```

### Production Build
```bash
# Build production images
docker-compose -f docker-compose.yml build --target production

# Run production stack
docker-compose -f docker-compose.prod.yml up
```

### Testing
```bash
# Run test suite
docker-compose -f docker-compose.test.yml up --abort-on-container-exit

# Run specific tests
docker-compose exec backend npm test
docker-compose exec frontend npm run test:e2e
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
NODE_ENV=development
PORT=3001
API_VERSION=v1
LOG_LEVEL=info
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
MODEL_VERSION=1.0.0
LITE_MODE_TIMEOUT=2000
PRO_MODE_TIMEOUT=5000
CORS_ORIGINS=http://localhost:3000
HELMET_CSP_ENABLED=true
```

#### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:3001/api/v1
VITE_APP_VERSION=1.0.0
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_DEBUG=true
```

### Docker Compose Profiles
```bash
# Testing with nginx
docker-compose --profile testing up

# Integration tests
docker-compose --profile integration up
```

## 🚀 CI/CD Pipeline

### GitHub Actions Workflow

1. **Quality Gates** - Parallel execution for backend/frontend
2. **E2E Testing** - Playwright cross-browser tests
3. **Performance Testing** - Response time validation
4. **Security Scanning** - Trivy vulnerability analysis
5. **Integration Testing** - Full stack validation
6. **Build & Push** - Container registry deployment
7. **Production Deploy** - Automated deployment (main branch)

### Pipeline Triggers
- **Push to main/develop**: Full pipeline
- **Pull Requests**: Quality gates + E2E tests
- **Manual Dispatch**: On-demand execution

## 📊 Monitoring & Health Checks

### Health Endpoints
- **Backend**: `GET /health` - Service health status
- **Frontend**: `GET /health` - Nginx status

### Performance Monitoring
- Response time tracking
- Error rate monitoring
- Resource usage metrics

### Security Features
- HTTPS enforcement
- Helmet.js security headers
- CORS configuration
- Rate limiting
- Container security scanning

## 🔐 Security

### Container Security
- Non-root user execution
- Multi-stage builds for minimal attack surface
- Regular vulnerability scanning with Trivy
- Secret management via environment variables

### Application Security
- HTTPS enforcement
- Security headers (Helmet.js)
- CORS configuration
- Input validation
- Rate limiting

## 🛠️ Development Commands

### Backend Development
```bash
cd backend
npm run dev          # Start development server
npm run build        # Build TypeScript
npm run test         # Run unit tests
npm run test:watch   # Watch mode testing
npm run lint         # Lint code
npm run type-check   # Type checking
```

### Frontend Development
```bash
cd frontend
npm run dev          # Start Vite dev server
npm run build        # Build for production
npm run preview      # Preview production build
npm run test         # Run unit tests
npm run test:e2e     # Run E2E tests
npm run lint         # Lint code
npm run typecheck    # Type checking
```

### Docker Commands
```bash
# Development
docker-compose up -d              # Start in background
docker-compose down               # Stop services
docker-compose down -v            # Stop and remove volumes
docker-compose logs -f <service>  # Follow logs
docker-compose exec <service> sh  # Shell access

# Testing
docker-compose -f docker-compose.test.yml up
```

## 🚨 Troubleshooting

### Common Issues

#### Port Conflicts
```bash
# Check port usage
lsof -i :3000
lsof -i :3001

# Kill processes
kill -9 <PID>
```

#### Docker Issues
```bash
# Clean up Docker
docker-compose down -v
docker system prune -a

# Rebuild images
docker-compose build --no-cache
```

#### Permission Issues
```bash
# Fix file permissions
sudo chown -R $USER:$USER .
chmod +x scripts/setup-dev.sh
```

## 📈 Performance Optimization

### Docker Performance
- Multi-stage builds for smaller images
- Layer caching optimization
- Volume mounts for development hot reload

### Build Performance
- Dependency caching in CI/CD
- Parallel job execution
- Incremental builds

### Runtime Performance
- Nginx gzip compression
- Static asset caching
- API response caching
- Database connection pooling