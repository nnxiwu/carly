import {
  max,
  parseISO,
  addMonths,
  format,
  differenceInCalendarDays,
} from "date-fns";
import { type MaintenanceItem, type Status } from "./types";

export const DUE_SOON_DAYS = 30;

export function getLastDone(maintenanceItem: MaintenanceItem): string | null {
  const serviceRecords = maintenanceItem.history;
  const dates = serviceRecords.map((serviceRecord) => serviceRecord.date);
  if (dates.length !== 0) {
    const parsedDates = dates.map((d) => parseISO(d));
    return format(max(parsedDates), "yyyy-MM-dd");
  }
  return null;
}

export function getDueDate(maintenanceItem: MaintenanceItem): string | null {
  if (maintenanceItem.interval.type === "none") return null;

  const lastDoneDate = getLastDone(maintenanceItem);
  if (!lastDoneDate) return null;

  const monthInterval = maintenanceItem.interval.value;
  const parsedDueDate = parseISO(lastDoneDate);
  const dueDate = addMonths(parsedDueDate, monthInterval);
  return format(dueDate, "yyyy-MM-dd");
}

export function getStatus(
  maintenanceItem: MaintenanceItem,
  today: string,
): Status | null {
  if (maintenanceItem.interval.type === "none") return null;
  const dueDate = getDueDate(maintenanceItem);
  if (!dueDate) return "unknown";
  const parsedDueDate = parseISO(dueDate);
  const parsedToday = parseISO(today);
  const daysUntilDue = differenceInCalendarDays(parsedDueDate, parsedToday);

  switch (true) {
    case daysUntilDue < 0:
      return "overdue";
    case daysUntilDue <= DUE_SOON_DAYS:
      return "due-soon";
    default:
      return "ok";
  }
}
