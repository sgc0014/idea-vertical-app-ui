"use client";

import {
  CookingStage,
  GradingStage,
  PackingStage,
  SoakingStage,
  useAlert,
} from "@/contexts/alert-context";
import { Field, Section, Stage } from "@/hooks/data-fetching/useAlerts";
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
import StageMainSection from "./stage-main-section";
import FieldRenderer from "./field-renderer";
import { useThresholdConfiguration } from "@/hooks/use-threshold-configuration";
import EntriesPagination from "./entries-pagination";
import { Input } from "@workspace/ui/components/input";
import { debounce } from "lodash";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

interface EntriesTableDialogProps {
  isOpen: boolean;
  onClose: () => void;
  stage: Stage;
  entries: Array<GradingStage | CookingStage | PackingStage | SoakingStage>;
  onRemove: (stageId: string, entryId: string) => void;
  updateDynamicEntry: (
    stageId: string,
    entryId: string,
    fieldId: string,
    value: any
  ) => void;
  saveStageThresholds: (stageId: string) => void;
  stageSavingStates: Record<string, boolean>;
  savingSection: string | null;
  hasChanges: boolean;
}

const EntriesTableDialog = memo(
  ({
    isOpen,
    onClose,
    stage,
    entries,
    onRemove,
    saveStageThresholds,
    stageSavingStates,
    savingSection,
    hasChanges,
  }: EntriesTableDialogProps) => {
    const { t } = useTranslation();
    const { validationErrors, updateDynamicEntry } =
      useThresholdConfiguration();
    const { stageParams, updateStageParams } = useAlert();

    const stageKey = stage.id as keyof typeof stageParams;
    const currentParams = useMemo(
      () =>
        stageParams[stageKey] || {
          page: 1,
          page_size: 10,
          total_size: 1,
          search: "",
        },
      [stageParams, stageKey]
    );

    // Local state for search input to provide immediate UI feedback
    const [localSearchValue, setLocalSearchValue] = useState(
      currentParams.search || ""
    );

    // Debounced function to update search params after 500ms delay
    const debouncedUpdateSearch = useMemo(
      () =>
        debounce((searchValue: string) => {
          updateStageParams(stageKey, {
            ...currentParams,
            search: searchValue,
          });
        }, 500),
      [stageKey, updateStageParams, currentParams]
    );

    // Sync local search state with current params when dialog opens or params change
    useEffect(() => {
      setLocalSearchValue(currentParams.search || "");
    }, [currentParams.search, isOpen]);

    // Generate table columns based on stage sections and fields
    const columns = useMemo(() => {
      const cols: Array<{
        id: string;
        label: string;
        field?: Field;
        section?: Section;
      }> = [];
      stage.sections.forEach((section: Section) => {
        cols.push({
          id: "title",
          label: section.title.toLowerCase().includes("sku")
            ? "SKU"
            : section.title.toLowerCase().includes("count")
              ? "Count"
              : section.title.toLowerCase().includes("species_name")
                ? "Species"
                : section.title,
        });
        if (section?.subtitle?.toLowerCase().includes("species_name")) {
          cols.push({ id: "subtitle", label: "Species" });
        }
      });

      // Add columns for each field in each section
      stage.sections.forEach((section: Section) => {
        section.fields.forEach((field: Field) => {
          cols.push({
            id: field.id,
            label: field.label,
            field,
            section,
          });
        });
      });

      // Add actions column
      cols.push({ id: "actions", label: "" });

      return cols;
    }, [stage.sections]);

    // Get entry identifier (SKU) based on stage type
    const getEntryIdentifier = (entry: any) => {
      return (
        entry.sku ||
        entry.cooking_sku ||
        entry.packing_sku ||
        entry.soaking_sku ||
        `${entry.id}`
      );
    };

    // Generate title for entry based on section title template
    const getEntryTitle = (entry: any, section: Section) => {
      let title = section.title;
      const entrySku = getEntryIdentifier(entry);
      const range = entry.grading_count || "";
      const [minC, maxC] = range.includes("-") ? range.split("-") : ["", ""];

      title = title
        .replace("{sku}", entrySku)
        .replace("{min_count}-{max_count}", range || "range")
        .replace("{min_count}", minC || "min")
        .replace("{max_count}", maxC || "max");

      return title;
    };

    // Generate subtitle for entry based on section subtitle template
    const getEntrySubtitle = (entry: any, section: Section) => {
      let subtitle = section.subtitle || "";
      subtitle = subtitle.replace(
        "{species_name}",
        entry.species_name || "Species"
      );
      return subtitle;
    };

    // Separate entries: temp entries (show all) and saved entries (limit to 2)
    const tempEntries = entries.filter(
      (entry) => entry.id && entry.id.toString().includes("temp_id")
    );

    const savedEntries = entries.filter(
      (entry) => !entry.id || !entry.id.toString().includes("temp_id")
    );

    const EntryRow = ({
      entry,
      columns,
    }: {
      entry: GradingStage | CookingStage | PackingStage | SoakingStage;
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
              {column.id === "title" ? (
                <div className="text-sm">
                  {stage.sections.map((section, sectionIndex) => (
                    <div
                      key={section.id}
                      className={sectionIndex > 0 ? "mt-1" : ""}
                    >
                      <span className="font-medium text-text">
                        {getEntryTitle(entry, section)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : column.id === "subtitle" ? (
                <div className="text-sm text-muted-foreground">
                  {stage.sections.map((section, sectionIndex) => (
                    <div
                      key={section.id}
                      className={sectionIndex > 0 ? "mt-1" : ""}
                    >
                      {getEntrySubtitle(entry, section)}
                    </div>
                  ))}
                </div>
              ) : column.id === "actions" ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemove(stage.id, entry.id)}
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
                            stage?.id,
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
            <DialogTitle>{stage.label}</DialogTitle>
          </DialogHeader>
          <div className="  overflow-y-auto ">
            <div className=" pb-2 px-6 ">
              <StageMainSection stage={stage} />
              <div className="bg-background-second   mb-2 rounded-lg border border-border">
                {/*Add Serch bar */}
                <div className="flex items-center justify-between px-4 py-3">
                  <p className="text-sm text-text font-medium">{t("Table Entries")}</p>

                  <div className="flex items-center gap-2 border border-border rounded-md px-2 py-1 bg-gray-50">
                    <Input
                      placeholder={t("Search")}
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
                      {entries.length === 0 && (
                        <TableRow className="odd:bg-background even:bg-background-hover">
                          <TableCell colSpan={columns.length}>
                            <div className="text-center py-8 text-muted-foreground">
                              {t("No entries found for this stage.")}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                      {/* Temp entries */}
                      {tempEntries.map((entry, index) => (
                        <EntryRow
                          key={entry.id || `entry-${index}`}
                          entry={entry}
                          columns={columns}
                        />
                      ))}
                      {/* Saved entries */}
                      {savedEntries.map((entry, index) => (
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
                    totalPages={currentParams.page_size || 1}
                    totalCount={currentParams.total_count!}
                    pageSize={currentParams.page_size || 1}
                    hasNextPage={
                      currentParams?.page_size &&
                      currentParams?.page_size < currentParams.total_count!
                        ? true
                        : false
                    }
                    hasPreviousPage={
                      currentParams?.page_size && currentParams?.page_size > 1
                        ? true
                        : false
                    }
                    onPageChange={(page) =>
                      updateStageParams(stageKey, { ...currentParams, page })
                    }
                    onPageSizeChange={(pageSize) =>
                      updateStageParams(stageKey, {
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
                {t("Cancel")}
              </Button>
              <Button
                onClick={() => saveStageThresholds(stage.id)}
                disabled={
                  stageSavingStates[
                    stage.id as keyof typeof stageSavingStates
                  ] ||
                  savingSection === stage.id ||
                  !hasChanges
                }
                variant="default"
                size="sm"
                className="w-full max-w-[120px]"
              >
                {stageSavingStates[
                  stage.id as keyof typeof stageSavingStates
                ] || savingSection === stage.id
                  ? t("Saving") + "..."
                  : t("Save")}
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
