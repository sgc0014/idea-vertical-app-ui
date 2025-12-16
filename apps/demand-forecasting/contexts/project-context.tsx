import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useMemo,
} from "react";
import { useProjects, Project } from "@/hooks/data-fetching/useProjects";
import { useRouter } from "next/router";

interface ProjectContextType {
  currentProjectId: string | null;
  setCurrentProjectId: (id: string) => void;
  currentProject: Project | null;
  projects: Project[];
  isLoading: boolean;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = "selected_project_id";

export const ProjectProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const [currentProjectId, setCurrentProjectIdState] = useState<string | null>(
    null
  );

  // Check if we're on an alert-related page
  const isAgentPage = useMemo(() => {
    const pathname = router.pathname || router.asPath;
    return pathname?.includes("/agents") || pathname?.includes("/chat");
  }, [router.pathname, router.asPath]);
  const { data: projectsData, isLoading } = useProjects({
    currentId: currentProjectId ?? "",
    disabled: !isAgentPage,
  });
  const projects = useMemo(
    () => projectsData?.data || [],
    [projectsData?.data]
  );

  // On mount and when projects are loaded, restore selected project from localStorage if valid
  useEffect(() => {
    if (!isLoading && projects.length > 0 && !currentProjectId) {
      const storedId = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (storedId && projects.some((p) => p.id === storedId)) {
        setCurrentProjectIdState(storedId);
      } else {
        setCurrentProjectIdState(projects[0].id);
      }
    }
  }, [isLoading, projects, currentProjectId]);

  // Persist selected project to localStorage whenever it changes
  useEffect(() => {
    if (currentProjectId) {
      localStorage.setItem(LOCAL_STORAGE_KEY, currentProjectId);
    }
  }, [currentProjectId]);

  // Setter that always updates both state and localStorage
  const setCurrentProjectId = (id: string) => {
    setCurrentProjectIdState(id);
    localStorage.setItem(LOCAL_STORAGE_KEY, id);
  };

  const currentProject =
    projects.find((p) => p.id === currentProjectId) || null;

  return (
    <ProjectContext.Provider
      value={{
        currentProjectId,
        setCurrentProjectId,
        currentProject,
        projects,
        isLoading,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProjectContext = () => {
  const ctx = useContext(ProjectContext);
  if (!ctx)
    throw new Error("useProjectContext must be used within a ProjectProvider");
  return ctx;
};
