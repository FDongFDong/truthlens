#!/bin/bash

# ==============================================
# TruthLens Development Environment Setup
# ==============================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."

    # Check Node.js version
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version | cut -d'v' -f2)
        REQUIRED_VERSION="20.0.0"
        if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" = "$REQUIRED_VERSION" ]; then
            log_success "Node.js version $NODE_VERSION is compatible"
        else
            log_error "Node.js version $NODE_VERSION is not compatible. Required: >= $REQUIRED_VERSION"
            exit 1
        fi
    else
        log_error "Node.js is not installed"
        exit 1
    fi

    # Check Docker
    if command -v docker &> /dev/null; then
        log_success "Docker is available"
    else
        log_error "Docker is not installed"
        exit 1
    fi

    # Check Docker Compose
    if command -v docker-compose &> /dev/null || docker compose version &> /dev/null; then
        log_success "Docker Compose is available"
    else
        log_error "Docker Compose is not installed"
        exit 1
    fi
}

# Setup environment file
setup_environment() {
    log_info "Setting up environment configuration..."

    if [ ! -f .env ]; then
        cp .env.example .env
        log_success "Created .env file from .env.example"
        log_warning "Please review and update .env file with your specific configuration"
    else
        log_warning ".env file already exists, skipping creation"
    fi
}

# Install dependencies
install_dependencies() {
    log_info "Installing dependencies..."

    # Backend dependencies
    log_info "Installing backend dependencies..."
    cd backend
    npm ci --prefer-offline
    log_success "Backend dependencies installed"
    cd ..

    # Frontend dependencies
    log_info "Installing frontend dependencies..."
    cd frontend
    npm ci --prefer-offline
    log_success "Frontend dependencies installed"
    cd ..
}

# Run quality checks
run_quality_checks() {
    log_info "Running quality checks..."

    # Backend quality checks
    log_info "Running backend quality checks..."
    cd backend
    npm run lint || log_warning "Backend linting issues found"
    npm run type-check || log_warning "Backend type checking issues found"
    log_success "Backend quality checks completed"
    cd ..

    # Frontend quality checks
    log_info "Running frontend quality checks..."
    cd frontend
    npm run lint || log_warning "Frontend linting issues found"
    npm run typecheck || log_warning "Frontend type checking issues found"
    log_success "Frontend quality checks completed"
    cd ..
}

# Build Docker images
build_docker_images() {
    log_info "Building Docker images..."

    docker-compose build
    log_success "Docker images built successfully"
}

# Health check
health_check() {
    log_info "Running health check..."

    docker-compose up -d

    # Wait for services to start
    log_info "Waiting for services to be ready..."
    sleep 10

    # Check backend health
    for i in {1..30}; do
        if curl -f http://localhost:3001/health &> /dev/null; then
            log_success "Backend service is healthy"
            break
        fi
        if [ $i -eq 30 ]; then
            log_error "Backend service failed to start"
            docker-compose logs backend
            exit 1
        fi
        sleep 2
    done

    # Check frontend health
    for i in {1..30}; do
        if curl -f http://localhost:3000 &> /dev/null; then
            log_success "Frontend service is healthy"
            break
        fi
        if [ $i -eq 30 ]; then
            log_error "Frontend service failed to start"
            docker-compose logs frontend
            exit 1
        fi
        sleep 2
    done

    docker-compose down
}

# Main setup function
main() {
    log_info "🚀 Setting up TruthLens development environment..."

    check_prerequisites
    setup_environment
    install_dependencies
    run_quality_checks
    build_docker_images
    health_check

    log_success "🎉 Development environment setup completed!"
    echo ""
    log_info "Next steps:"
    echo "  1. Review and update .env file if needed"
    echo "  2. Run 'docker-compose up' to start development services"
    echo "  3. Access frontend at http://localhost:3000"
    echo "  4. Access backend API at http://localhost:3001/api/v1"
    echo ""
    log_info "Useful commands:"
    echo "  - Start services: docker-compose up"
    echo "  - Stop services: docker-compose down"
    echo "  - Run tests: npm run test (in backend/frontend directories)"
    echo "  - Run E2E tests: npm run test:e2e (in frontend directory)"
}

# Run main function
main "$@"