import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { ENDPOINTS } from '../api/endpoints';
import { RoleDashboardData, DashboardTask } from '../api/types';
import { useAuth } from '../auth/authContext';

export function useWorkspaceDashboard() {
  const { activeRole } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['workspace', 'dashboard', activeRole];

  const query = useQuery<RoleDashboardData, Error>({
    queryKey,
    queryFn: async () => {
      const res = await apiClient.get<RoleDashboardData>(ENDPOINTS.WORKSPACE_DASHBOARD);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to load workspace dashboard');
      }
      return res.data;
    },
    staleTime: 60 * 1000, // 1 minute
  });

  const taskMutation = useMutation({
    mutationFn: async ({ taskId, completed }: { taskId: string; completed: boolean }) => {
      const res = await apiClient.patch<{ id: string; completed: boolean }>(
        ENDPOINTS.WORKSPACE_TASKS(taskId),
        { completed }
      );
      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to update task state');
      }
      return res.data;
    },
    onMutate: async ({ taskId, completed }) => {
      await queryClient.cancelQueries({ queryKey });
      const previousData = queryClient.getQueryData<RoleDashboardData>(queryKey);

      if (previousData) {
        const updateTaskArray = (tasks?: DashboardTask[]) =>
          tasks?.map((t) => (t.id === taskId ? { ...t, completed } : t));

        queryClient.setQueryData<RoleDashboardData>(queryKey, {
          ...previousData,
          tasks: updateTaskArray(previousData.tasks),
          dailyTasks: updateTaskArray(previousData.dailyTasks),
          pendingResearchTasks: updateTaskArray(previousData.pendingResearchTasks),
        });
      }

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(queryKey, context.previousData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  return {
    dashboard: query.data,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    error: query.error,
    refetch: query.refetch,
    toggleTask: (taskId: string, completed: boolean) =>
      taskMutation.mutateAsync({ taskId, completed }),
  };
}
