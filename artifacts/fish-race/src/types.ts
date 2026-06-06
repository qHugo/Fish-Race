export type Catch = {
  id: string;
  user_id?: string | null;
  user_name: string;
  fish_species: string;
  weight: number;
  length: number;
  location?: string | null;
  image_url?: string | null;
  created_at: string;
};

export type Tab = "home" | "add" | "leaderboard" | "competitions" | "profile";
