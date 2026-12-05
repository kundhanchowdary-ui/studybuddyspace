export type CurriculumCategory = "junior" | "senior" | "college";

export interface StudyPreferences {
  targetExam?: string;
  dailyHours?: number;
  pomodoroPreset?: "classic" | "deep" | "quick";
  soundEnabled?: boolean;
  showLiveStatus?: boolean;
}

export type StudyRoomType = "classroom" | "group";

export type CourseDifficulty = "Beginner" | "Intermediate" | "Advanced";
