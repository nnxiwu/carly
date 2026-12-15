import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./client";
import { MAINTENANCE_ITEMS_KEY } from "./use-maintenance-items";

export function useDeleteServiceRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ recordId }: { recordId: string }) =>
      apiFetch<void>(`/records/${recordId}`, {
        method: "DELETE",
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: MAINTENANCE_ITEMS_KEY }),
  });
}
