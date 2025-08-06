import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import SearchComponent from "@/components/ui/search-component";
import { cn } from "@/lib/utils";
import { Check, CheckIcon, File, Folder } from "lucide-react";
import { Inter } from "next/font/google";
import Image from "next/image";
import { useEffect, useState } from "react";

const inter = Inter({ subsets: ["latin"] });

interface DriveInputProps {
  open: boolean;
  onClose: () => void;
}

type DriveProvider = "google" | "box" | "dropbox" | "onedrive";

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  iconLink?: string;
  webViewLink?: string;
  modifiedTime?: string;
  size?: string;
  parents?: string[];
}

interface DriveFolder {
  id: string;
  name: string;
  files: DriveFile[];
}

type Step = "select" | "auth" | "browse";

const providers = [
  {
    id: "google",
    name: "Google Drive",
    icon: "/images/drives/googleDrive.svg",
    authIcon: "/google.svg"
  },
  {
    id: "box",
    name: "Box",
    icon: "/images/drives/boxDrive.svg",
    authIcon: "/images/drives/boxDrive.svg"
  },
  {
    id: "dropbox",
    name: "Dropbox",
    icon: "/images/drives/dropboxDrive.svg",
    authIcon: "/images/drives/dropboxDrive.svg"
  },
  {
    id: "onedrive",
    name: "One Drive",
    icon: "/images/drives/oneDrive.svg",
    authIcon: "/images/drives/oneDrive.svg"
  }
];

const mockFileSystem: Record<string, DriveFolder> = {
  root: {
    id: "root",
    name: "Google Drive",
    files: [
      {
        id: "folder1",
        name: "Shimona Investment",
        mimeType: "application/vnd.google-apps.folder",
        modifiedTime: "2024-03-10T10:00:00.000Z",
        parents: ["root"]
      },
      {
        id: "folder2",
        name: "Project Docs",
        mimeType: "application/vnd.google-apps.folder",
        modifiedTime: "2024-03-09T15:30:00.000Z",
        parents: ["root"]
      },
      {
        id: "file1",
        name: "Financial Report.pdf",
        mimeType: "application/pdf",
        modifiedTime: "2024-03-08T09:15:00.000Z",
        size: "2.5 MB",
        parents: ["root"]
      }
    ]
  },
  folder1: {
    id: "folder1",
    name: "Shimona Investment",
    files: [
      {
        id: "file2",
        name: "Investment Strategy.pdf",
        mimeType: "application/pdf",
        modifiedTime: "2024-03-07T14:20:00.000Z",
        size: "1.8 MB",
        parents: ["folder1"]
      },
      {
        id: "folder3",
        name: "Research Documents",
        mimeType: "application/vnd.google-apps.folder",
        modifiedTime: "2024-03-06T11:45:00.000Z",
        parents: ["folder1"]
      }
    ]
  },
  folder3: {
    id: "folder3",
    name: "Research Documents",
    files: [
      {
        id: "file3",
        name: "Market Analysis.pdf",
        mimeType: "application/pdf",
        modifiedTime: "2024-03-05T16:30:00.000Z",
        size: "3.2 MB",
        parents: ["folder3"]
      }
    ]
  }
};

