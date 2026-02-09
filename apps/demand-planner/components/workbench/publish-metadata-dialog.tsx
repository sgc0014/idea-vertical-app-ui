import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload } from "lucide-react";

interface PublishMetadataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPublish: (schema: string, table: string) => void;
  isLoading?: boolean;
}

export default function PublishMetadataDialog({
  open,
  onOpenChange,
  onPublish,
  isLoading = false,
}: PublishMetadataDialogProps) {
  const [schema, setSchema] = useState("");
  const [table, setTable] = useState("");
  const [errors, setErrors] = useState<{ schema?: string; table?: string }>(
    {}
  );

  useEffect(() => {
    if (open) {
      setSchema("");
      setTable("");
      setErrors({});
    }
  }, [open]);

  const handlePublish = () => {
    const newErrors: { schema?: string; table?: string } = {};

    if (!schema.trim()) {
      newErrors.schema = "Schema is required";
    }

    if (!table.trim()) {
      newErrors.table = "Table name is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onPublish(schema.trim(), table.trim());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-gray-500" />
            <DialogTitle>Publish Metadata Required</DialogTitle>
          </div>
          <DialogDescription>
            Please provide the schema and table name to publish the forecast
            data.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="schema">Schema</Label>
            <Input
              id="schema"
              value={schema}
              onChange={(e) => {
                setSchema(e.target.value);
                if (errors.schema) {
                  setErrors({ ...errors, schema: undefined });
                }
              }}
              placeholder="Enter schema name"
              className={errors.schema ? "border-red-500" : ""}
            />
            {errors.schema && (
              <p className="text-sm text-red-600 dark:text-red-400">
                {errors.schema}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="table">Table Name</Label>
            <Input
              id="table"
              value={table}
              onChange={(e) => {
                setTable(e.target.value);
                if (errors.table) {
                  setErrors({ ...errors, table: undefined });
                }
              }}
              placeholder="Enter table name"
              className={errors.table ? "border-red-500" : ""}
            />
            {errors.table && (
              <p className="text-sm text-red-600 dark:text-red-400">
                {errors.table}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handlePublish}
            disabled={isLoading || !schema.trim() || !table.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Upload className="h-4 w-4 mr-2" />
            {isLoading ? "Publishing..." : "Publish"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
