import type { Note } from "@/api/noteApi";

export type NoteDateSectionTitle =
  | "TODAY"
  | "YESTERDAY"
  | "THIS WEEK"
  | "EARLIER"
  | "NOTES";

export interface NoteSection {
  title: NoteDateSectionTitle;
  notes: Note[];
}

/**
 * Resolves the most recent valid timestamp on a note (`updatedAt` first, then `createdAt`).
 */
export function getNoteDate(note: Note): Date | null {
  const raw = note.updatedAt || note.createdAt;
  if (!raw) return null;

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

/**
 * Groups notes into local-calendar date sections (`TODAY`, `YESTERDAY`, `THIS WEEK`, `EARLIER`),
 * sorted newest-first inside each section and omitting empty sections.
 * Falls back to a single `NOTES` section if no note has a valid timestamp.
 */
export function groupNotesByDate(notes: Note[]): NoteSection[] {
  if (notes.length === 0) return [];

  const hasAnyValidDate = notes.some((note) => getNoteDate(note) !== null);
  if (!hasAnyValidDate) {
    return [{ title: "NOTES", notes }];
  }

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfYesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
  ).getTime();
  const startOfThisWeek = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 6,
  ).getTime();

  const buckets: Record<Exclude<NoteDateSectionTitle, "NOTES">, Note[]> = {
    TODAY: [],
    YESTERDAY: [],
    "THIS WEEK": [],
    EARLIER: [],
  };

  for (const note of notes) {
    const date = getNoteDate(note);
    if (!date) {
      buckets.EARLIER.push(note);
      continue;
    }

    const time = date.getTime();
    if (time >= startOfToday) {
      buckets.TODAY.push(note);
    } else if (time >= startOfYesterday) {
      buckets.YESTERDAY.push(note);
    } else if (time >= startOfThisWeek) {
      buckets["THIS WEEK"].push(note);
    } else {
      buckets.EARLIER.push(note);
    }
  }

  const sortNewestFirst = (a: Note, b: Note) => {
    const timeA = getNoteDate(a)?.getTime() ?? 0;
    const timeB = getNoteDate(b)?.getTime() ?? 0;
    return timeB - timeA;
  };

  const orderedTitles: Exclude<NoteDateSectionTitle, "NOTES">[] = [
    "TODAY",
    "YESTERDAY",
    "THIS WEEK",
    "EARLIER",
  ];

  return orderedTitles
    .filter((title) => buckets[title].length > 0)
    .map((title) => ({
      title,
      notes: [...buckets[title]].sort(sortNewestFirst),
    }));
}

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const FULL_DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Parses an ISO date string into a valid Date, or returns null when missing/invalid.
 */
function parseValidDate(isoDate?: string | null): Date | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

/**
 * Formats a saved timestamp for list cards: `<ShortDay>, <DD> <ShortMonth> <YYYY>`.
 * Returns null when the timestamp is missing or invalid.
 */
export function formatNoteCardDate(isoDate?: string | null): string | null {
  const date = parseValidDate(isoDate);
  if (!date) return null;

  const dayName = SHORT_DAYS[date.getDay()];
  const day = String(date.getDate()).padStart(2, "0");
  const month = SHORT_MONTHS[date.getMonth()];
  const year = date.getFullYear();

  return `${dayName}, ${day} ${month} ${year}`;
}

/**
 * Formats a saved timestamp for the note editor: `<FullDay>, <DD> <ShortMonth> <YYYY> • <h>:<mm> <AM/PM>`.
 * Returns null when the timestamp is missing or invalid.
 */
export function formatNoteDetailTimestamp(
  isoDate?: string | null,
): string | null {
  const date = parseValidDate(isoDate);
  if (!date) return null;

  const dayName = FULL_DAYS[date.getDay()];
  const day = String(date.getDate()).padStart(2, "0");
  const month = SHORT_MONTHS[date.getMonth()];
  const year = date.getFullYear();

  const rawHours = date.getHours();
  const period = rawHours >= 12 ? "PM" : "AM";
  const hours12 = rawHours % 12 === 0 ? 12 : rawHours % 12;
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${dayName}, ${day} ${month} ${year} • ${hours12}:${minutes} ${period}`;
}
