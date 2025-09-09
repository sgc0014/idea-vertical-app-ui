# Demand Forecasting App

A Next.js application for demand forecasting with machine learning models.

## Overview

This application provides a comprehensive dashboard for managing and monitoring demand forecasting models. It includes features for:

- **Model Management**: Configure and manage different forecasting models (ARIMA, LSTM, Linear Regression, Prophet)
- **Dashboard**: View model performance, accuracy metrics, and forecasting results
- **Authentication**: Secure login system
- **Settings**: Configure forecast horizons, update frequencies, and confidence intervals

## Getting Started

### Prerequisites

- Node.js 20 or higher
- pnpm (package manager)

### Development

1. Install dependencies from the root of the monorepo:

   ```bash
   pnpm install
   ```

2. Start the development server:

   ```bash
   pnpm dev --filter=demand-forecasting
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

### Building

To build the application for production:

```bash
pnpm build --filter=demand-forecasting
```

## Project Structure

```
demand-forecasting/
├── components/           # React components
│   ├── ui/              # Reusable UI components
│   ├── layouts/         # Layout components
│   ├── dashboard/       # Dashboard-specific components
│   └── charts/          # Chart components
├── contexts/            # React context providers
├── hooks/               # Custom React hooks
├── lib/                 # Utility libraries
├── pages/               # Next.js pages
├── public/              # Static assets
├── styles/              # CSS styles
└── utilities/           # Helper utilities
```

## Features

### Forecasting Models

The application supports multiple forecasting models:

- **ARIMA**: AutoRegressive Integrated Moving Average
- **LSTM**: Long Short-Term Memory neural networks
- **Linear Regression**: Simple linear forecasting
- **Prophet**: Facebook's forecasting tool

### Dashboard

The main dashboard provides:

- Active model overview
- Forecast horizon settings
- Model accuracy metrics
- Real-time status updates

### Authentication

Basic authentication system with:

- Login/logout functionality
- Session management
- Role-based access (admin/user)

## Configuration

Key configuration files:

- `next.config.ts`: Next.js configuration
- `tailwind.config.ts`: Tailwind CSS configuration
- `tsconfig.json`: TypeScript configuration
- `package.json`: Dependencies and scripts

## Dependencies

This app uses the same technology stack as the aqua-supply app:

- **Framework**: Next.js 15
- **UI**: Radix UI components with Tailwind CSS
- **State Management**: React Query + Zustand
- **Charts**: ECharts
- **Authentication**: Custom OAuth implementation
- **TypeScript**: Full type safety

## Development Guidelines

- Follow the same coding standards as the aqua-supply app
- Use the shared UI components from `@workspace/ui`
- Implement proper error handling and loading states
- Write type-safe code with TypeScript
- Use React Query for data fetching
- Follow the established folder structure

## API Integration

The app is designed to integrate with forecasting APIs. Key endpoints:

- `/api/models` - Manage forecasting models
- `/api/forecasts` - Get forecast data
- `/api/settings` - Model configuration
- `/api/auth` - Authentication

## Future Enhancements

Planned features:

- Real-time forecast updates
- Advanced model comparison
- Export functionality
- Alert system for forecast anomalies
- Historical accuracy tracking
- A/B testing for models
