export type IngestionSource =
  | "whatsapp_bot"
  | "share_sheet"
  | "manual_entry"
  | "calendar";

export interface Child {
  id: string;
  name: string;
  dateOfBirth: string;
  careTeam: CareTeamMember[];
}

export interface CareTeamMember {
  id: string;
  name: string;
  role: "parent" | "partner" | "nanny" | "grandparent" | "other";
  phone?: string;
}

export type EventKind =
  | "sleep"
  | "meal"
  | "vocab"
  | "mood"
  | "milestone"
  | "health"
  | "activity"
  | "note";

export interface ChildEvent {
  id: string;
  childId: string;
  kind: EventKind;
  occurredAt: string;
  source: IngestionSource;
  sourceMessageId?: string;
  authorId?: string;
  data: Record<string, unknown>;
  rawText?: string;
}

export interface MorningBrief {
  childId: string;
  forDate: string;
  summary: string;
  developmentalInsight?: string;
  suggestions: string[];
}

export interface TripBrief {
  childId: string;
  tripContext: string;
  leaveBy?: string;
  parentATasks: string[];
  parentBTasks: string[];
  developmentalNote?: string;
}
