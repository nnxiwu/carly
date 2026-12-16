import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./client";
import { MAINTENANCE_ITEMS_KEY } from "./use-maintenance-items";
import { type ServiceRecord } from "@carly/domain";

type LogServiceInput = {
  maintenanceItemId: string;
  date: string;
  notes?: string;
};

export function useLogService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ maintenanceItemId, date, notes }: LogServiceInput) =>
      apiFetch<ServiceRecord>(
        `/maintenance-items/${maintenanceItemId}/service-records`,
        {
          method: "POST",
          body: {
            date,
            notes,
          },
        },
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: MAINTENANCE_ITEMS_KEY }),
  });
}
