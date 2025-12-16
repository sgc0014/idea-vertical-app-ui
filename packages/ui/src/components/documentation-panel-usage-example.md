# Documentation Panel Usage Guide

## Overview

The documentation panel feature provides a resizable side panel that can display markdown documentation. It can be enabled/disabled per screen and supports scrolling to specific sections by ID.

## Components

### 1. DocumentationPanelProvider

Wrap your app with `DocumentationPanelProvider` in the root layout (already added to both apps).

### 2. ResizableLayout

Wrap your screen content with `ResizableLayout` to enable the resizable panel:

```tsx
import { ResizableLayout } from "@workspace/ui/components/resizable-layout";
import { useDocumentationPanel } from "@workspace/ui/context/documentation-panel-context";

export default function MyScreen() {
  const { enablePanel, setDocumentationPath } = useDocumentationPanel();

  useEffect(() => {
    // Enable the panel for this screen
    enablePanel();
    // Set the documentation path (API endpoint or local file)
    setDocumentationPath("/api/documentation/my-screen");
  }, []);

  return (
    <ResizableLayout documentationPath="/api/documentation/my-screen">
      {/* Your screen content */}
      <div>Main content here</div>
    </ResizableLayout>
  );
}
```

### 3. Opening Panel and Scrolling to Section

When clicking on a widget or element, you can open the panel and scroll to a specific section:

```tsx
import { useDocumentationPanel } from "@workspace/ui/context/documentation-panel-context";

function MyWidget() {
  const { scrollToSection, enablePanel, setDocumentationPath } = useDocumentationPanel();

  const handleWidgetClick = () => {
    // Enable panel if not already enabled
    enablePanel();
    // Set documentation path if needed
    setDocumentationPath("/api/documentation/widget-docs");
    // Open panel and scroll to section
    scrollToSection("widget-details");
  };

  return (
    <div onClick={handleWidgetClick}>
      Click me to see documentation
    </div>
  );
}
```

### 4. Markdown Documentation Format

Your markdown documentation should include section IDs for scrolling:

```markdown
# Main Title

## Section 1

Some content here...

## Section 2 {#widget-details}

This section will be scrolled to when `scrollToSection("widget-details")` is called.
```

Note: Markdown-to-jsx automatically converts headings to IDs. For custom IDs, use HTML anchors:
```html
<h2 id="widget-details">Widget Details</h2>
```

## API Reference

### useDocumentationPanel Hook

```tsx
const {
  isOpen: boolean,              // Whether panel is currently open
  isEnabled: boolean,            // Whether panel is enabled for current screen
  openPanel: () => void,        // Open the panel
  closePanel: () => void,       // Close the panel
  togglePanel: () => void,      // Toggle panel open/closed
  enablePanel: () => void,       // Enable panel for current screen
  disablePanel: () => void,      // Disable panel for current screen
  scrollToSection: (id: string) => void,  // Scroll to section by ID
  currentSectionId: string | null,        // Currently active section ID
  documentationPath: string | null,      // Current documentation path
  setDocumentationPath: (path: string | null) => void,  // Set documentation path
} = useDocumentationPanel();
```

### ResizableLayout Props

```tsx
<ResizableLayout
  children: React.ReactNode,           // Required: Main content
  className?: string,                   // Optional: Additional CSS classes
  minMainWidth?: number,               // Optional: Minimum width for main content (default: 400)
  minPanelWidth?: number,              // Optional: Minimum width for panel (default: 300)
  maxPanelWidth?: number,              // Optional: Maximum width for panel (default: 800)
  defaultPanelWidth?: number,          // Optional: Default panel width (default: 400)
  documentationPath?: string,          // Optional: Default documentation path
/>
```

## Example: Dashboard with Documentation

```tsx
import { ResizableLayout } from "@workspace/ui/components/resizable-layout";
import { useDocumentationPanel } from "@workspace/ui/context/documentation-panel-context";
import { useEffect } from "react";

export default function DashboardPage() {
  const { enablePanel, setDocumentationPath } = useDocumentationPanel();

  useEffect(() => {
    enablePanel();
    setDocumentationPath("/api/documentation/dashboard");
  }, []);

  const handleWidgetClick = (widgetId: string) => {
    const { scrollToSection } = useDocumentationPanel();
    scrollToSection(`widget-${widgetId}`);
  };

  return (
    <ResizableLayout documentationPath="/api/documentation/dashboard">
      <DashboardGrid
        widgets={widgets}
        onWidgetClick={handleWidgetClick}
      />
    </ResizableLayout>
  );
}
```

