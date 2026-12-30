export const PROJECT_STATUSES = [
  { value: "live", label: "Éles" },
  { value: "in_progress", label: "Fejlesztés alatt" },
  { value: "planned", label: "Tervezés alatt" },
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number]["value"];

export interface PortfolioProject {
  id: string;
  created_at: string;
  title: string;
  description: string | null;
  tech_stack: string[] | null;
  image_url: string | null;
  live_link: string | null;
  category: string | null;
  status: ProjectStatus;
  is_visible: boolean;
}
