import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { MaintenanceItem } from "@carly/domain";

export const MAINTENANCE_ITEMS_KEY = ["maintenance-items"];

export function useMaintenanceItems() {
  return useQuery({
    queryKey: MAINTENANCE_ITEMS_KEY,
    queryFn: () => apiFetch<MaintenanceItem[]>("/maintenance-items"),
  });
}
