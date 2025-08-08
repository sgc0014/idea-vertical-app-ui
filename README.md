

## 📁 Project Structure

```
ideabox-ai-vertical-app-ui/
├── apps/
│   ├── aqua-supply/          # Main AI application platform
│   ├── demo/                 # Demo application (port 3002)
│   └── web/                  # Web application (port 3001)
├── packages/
│   ├── ui/                   # Shared UI components (shadcn/ui)
│   ├── shared-lib/           # Shared utilities and types
│   ├── eslint-config/        # Shared ESLint configuration
│   └── typescript-config/    # Shared TypeScript configuration
```

## 🛠️ Technology Stack

- **Framework**: Next.js 15 with React 19
- **UI Components**: shadcn/ui with Radix UI primitives
- **Styling**: Tailwind CSS with custom animations
- **State Management**: Zustand
- **Data Fetching**: TanStack Query
- **Charts**: ECharts and D3.js
- **Workflow Engine**: XYFlow (React Flow)
- **Package Manager**: pnpm with workspaces
- **Build Tool**: Turbo for monorepo optimization

## 🚀 Getting Started

### Prerequisites

- Node.js >= 20
- pnpm >= 10.4.1

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd ideabox-ai-vertical-app-ui
   ```
   1.1 ***Installing PNPM globally (Optional)***
		   ``` npm install -g pnpm
		   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Start development servers**

   ```bash
   # Start all applications
   pnpm dev

   # Or start specific apps
   pnpm --filter aqua-supply dev
   pnpm --filter demo dev
   pnpm --filter web dev
   ```

### Available Scripts

- `pnpm dev` - Start all development servers
- `pnpm build` - Build all applications
- `pnpm lint` - Lint all packages and apps
- `pnpm format` - Format code with Prettier


## 🏗️ Architecture

### Monorepo Structure

- **Apps**: Individual Next.js applications
- **Packages**: Shared libraries and configurations
- **Workspace**: pnpm workspace for dependency management

### Shared Dependencies

- `@workspace/ui`: UI component library
- `@workspace/shared-lib`: Utilities and types
- `@workspace/eslint-config`: ESLint configuration
- `@workspace/typescript-config`: TypeScript configuration

## 📦 Deployment

### Build for Production

```bash
# Build all applications
pnpm build

# Build specific app
pnpm --filter aqua-supply build
```

### Environment Variables

Each app may require specific environment variables. Check individual app directories for `.env.example` files.


