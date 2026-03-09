import React from "react";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, MoreVertical, Eye } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { DataSource } from "@/hooks/data-fetching/useDataSources";
import { format } from "date-fns";
import { useRBAC } from "@/contexts/rbac-context";
import { hasPermission } from "@/utils/rbac-utils";

interface DataSourcesTableProps {
  dataSources: DataSource[];
  onEdit: (dataSource: DataSource) => void;
  onDelete: (dataSourceId: string) => void;
}

export default function DataSourcesTable({
  dataSources,
  onEdit,
  onDelete,
}: DataSourcesTableProps) {
  const { roles } = useRBAC();
  const hasUpdateDataSourcePermission = hasPermission(
    roles,
    "data_source",
    "update"
  );
  const hasDeleteDataSourcePermission = hasPermission(
    roles,
    "data_source",
    "delete"
  );
  if (dataSources.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
        <div className="max-w-md mx-auto space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 4v16m8-8H4"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
            No data sources configured
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Get started by adding your first data source. Click &quot;Add New
            Data Source&quot; to begin.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-background rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Data Source Name
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Incremental Load
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Refresh Frequency
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Created At
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-background divide-y divide-gray-200 dark:divide-gray-800">
            {dataSources.map((dataSource) => (
              <tr
                key={dataSource.id}
                className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors duration-150 group"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium dark:text-white text-gray-900 dark:text-gray-100">
                    {dataSource.name}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                    {dataSource.type || "N/A"}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {dataSource.incremental_load ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                      Enabled
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
                      Disabled
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                    {dataSource.refresh_frequency?.data_refresh_frequency ||
                      "N/A"}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {format(
                      dataSource.created_at || "",
                      "MMM d, yyyy h:mm a"
                    ) || ""}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon_small"
                        className={cn(
                          "h-8 w-8  ",
                          "hover:bg-gray-100 dark:hover:bg-gray-800"
                        )}
                      >
                        <span className="sr-only">Open menu</span>
                        <MoreVertical className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuItem
                        onClick={() => onEdit(dataSource)}
                        className="gap-2 cursor-pointer"
                      >
                        {hasUpdateDataSourcePermission ? (
                          <>
                            <Edit className="h-4 w-4" />
                            <span>Edit</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-4 w-4" />
                            <span>View</span>
                          </>
                        )}
                      </DropdownMenuItem>
                      {hasDeleteDataSourcePermission && (
                        <DropdownMenuItem
                          onClick={() => onDelete(dataSource.id)}
                          className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>Delete</span>
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
