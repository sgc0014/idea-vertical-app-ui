/**
 * Example usage of BottomDrawerDialog component
 * 
 * This component provides a reusable bottom drawer dialog for mobile responsive design.
 * It slides up from the bottom of the screen with smooth animations.
 */

import React, { useState } from "react";
import { Button } from "@workspace/ui/components/button";
import { BottomDrawerDialog } from "@workspace/ui/components/bottom-drawer-dialog";
import { Filter, Settings } from "lucide-react";

// Example 1: Basic usage with title and footer
export const BasicBottomDrawerExample = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <BottomDrawerDialog
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant="outline">
          <Filter className="h-4 w-4 mr-2" />
          Open Filters
        </Button>
      }
      title="Filters"
      footer={
        <>
          <Button onClick={() => setIsOpen(false)} className="w-full">
            Apply Filters
          </Button>
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            className="w-full"
          >
            Reset
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium">Filter by Category</label>
          <select className="w-full mt-2 p-2 border rounded">
            <option>All Categories</option>
            <option>Category 1</option>
            <option>Category 2</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Filter by Status</label>
          <select className="w-full mt-2 p-2 border rounded">
            <option>All Status</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </div>
      </div>
    </BottomDrawerDialog>
  );
};

// Example 2: Custom header and no footer
export const CustomHeaderExample = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <BottomDrawerDialog
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={<Button>Open Settings</Button>}
      header={
        <div className="flex items-center justify-between px-4 pt-2 pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            <span className="font-semibold text-text">Settings</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsOpen(false)}
            className="h-8 w-8"
          >
            ×
          </Button>
        </div>
      }
      showDragHandle={false}
    >
      <div className="space-y-4">
        <p>Your custom content here</p>
      </div>
    </BottomDrawerDialog>
  );
};

// Example 3: Without title, just close button
export const MinimalExample = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <BottomDrawerDialog
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={<Button>Open</Button>}
      maxHeight="90vh"
      contentClassName="p-6"
    >
      <div>
        <h3 className="text-lg font-semibold mb-4">Content without title</h3>
        <p>This drawer has no title but still shows a close button.</p>
      </div>
    </BottomDrawerDialog>
  );
};

// Example 4: No drag handle
export const NoDragHandleExample = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <BottomDrawerDialog
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={<Button>Open</Button>}
      title="No Drag Handle"
      showDragHandle={false}
    >
      <div>Content without drag handle indicator</div>
    </BottomDrawerDialog>
  );
};

