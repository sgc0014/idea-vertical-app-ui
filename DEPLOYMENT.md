# Monorepo Deployment Guide

This document outlines the deployment strategy for the `ideabox-ai-vertical-app-ui` monorepo using AWS Amplify with GitHub CI/CD.

## 🏗️ Repository Structure

```
ideabox-ai-vertical-app-ui/
├── apps/
│   ├── aqua-supply/          # Main AI application platform
│   └── demand-forecasting/   # Demand forecasting application
├── packages/
│   ├── ui/                   # Shared UI components (@workspace/ui)
│   ├── shared-lib/           # Shared utilities (@workspace/shared-lib)
│   ├── auth/                 # Authentication package
│   ├── eslint-config/        # Shared ESLint configuration
│   └── typescript-config/    # Shared TypeScript configuration
└── turbo.json               # Turbo build configuration
```

## 🚀 Deployment Strategy

### Overview

The monorepo is deployed to AWS Amplify with separate branches for each application, enabling independent deployments while sharing common packages.

### Applications

- **aqua-supply**: Main AI application platform
- **demand-forecasting**: Demand forecasting application

### Shared Packages

- **@workspace/ui**: UI component library used by all apps
- **@workspace/shared-lib**: Shared utilities and types
- **@workspace/eslint-config**: ESLint configuration
- **@workspace/typescript-config**: TypeScript configuration

## 📋 Deployment Scenarios

### Scenario 1: Package Changes

When changes are made to shared packages (`packages/*`), all dependent applications need to be rebuilt and redeployed.

#### Affected Packages:

- `packages/ui/` - UI components
- `packages/shared-lib/` - Utilities and types
- `packages/eslint-config/` - ESLint rules
- `packages/typescript-config/` - TypeScript configuration

#### Deployment Flow:

1. **Package Update**: Changes made to any package
2. **Dependency Detection**: Turbo detects affected apps
3. **Build Pipeline**: All dependent apps are rebuilt
4. **Deployment**: All affected apps are deployed

### Scenario 2: Single App Changes

When changes are made to a specific application without affecting shared packages, only that application needs to be deployed.

#### Deployment Flow:

1. **App Update**: Changes made to specific app (e.g., `apps/aqua-supply/`)
2. **Change Detection**: CI/CD system detects scope of changes
3. **Targeted Build**: Only the affected app is built
4. **Selective Deployment**: Only the affected app is deployed

### 1. Branch Strategy

Set up separate Amplify apps for each application branch:

- **main/master**: Production deployments
- **dev**: Staging deployments
- **feature/\***: Feature branch deployments (optional)

### Package Build Order

1. **Dependencies first**: `@workspace/ui`, `@workspace/shared-lib`
2. **Applications**: `aqua-supply`, `demand-forecasting`

## 🔍 Monitoring & Debugging

### Build Logs

Monitor build logs in AWS Amplify Console:

- Navigate to the specific app
- Go to "Build history"
- Check build logs for errors

### Common Issues

1. **Package Dependencies**: Ensure packages are built before apps
2. **Cache Invalidation**: Clear cache if builds fail unexpectedly
3. **Node Version**: Ensure Node.js 20+ is configured
4. **Memory Limits**: Monitor memory usage during builds