export function DriveInput({ open, onClose }: DriveInputProps) {
  const [currentStep, setCurrentStep] = useState<Step>("select");
  const [selectedProvider, setSelectedProvider] = useState<DriveProvider | null>(null);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentFolderId, setCurrentFolderId] = useState("root");
  const [pathHistory, setPathHistory] = useState<DriveFolder[]>([mockFileSystem.root]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);

  useEffect(() => {
    if (!open) {
      setSelectedFiles([]);
      setCurrentStep("select");
      setSelectedProvider(null);
      setFiles([]);
      setIsAuthenticated(false);
      setSearchQuery("");
    }
  }, [open]);

  const handleProviderSelect = (provider: DriveProvider) => {
    setSelectedProvider(provider);
    setCurrentStep("auth");
    if (isAuthenticated) {
      setCurrentStep("browse");
    }
  };

  const handleSignIn = () => {
    setTimeout(() => {
      setIsAuthenticated(true);
      setFiles(mockFileSystem.root.files);
      setCurrentStep("browse");
    }, 1000);
  };

  const getHeaderContent = () => {
    const provider = providers.find((p) => p.id === selectedProvider);

    switch (currentStep) {
      case "select":
        return {
          title: "Add Google Drive, Box, Dropbox, One Drive",
          description: "Drop or add files",
          icon: <File className="h-4 w-4" />
        };
      case "auth":
        return {
          title: `Import from ${provider?.name}`,
          description: `Please authenticate with ${provider?.name} to add files` || "Import files from drive",
          icon: <Image src={provider?.icon || ""} alt="" width={16} height={16} />
        };
      case "browse":
        return {
          title: `Import from ${provider?.name}`,
          description: "",
          icon: <Image src={provider?.icon || ""} alt="" width={16} height={16} />
        };
    }
  };

  const navigateToFolder = (folderId: string) => {
    const folder = mockFileSystem[folderId];
    if (folder) {
      setCurrentFolderId(folderId);
      setPathHistory((prev) => [...prev, folder]);
    }
  };

  // const navigateBack = () => {
  //   if (pathHistory.length > 1) {
  //     const newPath = [...pathHistory];
  //     newPath.pop();
  //     setPathHistory(newPath);
  //     setCurrentFolderId(newPath[newPath.length - 1].id);
  //   }
  // };

  const renderContent = () => {
    switch (currentStep) {
      case "select":
        return (
          <div className="flex flex-row gap-2">
            {providers.map((provider) => (
              <Button
                key={provider.id}
                size="default"
                className="w-[164px] h-[40px] gap-[10px] rounded-[6px] px-4 py-2 bg-gray-100 cursor-pointer hover:bg-gray-200 text-text flex items-center justify-center"
                onClick={() => handleProviderSelect(provider.id as DriveProvider)}
              >
                <Image src={provider.icon} alt={provider.name} width={20} height={20} />
                <span className="text-sm font-medium">{provider.name}</span>
              </Button>
            ))}
          </div>
        );

      case "auth":
        return (
          <div className="flex flex-col items-center justify-center py-8">
            <div className="text-center space-y-4">
              <Image
                src={providers.find((p) => p.id === selectedProvider)?.icon || ""}
                alt={`${selectedProvider} logo`}
                width={48}
                height={48}
                className="mx-auto"
              />
              <h3 className="text-lg font-medium">{providers.find((p) => p.id === selectedProvider)?.name}</h3>
            </div>
            <Button className="mt-4 w-full flex items-center justify-center gap-2 h-12" onClick={handleSignIn}>
              <Image src={providers.find((p) => p.id === selectedProvider)?.authIcon || ""} alt="" width={20} height={20} />
              <span>Sign in with {providers.find((p) => p.id === selectedProvider)?.name}</span>
            </Button>
          </div>
        );

      case "browse":
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Image src={providers.find((p) => p.id === selectedProvider)?.icon || ""} alt="" width={16} height={16} />
                {pathHistory.map((folder, index) => (
                  <div key={folder.id} className="flex items-center">
                    {index > 0 && <span className="mx-1 text-gray-400">/</span>}
                    <span
                      className={cn("hover:text-gray-700 cursor-pointer", index === pathHistory.length - 1 && "text-gray-700 font-medium")}
                      onClick={() => {
                        if (index < pathHistory.length - 1) {
                          setPathHistory((prev) => prev.slice(0, index + 1));
                          setCurrentFolderId(folder.id);
                        }
                      }}
                    >
                      {folder.name}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-text">shimona@gmail.com</span>
                <div className="text-sm text-text hover:text-gray-900 underline cursor-pointer" onClick={() => {}}>
                  Logout
                </div>
              </div>
            </div>

            <SearchComponent
              placeholder="Search for files"
              value={searchQuery}
              onChange={setSearchQuery}
              className="w-full"
              inputClassName="h-7 py-1 text-sm"
              iconClassName="h-4 w-4"
            />

            <div className="min-h-[300px]">
              <div>
                {mockFileSystem[currentFolderId].files
                  .filter((file) => file.name.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((file) => (
                    <div
                      key={file.id}
                      className={cn(
                        "flex items-center h-16 cursor-pointer border-b border-gray-200 hover:bg-gray-50",
                        "font-inter text-sm font-normal leading-5",
                        selectedFiles.includes(file.id) && ["bg-[#3541ED33]", "border-l-2 border-l-[#5660F0]"]
                      )}
                      onClick={() => {
                        if (file.mimeType === "application/vnd.google-apps.folder") {
                          navigateToFolder(file.id);
                        } else {
                          setSelectedFiles((prev) => (prev.includes(file.id) ? prev.filter((id) => id !== file.id) : [...prev, file.id]));
                        }
                      }}
                    >
                      <div className="w-[40px] flex justify-center mr-3">
                        {selectedFiles.includes(file.id) && (
                          <div className="w-4 h-4 rounded-sm bg-[#3541ED] flex items-center justify-center">
                            <Check className="h-3 w-3 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-1">
                        {file.mimeType.includes("folder") ? <Folder className="h-4 w-4 text-text" /> : <File className="h-4 w-4 text-text" />}
                        <span className="truncate text-text">{file.name}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        );
    }
  };

  const headerContent = getHeaderContent();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className={cn("sm:max-w-[680px] flex flex-col rounded-[12px] p-4 border", inter.className)}>
        <DialogHeader className="space-y-3">
          <div className="flex items-center gap-2">
            <File className="h-6 w-4" />
            <DialogTitle className="text-text">{headerContent.title}</DialogTitle>
          </div>
          {headerContent.description && <p className="text-sm text-gray-500">{headerContent.description}</p>}
        </DialogHeader>

        <div className="flex-1 space-y-3">{renderContent()}</div>

        <div className="flex justify-between gap-2 pt-2 w-full items-center">
          <div className="flex gap-2 items-center ml-4">
            {selectedFiles.length > 0 && currentStep === "browse" && (
              <>
                <CheckIcon className="h-4 w-4 text-primary" />
                <div className="text-sm text-primary">{selectedFiles.length > 0 && `${selectedFiles.length} Selected`}</div>
              </>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              className="bg-transparent hover:bg-gray-100 text-text"
              onClick={() => {
                if (currentStep === "select" || currentStep === "browse") {
                  onClose();
                  setSelectedProvider(null);
                } else {
                  setCurrentStep("select");
                }
              }}
            >
              {currentStep === "select" || currentStep === "browse" ? "Cancel" : "Back"}
            </Button>
            {currentStep === "browse" && (
              <Button
                disabled={!files.length || selectedFiles.length === 0}
                onClick={() => {
                  onClose();
                }}
              >
                Save
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
