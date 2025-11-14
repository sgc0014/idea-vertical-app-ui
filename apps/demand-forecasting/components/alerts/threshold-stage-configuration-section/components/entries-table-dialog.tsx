"use client";

import {
  CustomerRecommendationStage,
  OrangeAlertStage,
  RedAlertStage,
  useAlert,
} from "@/contexts/alert-context";
import { Field, Section, Level } from "@/hooks/data-fetching/useAlerts";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table/table";
import { Search, Trash2 } from "lucide-react";
import { memo, useMemo, useState, useEffect, JSX } from "react";
import StageMainSection from "./level-main-section";
import FieldRenderer from "./field-renderer";
import { useThresholdConfiguration } from "@/hooks/use-threshold-configuration";
import EntriesPagination from "./entries-pagination";
import { Input } from "@workspace/ui/components/input";
import { debounce } from "lodash";

interface EntriesTableDialogProps {
  isOpen: boolean;
  onClose: () => void;
  level: Level;
  entries: Array<
    CustomerRecommendationStage | OrangeAlertStage | RedAlertStage
  >;
  onRemove: (stageId: string, entryId: string) => void;
  updateDynamicEntry: (
    stageId: string,
    entryId: string,
    fieldId: string,
    value: any
  ) => void;
  saveLevelThresholds: (stageId: string) => void;
  levelSavingStates: Record<string, boolean>;
  savingSection: string | null;
}

