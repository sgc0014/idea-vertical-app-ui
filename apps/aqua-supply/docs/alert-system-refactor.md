# Alert System Documentation

## Overview

The alert system has been refactored to improve code organization, maintainability, and reusability. The refactor separates business logic from UI components and creates reusable utilities and hooks.

## New Structure

### 1. Utilities (`/utilities/alert-utils.ts`)

Centralized utility functions for common operations:

- **Icon Management**: `getIconComponent()`, `getIconColor()`
- **Validation**: `validatePhoneNumber()`, `validateField()`
- **Data Processing**: `splitAlertId()`, `displayRecipients()`
- **Styling**: `getAlertTypeStyles()`, `getStageBadgeVariant()`
- **Mock Data**: `mockSKUOptions`, `mockSpeciesOptions`
- **Templating**: `renderSectionTitle()`, `renderSectionSubtitle()`

### 2. Custom Hooks

#### `useAlertSettings` (`/hooks/use-alert-settings.ts`)
Manages alert settings state and operations:
- Alert type toggles
- Recipient management
- Input validation
- Error handling

#### `useThresholdConfiguration` (`/hooks/use-threshold-configuration.ts`)
Handles threshold configuration logic:
- Stage management
- Dynamic entry operations
- Field validation
- State synchronization

#### `useAlertManagement` (`/hooks/use-alert-management.ts`)
Manages alert display and filtering:
- Alert state management
- Filtering logic
- Acknowledgment operations
- Statistics calculation

### 3. Refactored Components

#### `AlertSettings` Component
- **Before**: 377 lines with mixed concerns
- **After**: ~200 lines focused on UI rendering
- **Improvements**:
  - Business logic moved to `useAlertSettings` hook
  - Utility functions extracted
  - Cleaner component structure

#### `ThresholdConfiguration` Component
- **Before**: 691 lines with complex state management
- **After**: ~400 lines with separated concerns
- **Improvements**:
  - State management moved to `useThresholdConfiguration` hook
  - Validation logic centralized
  - Better error handling

#### `AlertSection` Component
- **Before**: 268 lines with inline state management
- **After**: ~200 lines with hook-based logic
- **Improvements**:
  - Alert management moved to `useAlertManagement` hook
  - Utility functions for styling
  - Cleaner filtering logic

## Key Improvements

### 1. Separation of Concerns
- **UI Components**: Focus on rendering and user interaction
- **Custom Hooks**: Handle business logic and state management
- **Utilities**: Provide reusable functions and constants

### 2. Code Reusability
- Common functions extracted to utilities
- Hooks can be reused across components
- Consistent styling and validation patterns

### 3. Maintainability
- Smaller, focused components
- Centralized logic in hooks
- Easier testing and debugging

### 4. Type Safety
- Better TypeScript integration
- Consistent type definitions
- Improved error handling

## Usage Examples

### Using Alert Settings Hook
```typescript
const {
  alertTypeStates,
  inputValues,
  inputErrors,
  handleAlertTypeToggle,
  addRecipient,
  removeRecipient,
} = useAlertSettings();
```

### Using Threshold Configuration Hook
```typescript
const {
  stageMain,
  isOverrideEnabled,
  validationErrors,
  handleFieldChange,
  addDynamicEntry,
  removeDynamicEntry,
} = useThresholdConfiguration();
```

### Using Alert Management Hook
```typescript
const {
  filter,
  setFilter,
  acknowledgeAlert,
  filteredAlerts,
  criticalCount,
  warningCount,
} = useAlertManagement();
```

## Migration Guide

### For Developers

1. **Import Utilities**: Use utility functions instead of inline implementations
2. **Use Custom Hooks**: Replace component state with appropriate hooks
3. **Update Imports**: Import from new utility and hook locations
4. **Remove Duplicate Code**: Eliminate repeated logic using shared utilities

### For Testing

1. **Test Hooks Separately**: Unit test custom hooks independently
2. **Mock Utilities**: Mock utility functions for component testing
3. **Test Business Logic**: Focus on testing hook logic rather than UI

## Future Enhancements

1. **Error Boundaries**: Add error boundaries for better error handling
2. **Performance Optimization**: Implement memoization for expensive operations
3. **Accessibility**: Add ARIA labels and keyboard navigation
4. **Internationalization**: Prepare for multi-language support
5. **Real-time Updates**: Add WebSocket integration for live alerts

## File Structure

```
apps/aqua-supply/
├── components/alerts/
│   ├── alerts-setting.tsx          # Refactored alert settings UI
│   ├── alerts-section.tsx          # Refactored alert display UI
│   ├── alerts-history-section.tsx  # Alert history component
│   └── threshold-configuration.tsx # Refactored threshold config UI
├── hooks/
│   ├── use-alert-settings.ts       # Alert settings logic
│   ├── use-threshold-configuration.ts # Threshold config logic
│   └── use-alert-management.ts     # Alert management logic
├── utilities/
│   └── alert-utils.ts              # Shared utility functions
├── contexts/
│   └── alert-context.tsx           # Cleaned up context
└── docs/
    └── alert-system-refactor.md    # This documentation
```
