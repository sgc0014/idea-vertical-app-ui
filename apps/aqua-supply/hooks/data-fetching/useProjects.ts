import { del, get, post, put } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";

export interface Project {
  id: string;
  name: string;
  initial: string;
  created_at?: string;
  updated_at?: string;
}

interface AddProjectData {
  name: string;
}

interface UpdateProjectData {
  name: string;
}

// Get all projects
export const useProjects = (options?: {
  disabled?: boolean;
  currentId?: string;
}) => {
  const { disabled = false } = options || {};

  return useQuery<MainResponse<Project[]>, Error>({
    queryKey: ["projects", options?.currentId],
    queryFn: async () => {
      const response = await get<any>("/project/fetch");

      // Transform the response to match the expected structure
      const projects = (response.data?.projects || []).map((project: any) => ({
        id: project.id,
        name: project.name,
        initial: project.name?.[0]?.toUpperCase() || "?",
        created_at: project.created_at,
        updated_at: project.updated_at,
      }));

      return {
        ...response,
        data: projects,
      } as MainResponse<Project[]>;
    },
    staleTime: 20 * 1000,
    enabled: !disabled,
  });
};

// Add new project
export const useAddProject = () => {
  return useMutation<MainResponse<Project>, Error, AddProjectData>({
    mutationFn: async (data) => {
      const response = await post("/project/create", data);
      return response as MainResponse<Project>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
};

// Update project
export const useUpdateProject = () => {
  return useMutation<
    MainResponse<Project>,
    Error,
    { id: string; data: UpdateProjectData }
  >({
    mutationFn: async ({ id, data }) => {
      const response = await put(`/project/${id}/update`, data);
      return response as MainResponse<Project>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
};

// Delete project
export const useDeleteProject = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: async (id) => {
      const response = await del(`/project/${id}/delete`);
      return response as MainResponse<void>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
};
