import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { PlusIcon, Settings, TriangleAlert, X } from 'lucide-react';
import { SidePanel } from '@/components/ui/side-panel';
import { PathForm } from './path-form';
import { useAutomation } from '@/contexts/automation-context';
import { useTheme } from 'next-themes';
import Image from 'next/image';

interface ConditionalRouterProps {
  property: any;
  onChange: (values: any[], isValid: boolean) => void;
  initialPaths?: any[];
}

interface Path {
  id: string;
  name: string;
  input_edge_id: string;
  conditions: any;
  isValid?: boolean;
}

export function ConditionalRouter({ property, onChange, initialPaths }: ConditionalRouterProps) {
  const { selectedNode } = useAutomation();
  const { theme } = useTheme();

  // Initialize paths state with initialPaths if provided
  const [paths, setPaths] = useState<Path[]>(() => {
    // If initialPaths is provided, use them
    if (initialPaths && initialPaths.length > 0) {
      return initialPaths.map(path => ({
        ...path,
        isValid: true, // Assume paths from saved config are valid
      }));
    }

    // Otherwise use default paths
    const defaultPaths: Path[] = [
      {
        id: `path-1-${selectedNode?.component_id?.value}`,
        name: 'Path A',
        input_edge_id: `edge-${Date.now()}-1`,
        conditions: {},
        isValid: false,
      },
      {
        id: `path-2-${selectedNode?.component_id?.value}`,
        name: 'Path B',
        input_edge_id: `edge-${Date.now()}-2`,
        conditions: {},
        isValid: false,
      },
    ];
    return defaultPaths;
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedPath, setSelectedPath] = useState<Path | null>(null);
  const previousPathsRef = useRef<Path[]>([]);
  const initialSetupDone = useRef(false);

  // Reset paths when node changes (but respect initialPaths)
  useEffect(() => {
    // If we've already processed initialPaths, don't override again
    if (initialPaths && initialPaths.length > 0 && !initialSetupDone.current) {
      const pathsWithValidity = initialPaths.map(path => ({
        ...path,
        isValid: true, // Assume paths from saved config are valid
      }));
      previousPathsRef.current = pathsWithValidity;
      setPaths(pathsWithValidity);
      initialSetupDone.current = true;
      return;
    }

    // Only reset when node changes and we don't have initial paths
    if (!initialPaths || initialPaths.length === 0) {
      const defaultPaths = [
        {
          id: `path-1-${selectedNode?.component_id?.value}`,
          name: 'Path A',
          input_edge_id: `edge-${Date.now()}-1`,
          conditions: {},
          isValid: false,
        },
        {
          id: `path-2-${selectedNode?.component_id?.value}`,
          name: 'Path B',
          input_edge_id: `edge-${Date.now()}-2`,
          conditions: {},
          isValid: false,
        },
      ];
      previousPathsRef.current = defaultPaths;
      setPaths(defaultPaths);
      setSelectedPath(null);
      setIsFormOpen(false);
    }
  }, [selectedNode?.component_id?.value, initialPaths]);

  const validatePath = useCallback(
    (path: Path) => {
      const requiredFields = property.extendable_component_properties
        .filter((prop: any) => prop.is_required && !prop.auto_generated)
        .map((prop: any) => prop.id);

      const hasAllRequiredFields = requiredFields.every((fieldId: string) => {
        if (fieldId === 'input_edge_name') {
          return !!path.name;
        }
        if (fieldId === 'input_edge_id') {
          return !!path.input_edge_id;
        }
        return !!path.conditions[fieldId];
      });

      return hasAllRequiredFields;
    },
    [property.extendable_component_properties]
  );

  const validateAllPaths = useCallback(
    (currentPaths: Path[]) => {
      return currentPaths.map(path => ({
        ...path,
        isValid: validatePath(path),
      }));
    },
    [validatePath]
  );

  const handleAddPath = () => {
    const newPath = {
      id: `path-${paths.length + 1}`,
      name: `Path ${String.fromCharCode(65 + paths.length)}`,
      input_edge_id: `edge-${Date.now()}`,
      conditions: {},
      isValid: false,
    };
    const updatedPaths = [...paths, newPath];
    previousPathsRef.current = updatedPaths;
    setPaths(updatedPaths);
    setSelectedPath(newPath);
    setIsFormOpen(true);
    onChange(updatedPaths, validatePaths(updatedPaths));
  };

  const handleDeletePath = (pathId: string) => {
    const updatedPaths = paths.filter(p => p.id !== pathId);
    previousPathsRef.current = updatedPaths;
    setPaths(updatedPaths);
    onChange(updatedPaths, validatePaths(updatedPaths));
  };

  const handlePathUpdate = (pathId: string, updatedValues: any) => {
    const updatedPaths = paths.map(path =>
      path.id === pathId
        ? {
            ...path,
            ...updatedValues,
            isValid: validatePath({ ...path, ...updatedValues }),
          }
        : path
    );
    previousPathsRef.current = updatedPaths;
    setPaths(updatedPaths);
    onChange(updatedPaths, validatePaths(updatedPaths));
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setSelectedPath(null);
  };

  const validatePaths = useCallback((currentPaths: Path[]) => {
    return currentPaths.every(path => path.isValid);
  }, []);

  useEffect(() => {
    if (paths.length > 0) {
      const pathsHaveChanged =
        paths.length !== previousPathsRef.current.length ||
        JSON.stringify(paths) !== JSON.stringify(previousPathsRef.current);

      if (pathsHaveChanged) {
        const validatedPaths = validateAllPaths(paths);

        const validateDependency = JSON.stringify(validatedPaths) !== JSON.stringify(paths);

        if (validateDependency) {
          previousPathsRef.current = [...validatedPaths];
          setPaths(validatedPaths);
        }

        onChange(validatedPaths, validatePaths(validatedPaths));
      }
    }
  }, [paths, validateAllPaths, onChange, validatePaths]);

  const isLastTwoPaths = paths.length <= 2;

  return (
    <>
      <div className="space-y-4">
        <Button
          type="button"
          variant="default"
          className="bg-gray-100 text-text text-md hover:bg-gray-200"
          onClick={handleAddPath}
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          Add Path
        </Button>

        <div className="space-y-2">
          {paths.map(path => (
            <div
              key={path.id}
              className="flex items-center justify-between p-1.5 text-sm bg-gray-100/20  rounded-md border"
            >
              <div className="flex items-center gap-2">
                <div
                  className={`p-1 rounded-full ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'}`}
                >
                  {selectedNode?.icon && (
                    <Image
                      src="/images/automation/conditionalRouterActive.svg"
                      alt=""
                      width={20}
                      height={20}
                      className={`w-5 h-5 ${theme === 'dark' ? 'text-white' : 'text-black'}`}
                    />
                  )}
                </div>
                <span className="text-text">{path.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {!path.isValid && <TriangleAlert className="w-4 h-4 text-error" />}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setSelectedPath(path);
                    setIsFormOpen(true);
                  }}
                >
                  <div className="text-text">
                    <Settings className="w-4 h-4 text-text" />
                  </div>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeletePath(path.id)}
                  disabled={isLastTwoPaths}
                  className={isLastTwoPaths ? 'opacity-50 cursor-not-allowed' : ''}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <SidePanel
        isOpen={isFormOpen}
        onClose={handleCloseForm}
        position="right"
        width="537px"
        // height="85vh"
        className="bg-background-first"
        hideCloseButton={true}
        showBackdrop={false}
        roundedBorders={false}
      >
        {selectedPath && (
          <PathForm
            path={selectedPath}
            properties={property.extendable_component_properties?.filter(
              (prop: any) => !prop.auto_generated
            )}
            onSave={values => handlePathUpdate(selectedPath.id, values)}
            onClose={handleCloseForm}
          />
        )}
      </SidePanel>
    </>
  );
}
