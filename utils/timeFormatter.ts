// utils/timeFormatter.ts

/**
 * Mengubah durasi menit ke format jam dan menit.
 * Contoh: 125 -> "2 jam 5 menit"
 */
export function formatDuration(minutes: number): string {
  if (!minutes || isNaN(minutes)) return "-";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) return `${hours} jam ${mins} menit`;
  if (hours > 0) return `${hours} jam`;
  return `${mins} menit`;
}

/**
 * Format tanggal ke bentuk "10 November 2025"
 */
export function formatDate(dateString: string): string {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Format waktu ke bentuk "14:30" (24 jam)
 */
export function formatTime(dateString: string): string {
  if (!dateString) return "-";
  const date = new Date(dateString);
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * (Opsional) Format waktu ke 12 jam, contoh: 14:30 -> 2:30 PM
 */
export function formatTo12Hour(time: string): string {
  if (!time) return "";
  const [hour, minute] = time.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  const adjustedHour = hour % 12 || 12;
  return `${adjustedHour}:${minute.toString().padStart(2, "0")} ${period}`;
}
