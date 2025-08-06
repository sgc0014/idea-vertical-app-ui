import React, { useState } from 'react';
import SearchComponent from '@/components/ui/search-component';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table/table';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface Column {
  title: string;
  type: string;
}

interface ColumnSelectorProps {
  availableColumns: Column[];
  selectedColumns: Column[];
  onSelectColumn: (columns: Column[]) => void;
  onDeselectColumn: (columns: Column[]) => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  isLoading?: boolean;
}

const ColumnSelector: React.FC<ColumnSelectorProps> = ({
  availableColumns,
  selectedColumns,
  onSelectColumn,
  onDeselectColumn,
  searchValue,
  onSearchChange,
  isLoading = false,
}) => {
  const [checkedAvailableColumns, setCheckedAvailableColumns] = useState<string[]>([]);
  const [checkedSelectedColumns, setCheckedSelectedColumns] = useState<string[]>([]);

  const filteredAvailableColumns = availableColumns.filter(column =>
    column.title.toLowerCase().includes(searchValue.toLowerCase())
  );

  const filteredSelectedColumns = selectedColumns.filter(column =>
    column.title.toLowerCase().includes(searchValue.toLowerCase())
  );

  const handleAvailableColumnCheck = (column: Column, checked: boolean) => {
    setCheckedAvailableColumns(prev => {
      const newChecked = checked
        ? [...prev, column.title]
        : prev.filter(title => title !== column.title);
      return newChecked;
    });
  };

  const handleSelectedColumnCheck = (column: Column, checked: boolean) => {
    setCheckedSelectedColumns(prev => {
      const newChecked = checked
        ? [...prev, column.title]
        : prev.filter(title => title !== column.title);
      return newChecked;
    });
  };

  const handleMoveToSelected = () => {
    const columnsToMove = availableColumns.filter(column =>
      checkedAvailableColumns.includes(column.title)
    );
    onSelectColumn(columnsToMove);
    setCheckedAvailableColumns([]);
  };

  const handleMoveToAvailable = () => {
    const columnsToMove = selectedColumns.filter(column =>
      checkedSelectedColumns.includes(column.title)
    );
    onDeselectColumn(columnsToMove);
    setCheckedSelectedColumns([]);
  };

  const handleSelectAllAvailable = (checked: boolean) => {
    if (checked) {
      setCheckedAvailableColumns(filteredAvailableColumns.map(col => col.title));
    } else {
      setCheckedAvailableColumns([]);
    }
  };

  const handleSelectAllSelected = (checked: boolean) => {
    if (checked) {
      setCheckedSelectedColumns(filteredSelectedColumns.map(col => col.title));
    } else {
      setCheckedSelectedColumns([]);
    }
  };

  const isAllAvailableChecked =
    filteredAvailableColumns.length > 0 &&
    filteredAvailableColumns.every(col => checkedAvailableColumns.includes(col.title));

  const isAllSelectedChecked =
    filteredSelectedColumns.length > 0 &&
    filteredSelectedColumns.every(col => checkedSelectedColumns.includes(col.title));

  return (
    <div className="space-y-6">
      <div className="flex space-x-6">
        {/* Available Columns */}
        <div className="w-1/2">
          <h3 className="text-sm font-semibold mb-2 text-gray-900">
            Select Columns <span className="text-error">*</span>
          </h3>
          <div className="border rounded-lg p-4 bg-background-second">
            <p className="text-sm text-gray-900 font-medium mb-2">Available Columns</p>
            <SearchComponent
              placeholder="Search for column"
              value={searchValue}
              onChange={onSearchChange}
              className="mb-4"
              inputClassName="h-8"
              iconClassName="h-4 w-4"
            />
            <div className="border rounded-md  min-h-10 h-64 overflow-auto">
              <Table>
                <TableHeader className="bg-background">
                  <TableRow className="border-b-0">
                    <TableHead className="text-sm h-10">
                      <div className="flex items-center">
                        <Checkbox
                          className="mr-2"
                          checked={isAllAvailableChecked}
                          onCheckedChange={handleSelectAllAvailable}
                        />
                        Name
                      </div>
                    </TableHead>
                    <TableHead className="text-sm h-10">Type</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell
                        colSpan={2}
                        className="text-center text-sm animate-pulse text-gray-500"
                      >
                        Fetching table columns...
                      </TableCell>
                    </TableRow>
                  ) : filteredAvailableColumns.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="text-center text-sm">
                        No Data
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAvailableColumns.map((column, index) => (
                      <TableRow key={index}>
                        <TableCell className="flex items-center text-sm dark:text-white">
                          <Checkbox
                            className="mr-2"
                            checked={checkedAvailableColumns.includes(column.title)}
                            onCheckedChange={checked =>
                              handleAvailableColumnCheck(column, checked as boolean)
                            }
                          />
                          {column.title}
                        </TableCell>
                        <TableCell className="text-sm dark:text-white">{column.type}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col justify-center space-y-4">
          <Button
            className="w-8 h-8 p-2 dark:bg-background-second bg-white"
            variant="outline"
            size="icon_small"
            onClick={handleMoveToSelected}
            disabled={checkedAvailableColumns.length === 0}
          >
            <ArrowRight />
          </Button>
          <Button
            className="w-8 h-8 p-2 dark:bg-background-second bg-white"
            variant="outline"
            size="icon_small"
            onClick={handleMoveToAvailable}
            disabled={checkedSelectedColumns.length === 0}
          >
            <ArrowLeft />
          </Button>
        </div>

        {/* Selected Columns */}
        <div className="w-1/2 border mt-8 rounded-lg p-4 bg-background-second">
          <p className="text-sm text-gray-900 font-medium mb-2">Selected Columns</p>
          <SearchComponent
            placeholder="Search for column"
            value={searchValue}
            onChange={onSearchChange}
            className="mb-4"
            inputClassName="pl-10 pr-3 h-8 py-2"
            iconClassName="h-4 w-4"
          />
          <div className="border rounded-md  min-h-14 h-64 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-background">
                  <TableHead className="text-sm h-10">
                    <div className="flex items-center">
                      <Checkbox
                        className="mr-2"
                        checked={isAllSelectedChecked}
                        onCheckedChange={handleSelectAllSelected}
                      />
                      Name
                    </div>
                  </TableHead>
                  <TableHead className="text-sm h-10">Type</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSelectedColumns.map((column, index) => (
                  <TableRow key={index}>
                    <TableCell className="flex items-center text-sm dark:text-white">
                      <Checkbox
                        className="mr-2"
                        checked={checkedSelectedColumns.includes(column.title)}
                        onCheckedChange={checked =>
                          handleSelectedColumnCheck(column, checked as boolean)
                        }
                      />
                      {column.title}
                    </TableCell>
                    <TableCell className="text-sm dark:text-white">{column.type}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ColumnSelector;
