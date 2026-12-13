import { format } from "date-fns";

// Returns the date string in local time
export function toDateString(date: Date): string {
  return format(date, "yyyy-MM-dd");
}
