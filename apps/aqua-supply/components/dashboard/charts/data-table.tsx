import React, { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';

// Types for data table
export interface DataTableColumn {
  key: string;
  title: string;
  type?: 'text' | 'number' | 'percentage' | 'status' | 'badge' | 'date';
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render?: (value: any, row: any, index: number) => React.ReactNode;
  colorMapping?: {
    [key: string]: string;
  };
  badgeConfig?: {
    positiveColor?: string;
    negativeColor?: string;
    neutralColor?: string;
    threshold?: number;
    showPercentage?: boolean;
    badgeStyle?: 'pill' | 'rounded' | 'square';
    textColor?: string;
    backgroundColor?: string;
  };
  // Dynamic styling options
  style?: {
    backgroundColor?: string;
    textColor?: string;
    fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
    fontSize?: string;
    padding?: string;
    borderRadius?: string;
    borderColor?: string;
    borderWidth?: string;
  };
  // Conditional styling based on value
  conditionalStyle?: {
    conditions: Array<{
      operator:
        | 'equals'
        | 'notEquals'
        | 'greaterThan'
        | 'lessThan'
        | 'contains'
        | 'startsWith'
        | 'endsWith';
      value: any;
      style: {
        backgroundColor?: string;
        textColor?: string;
        fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
        fontSize?: string;
      };
    }>;
  };
}

export interface DataTableConfig {
  title?: string;
  subtitle?: string;
  columns: DataTableColumn[];
  data: any[];
  sortable?: boolean;
  filterable?: boolean;
  pagination?: {
    enabled: boolean;
    pageSize?: number;
    pageSizeOptions?: number[];
  };
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  className?: string;
  style?: React.CSSProperties;
  onRowClick?: (row: any, index: number) => void;
  onSort?: (column: string, direction: 'asc' | 'desc') => void;
  onFilter?: (filters: any) => void;
  // Table-level styling
  tableStyle?: {
    headerStyle?: {
      backgroundColor?: string;
      textColor?: string;
      fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
      fontSize?: string;
    };
    rowStyle?: {
      backgroundColor?: string;
      hoverBackgroundColor?: string;
      borderColor?: string;
    };
  };
}

export interface DataTableProps {
  config: DataTableConfig;
  className?: string;
  style?: React.CSSProperties;
}

// Status badge component
const StatusBadge: React.FC<{
  value: string | number;
  config?: DataTableColumn['badgeConfig'];
  colorMapping?: DataTableColumn['colorMapping'];
  showPercentage?: boolean;
}> = ({ value, config, colorMapping, showPercentage = true }) => {
  const getBadgeColor = () => {
    if (colorMapping && typeof value === 'string') {
      return colorMapping[value] || 'bg-gray-100 text-gray-800';
    }

    if (config && typeof value === 'number') {
      const {
        positiveColor = 'bg-red-500 text-white',
        negativeColor = 'bg-orange-500 text-white',
        neutralColor = 'bg-gray-100 text-gray-800',
        threshold = 15,
      } = config;

      // For yield deviation: red for high values (>15), orange for medium (10-15)
      if (value > threshold) return positiveColor;
      if (value >= 10) return negativeColor;
      return neutralColor;
    }

    return 'bg-gray-100 text-gray-800';
  };

  const getBadgeStyle = () => {
    const style = config?.badgeStyle || 'pill';
    switch (style) {
      case 'pill':
        return 'rounded-full';
      case 'rounded':
        return 'rounded-md';
      case 'square':
        return 'rounded-none';
      default:
        return 'rounded-full';
    }
  };

  const formatValue = () => {
    if (typeof value === 'number') {
      const prefix = value > 0 ? '+' : '';
      const shouldShowPercentage =
        config?.showPercentage !== undefined ? config.showPercentage : showPercentage;
      const suffix = shouldShowPercentage ? '%' : '';
      return `${prefix}${value}${suffix}`;
    }
    return value;
  };

  // Always use Tailwind classes for consistent styling
  const badgeClassName = cn(
    'inline-flex items-center px-2 py-1 text-xs font-medium',
    getBadgeStyle(),
    getBadgeColor()
  );

  return <span className={badgeClassName}>{formatValue()}</span>;
};

// Sortable header component
const SortableHeader: React.FC<{
  column: DataTableColumn;
  currentSort?: { column: string; direction: 'asc' | 'desc' };
  onSort?: (column: string, direction: 'asc' | 'desc') => void;
}> = ({ column, currentSort, onSort }) => {
  const isSorted = currentSort?.column === column.key;
  const sortDirection = isSorted ? currentSort.direction : null;

  const handleSort = () => {
    if (!column.sortable || !onSort) return;

    const newDirection = isSorted && sortDirection === 'asc' ? 'desc' : 'asc';
    onSort(column.key, newDirection);
  };

  return (
    <button
      onClick={handleSort}
      disabled={!column.sortable}
      className={cn(
        'flex items-center gap-1 text-xs font-medium text-gray-500 uppercase tracking-wider',
        column.sortable && 'hover:text-gray-700 cursor-pointer',
        !column.sortable && 'cursor-default'
      )}
    >
      {column.title}
      {column.sortable && (
        <div className="flex flex-col">
          <svg
            className={cn('w-3 h-3', sortDirection === 'asc' ? 'text-blue-600' : 'text-gray-400')}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          <svg
            className={cn(
              'w-3 h-3 -mt-1',
              sortDirection === 'desc' ? 'text-blue-600' : 'text-gray-400'
            )}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </div>
      )}
    </button>
  );
};

// Cell renderer component
const TableCell: React.FC<{
  column: DataTableColumn;
  value: any;
  row: any;
  index: number;
}> = ({ column, value, row, index }) => {
  // Helper function to evaluate conditional styles
  const getConditionalStyle = (value: any, conditionalStyle?: any) => {
    if (!conditionalStyle?.conditions) return {};

    for (const condition of conditionalStyle.conditions) {
      let matches = false;

      switch (condition.operator) {
        case 'equals':
          matches = value === condition.value;
          break;
        case 'notEquals':
          matches = value !== condition.value;
          break;
        case 'greaterThan':
          matches = typeof value === 'number' && value > condition.value;
          break;
        case 'lessThan':
          matches = typeof value === 'number' && value < condition.value;
          break;
        case 'contains':
          matches = typeof value === 'string' && value.includes(condition.value);
          break;
        case 'startsWith':
          matches = typeof value === 'string' && value.startsWith(condition.value);
          break;
        case 'endsWith':
          matches = typeof value === 'string' && value.endsWith(condition.value);
          break;
      }

      if (matches) {
        return condition.style;
      }
    }

    return {};
  };

  const cellContent = () => {
    // Custom render function
    if (column.render) {
      return column.render(value, row, index);
    }

    // Type-based rendering
    switch (column.type) {
      case 'percentage':
        return (
          <span
            className={cn(
              'font-medium',
              typeof value === 'number' && value < 0
                ? 'text-red-600'
                : typeof value === 'number' && value > 0
                ? 'text-green-600'
                : 'text-gray-900'
            )}
          >
            {typeof value === 'number' ? `${value > 0 ? '+' : ''}${value}%` : value}
          </span>
        );

      case 'badge':
        return (
          <StatusBadge
            value={value}
            config={column.badgeConfig}
            colorMapping={column.colorMapping}
            showPercentage={column.badgeConfig?.showPercentage}
          />
        );

      case 'status':
        return (
          <span
            className={cn(
              'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
              column.colorMapping?.[value] || 'bg-gray-100 text-gray-800'
            )}
          >
            {value}
          </span>
        );

      case 'number':
        return (
          <span className="font-mono text-sm">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </span>
        );

      case 'date':
        return (
          <span className="text-sm text-gray-600">
            {value ? new Date(value).toLocaleDateString() : '-'}
          </span>
        );

      default:
        return <span className="text-sm">{value || '-'}</span>;
    }
  };

  // Get dynamic styles
  const dynamicStyle = {
    ...column.style,
    ...getConditionalStyle(value, column.conditionalStyle),
  };

  // Convert style properties to CSS
  const cellStyle = {
    width: column.width,
    backgroundColor: dynamicStyle.backgroundColor,
    color: dynamicStyle.textColor,
    fontSize: dynamicStyle.fontSize,
    padding: dynamicStyle.padding,
    borderRadius: dynamicStyle.borderRadius,
    borderColor: dynamicStyle.borderColor,
    borderWidth: dynamicStyle.borderWidth,
  };

  // Get font weight class
  const fontWeightClass = dynamicStyle.fontWeight ? `font-${dynamicStyle.fontWeight}` : '';

  return (
    <td
      className={cn(
        'px-3 py-2 whitespace-nowrap text-sm',
        column.align === 'center' && 'text-center',
        column.align === 'right' && 'text-right',
        column.align === 'left' && 'text-left',
        fontWeightClass
      )}
      style={{
        ...cellStyle,
        textAlign: column.align || 'left',
      }}
    >
      {cellContent()}
    </td>
  );
};

export const DataTable: React.FC<DataTableProps> = ({ config, className, style }) => {
  const [sortConfig, setSortConfig] = useState<{
    column: string;
    direction: 'asc' | 'desc';
  } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(config.pagination?.pageSize || 10);

  // Sort data
  const sortedData = useMemo(() => {
    if (!sortConfig) return config.data;

    return [...config.data].sort((a, b) => {
      const aValue = a[sortConfig.column];
      const bValue = b[sortConfig.column];

      if (aValue === bValue) return 0;

      const comparison = aValue < bValue ? -1 : 1;
      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
  }, [config.data, sortConfig]);

  // Paginate data
  const paginatedData = useMemo(() => {
    if (!config.pagination?.enabled) return sortedData;

    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return sortedData.slice(startIndex, endIndex);
  }, [sortedData, currentPage, pageSize, config.pagination?.enabled]);

  const totalPages = Math.ceil(sortedData.length / pageSize);

  const handleSort = (column: string, direction: 'asc' | 'desc') => {
    setSortConfig({ column, direction });
    config.onSort?.(column, direction);
  };

  const handleRowClick = (row: any, index: number) => {
    config.onRowClick?.(row, index);
  };

  if (config.loading) {
    return (
      <div
        className={cn('rounded-lg overflow-hidden border border-gray-200', className)}
        style={style}
      >
        <div className="px-4 py-3 border-b border-gray-200">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
        <div className="p-4">
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (config.error) {
    return (
      <div
        className={cn('rounded-lg overflow-hidden border border-gray-200 p-4', className)}
        style={style}
      >
        <div className="text-center text-red-600">
          <svg
            className="w-8 h-8 mx-auto mb-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
          <p className="text-sm">{config.error}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn('rounded-lg overflow-hidden border border-gray-200 shadow-sm', className)}
      style={style}
    >
      {/* Header */}
      {(config.title || config.subtitle) && (
        <div className="px-4 py-3 border-b border-gray-200 bg-white">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            {config.title && (
              <h3 className="text-lg font-semibold text-gray-900">{config.title}</h3>
            )}
          </div>
          {config.subtitle && <p className="text-sm text-gray-500 mt-1">{config.subtitle}</p>}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto bg-white">
        <table className="min-w-full divide-y divide-gray-200">
          <thead
            className="bg-gray-50"
            style={{
              backgroundColor: config.tableStyle?.headerStyle?.backgroundColor,
            }}
          >
            <tr>
              {config.columns.map(column => (
                <th
                  key={column.key}
                  className="px-3 py-2"
                  style={{
                    color: config.tableStyle?.headerStyle?.textColor,
                    fontSize: config.tableStyle?.headerStyle?.fontSize,
                    fontWeight: config.tableStyle?.headerStyle?.fontWeight,
                    textAlign: column.align || 'left',
                  }}
                >
                  {column.sortable ? (
                    <SortableHeader
                      column={column}
                      currentSort={sortConfig || undefined}
                      onSort={handleSort}
                    />
                  ) : (
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {column.title}
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody
            className="bg-white divide-y divide-gray-200"
            style={{
              backgroundColor: config.tableStyle?.rowStyle?.backgroundColor,
            }}
          >
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={config.columns.length} className="px-4 py-8 text-center text-gray-500">
                  {config.emptyMessage || 'No data available'}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, index) => (
                <tr
                  key={index}
                  className={cn('transition-colors', config.onRowClick && 'cursor-pointer')}
                  style={{
                    backgroundColor: config.tableStyle?.rowStyle?.backgroundColor,
                    borderColor: config.tableStyle?.rowStyle?.borderColor,
                  }}
                  onMouseEnter={e => {
                    if (config.tableStyle?.rowStyle?.hoverBackgroundColor) {
                      e.currentTarget.style.backgroundColor =
                        config.tableStyle.rowStyle.hoverBackgroundColor;
                    }
                  }}
                  onMouseLeave={e => {
                    if (config.tableStyle?.rowStyle?.backgroundColor) {
                      e.currentTarget.style.backgroundColor =
                        config.tableStyle.rowStyle.backgroundColor;
                    }
                  }}
                  onClick={() => handleRowClick(row, index)}
                >
                  {config.columns.map(column => (
                    <TableCell
                      key={column.key}
                      column={column}
                      value={row[column.key]}
                      row={row}
                      index={index}
                    />
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {config.pagination?.enabled && totalPages > 1 && (
        <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-700">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, sortedData.length)} of {sortedData.length} results
            </span>
            {config.pagination.pageSizeOptions && (
              <select
                value={pageSize}
                onChange={e => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="text-sm border border-gray-300 rounded px-2 py-1"
              >
                {config.pagination.pageSizeOptions.map(size => (
                  <option key={size} value={size}>
                    {size} per page
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-sm border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Previous
            </button>

            <div className="flex items-center space-x-1">
              {[...Array(totalPages)].map((_, i) => {
                const page = i + 1;
                const isCurrent = page === currentPage;
                const isNearCurrent = Math.abs(page - currentPage) <= 1;
                const isFirst = page === 1;
                const isLast = page === totalPages;

                if (isCurrent || isNearCurrent || isFirst || isLast) {
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={cn(
                        'px-3 py-1 text-sm border rounded',
                        isCurrent
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-gray-300 hover:bg-gray-50'
                      )}
                    >
                      {page}
                    </button>
                  );
                } else if (page === currentPage - 2 || page === currentPage + 2) {
                  return (
                    <span key={page} className="px-2 text-gray-500">
                      ...
                    </span>
                  );
                }
                return null;
              })}
            </div>

            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-sm border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataTable;
