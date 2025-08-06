# Shared Lib

A shared utility library for the monorepo containing common utilities, HTTP client, OAuth services, and more.

## Installation

This package is automatically available in the monorepo. Add it to your app's dependencies:

```json
{
  "dependencies": {
    "@workspace/shared-lib": "workspace:*"
  }
}
```

## Usage

### Import all utilities

```tsx
import { cn, formatDateTime, getInitials, httpClient } from "@workspace/shared-lib"
```

### Import specific modules

```tsx
import { cn } from "@workspace/shared-lib/utils"
import { httpClient, get, post } from "@workspace/shared-lib/http-client"
import { loginPopUp } from "@workspace/shared-lib/oauth-service"
```

## Available Utilities

### Utils (`/utils`)
- `cn(...inputs)` - Combine class names with Tailwind CSS merging
- `formatDateTime(date)` - Format date to readable string
- `deepEqual(a, b)` - Deep comparison of objects
- `formatBytesLocal(bytes)` - Format bytes to human readable size
- `getInitials(fullName)` - Get initials from full name

### HTTP Client (`/http-client`)
- `httpClient<T>(endpoint, options)` - Main HTTP client function
- `get<T>(endpoint, options)` - GET request
- `post<T>(endpoint, data, options)` - POST request
- `put<T>(endpoint, data, options)` - PUT request
- `del<T>(endpoint, data, options)` - DELETE request
- `postForm<T>(endpoint, data, options)` - POST form data
- `getAuthToken()` - Get authentication token

### OAuth Service (`/oauth-service`)
- `loginPopUp({ fields, toolManifest })` - OAuth popup login

### Session Utils (`/session-utils`)
- Session management utilities

### File Utils (`/file-utils`)
- File handling utilities

### Query Client (`/query-client`)
- Query client configuration

### Routing Utils (`/routing-utils`)
- Routing utilities

## Types

### ToolManifest
```tsx
interface ToolManifest {
  tool_manifest?: {
    tool_id?: string;
    auth_config?: {
      scopes?: string[];
      authorization_generation_url?: string;
      redirect_uri?: string;
    };
  };
}
```

## Example

```tsx
import { Button } from "@workspace/ui/components/button"
import { cn, formatDateTime, getInitials } from "@workspace/shared-lib"

export default function MyComponent() {
  return (
    <div className={cn("p-4", "bg-card rounded-lg")}>
      <h1>Hello {getInitials("John Doe")}</h1>
      <p>Last updated: {formatDateTime(new Date())}</p>
      <Button>Click me</Button>
    </div>
  )
}
``` 