const EntriesTableDialog = memo(
  ({
    isOpen,
    onClose,
    level,
    entries,
    onRemove,
    saveLevelThresholds,
    levelSavingStates,
    savingSection,
  }: EntriesTableDialogProps) => {
    const { validationErrors, updateDynamicEntry } =
      useThresholdConfiguration();
    const { levelParams, updateLevelParams } = useAlert();

    const levelKey = level.id as keyof typeof levelParams;
    const currentParams = useMemo(
      () =>
        levelParams[levelKey] || {
          page: 1,
          page_size: 10,
          total_size: 1,
          search: "",
        },
      [levelParams, levelKey]
    );

    // Local state for search input to provide immediate UI feedback
    const [localSearchValue, setLocalSearchValue] = useState(
      currentParams.search || ""
    );

    // Debounced function to update search params after 500ms delay
    const debouncedUpdateSearch = useMemo(
      () =>
        debounce((searchValue: string) => {
          updateLevelParams(levelKey, {
            ...currentParams,
            search: searchValue,
          });
        }, 500),
      [levelKey, updateLevelParams, currentParams]
    );

    // Sync local search state with current params when dialog opens or params change
    useEffect(() => {
      setLocalSearchValue(currentParams.search || "");
    }, [currentParams.search, isOpen]);

    // Generate table columns based on level sections and fields
    const columns = useMemo(() => {
      const cols: Array<{
        id: string;
        label: string;
        field?: Field;
        section?: Section;
      }> = [];

      // Add Customer column
      cols.push({
        id: "customer",
        label: "Customer",
      });

      // Add SKU column
      cols.push({
        id: "sku",
        label: "SKU",
      });

      // Add columns for each field in each section
      level.sections.forEach((section: Section) => {
        if (section.fields && Array.isArray(section.fields)) {
          section.fields.forEach((field: Field) => {
            // Skip customer and SKU fields as they have their own columns
            if (
              field.id !== "select_customer" &&
              field.id !== "sku" &&
              !field.id.includes("sku")
            ) {
              cols.push({
                id: field.id,
                label: field.label,
                field,
                section,
              });
            }
          });
        } else if (section.inputType && section.id && section.label) {
          // Handle case where section itself is a field definition
          if (
            section.id !== "select_customer" &&
            section.id !== "sku" &&
            !section.id.includes("sku")
          ) {
            cols.push({
              id: section.id,
              label: section.label,
              field: {
                id: section.id,
                label: section.label,
                inputType: section.inputType,
                required: section.required || false,
                minLimit: section.minLimit || 0,
                maxLimit: section.maxLimit || 9999,
              },
              section,
            });
          }
        }
      });

      // Add actions column
      cols.push({ id: "actions", label: "" });

      return cols;
    }, [level.sections]);

    // Get SKU from entry based on stage type
    const getEntrySKU = (entry: any) => {
      const sku =
        entry.sku ||
        entry.customer_recommendation_sku ||
        entry.cooking_sku ||
        entry.packing_sku ||
        entry.soaking_sku ||
        entry.red_sku ||
        "";
      // Remove ** characters from SKU
      return sku.replace(/\*\*/g, "");
    };

    // Get customer from entry based on stage type
    const getEntryCustomer = (entry: any) => {
      return (
        entry.selected_customer ||
        entry.customer_recommendation_selected_customer ||
        entry.orange_selected_customer ||
        entry.red_selected_customer ||
        ""
      );
    };

    // Paginate entries
    const pageSize = currentParams.page_size || 10;
    const currentPage = currentParams.page || 1;
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedEntries = entries.slice(startIndex, endIndex);

    const EntryRow = ({
      entry,
      columns,
    }: {
      entry: CustomerRecommendationStage | OrangeAlertStage | RedAlertStage;
      columns: Array<{
        id: string;
        label: string;
        field?: Field;
        section?: Section;
      }>;
    }): JSX.Element => {
      return (
        <TableRow className="odd:bg-background even:bg-background-hover">
          {columns.map((column) => (
            <TableCell key={`${entry.id}-${column.id}`}>
              {column.id === "customer" ? (
                <div className="text-sm">
                  <span className="font-medium text-text">
                    {getEntryCustomer(entry) || "Not selected"}
                  </span>
                </div>
              ) : column.id === "sku" ? (
                <div className="text-sm">
                  <span className="font-medium text-text">
                    {getEntrySKU(entry) || "Not specified"}
                  </span>
                </div>
              ) : column.id === "actions" ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemove(level.id, entry.id)}
                  className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : (
                <span className="text-sm">
                  {column.field && (
                    <div
                      key={column.field?.id}
                      className="col-span-1 min-w-[220px]"
                    >
                      <FieldRenderer
                        field={column.field! as Field}
                        value={(entry as any)[column.id] ?? ""}
                        onChange={(value) => {
                          updateDynamicEntry(
                            level?.id,
                            entry.id,
                            column.field!.id!,
                            value
                          );
                        }}
                        error={validationErrors[entry.id]?.[column.field?.id]}
                        showLabel={false}
                      />
                    </div>
                  )}
                </span>
              )}
            </TableCell>
          ))}
        </TableRow>
      );
    };

    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent size="lg" className="max-w-6xl p-0 ">
          <DialogHeader className="p-6">
            <DialogTitle>{level.label}</DialogTitle>
          </DialogHeader>
          <div className="  overflow-y-auto ">
            <div className=" pb-2 px-6 ">
              <StageMainSection level={level} />
              <div className="bg-background-second   mb-2 rounded-lg border border-border">
                {/*Add Serch bar */}
                <div className="flex items-center justify-between px-4 py-3">
                  <p className="text-sm text-text font-medium">Table Entries</p>

                  <div className="flex items-center gap-2 border border-border rounded-md px-2 py-1 bg-gray-50">
                    <Input
                      placeholder="Search"
                      value={localSearchValue}
                      className="border-none bg-none"
                      onChange={(e) => {
                        const value = e.target.value;
                        setLocalSearchValue(value);
                        debouncedUpdateSearch(value);
                      }}
                    />
                    <Search className="h-5 w-5" />
                  </div>
                </div>

                <div className="rounded-md overflow-x-auto">
                  <Table className="min-w-full">
                    <TableHeader className="bg-gray-100 sticky top-0 z-20">
                      <TableRow className=" border-l-0">
                        {columns.map((column) => (
                          <TableHead
                            key={column.id}
                            className="text-left  p-6 h-[81px]"
                          >
                            {column.label}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody className="">
                      {paginatedEntries.length === 0 && (
                        <TableRow className="odd:bg-background even:bg-background-hover">
                          <TableCell colSpan={columns.length}>
                            <div className="text-center py-8 text-muted-foreground">
                              No entries found for this level.
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                      {/* Paginated entries */}
                      {paginatedEntries.map((entry, index) => (
                        <EntryRow
                          key={entry.id || `entry-${index}`}
                          entry={entry}
                          columns={columns}
                        />
                      ))}
                    </TableBody>
                  </Table>

                  <EntriesPagination
                    currentPage={currentParams.page || 1}
                    totalPages={Math.ceil(
                      entries.length / (currentParams.page_size || 10)
                    )}
                    totalCount={entries.length}
                    pageSize={currentParams.page_size || 10}
                    hasNextPage={
                      (currentParams.page || 1) <
                      Math.ceil(
                        entries.length / (currentParams.page_size || 10)
                      )
                    }
                    hasPreviousPage={(currentParams.page || 1) > 1}
                    onPageChange={(page) =>
                      updateLevelParams(levelKey, { ...currentParams, page })
                    }
                    onPageSizeChange={(pageSize) =>
                      updateLevelParams(levelKey, {
                        ...currentParams,
                        page_size: pageSize,
                      })
                    }
                    isLoading={false}
                    showPageSizeSelector={true}
                  />
                </div>
              </div>
            </div>

            {/* save and cancel buttons */}
            <div className="flex justify-end gap-2 p-6">
              <Button
                variant="outline"
                className="max-w-[120px]"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                onClick={() => saveLevelThresholds(level.id)}
                disabled={
                  levelSavingStates[
                    level.id as keyof typeof levelSavingStates
                  ] || savingSection === level.id
                }
                variant="default"
                size="sm"
                className="w-full max-w-[120px]"
              >
                {levelSavingStates[
                  level.id as keyof typeof levelSavingStates
                ] || savingSection === level.id
                  ? "Saving..."
                  : `Save`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
);

EntriesTableDialog.displayName = "EntriesTableDialog";

export default EntriesTableDialog;
