import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./client";
import { MAINTENANCE_ITEMS_KEY } from "./use-maintenance-items";

export function useDeleteServiceRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serviceRecordId }: { serviceRecordId: string }) =>
      apiFetch<void>(`/service-records/${serviceRecordId}`, {
        method: "DELETE",
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: MAINTENANCE_ITEMS_KEY }),
  });
}
