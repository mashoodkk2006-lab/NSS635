export interface ImageConfig {
  posX: number; // -50 to 50 percentage offset
  posY: number; // -50 to 50 percentage offset
  scale: number; // 0.6 to 2.5
  cropX: number; // 0 to 100 percentage
  cropY: number; // 0 to 100 percentage
  cropWidth: number; // 10 to 100 percentage
  cropHeight: number; // 10 to 100 percentage
  bgRemoved: boolean;
}

export const DEFAULT_IMAGE_CONFIG: ImageConfig = {
  posX: 0,
  posY: 0,
  scale: 1,
  cropX: 0,
  cropY: 0,
  cropWidth: 100,
  cropHeight: 100,
  bgRemoved: false,
};

export type ExecutiveStatus = "published" | "draft";

export interface Achievement {
  id: string;
  executiveId: string;
  title: string;
  description: string | null;
  dateOrYear: string | null;
  imageUrl: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface Executive {
  id: string;
  slug: string;
  fullName: string;
  designation: string;
  collegeName: string;
  department: string;
  semester: string | null;
  flagshipName: string | null;
  flagshipLogoUrl: string | null;
  bio: string | null;
  profileImageUrl: string | null;
  originalImageUrl: string | null;
  imageConfig: ImageConfig;
  phone: string | null;
  whatsapp: string | null;
  instagramUrl: string | null;
  linkedinUrl: string | null;
  status: ExecutiveStatus;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  achievements: Achievement[];
}

export interface SiteSettings {
  collegeLogoUrl: string;
  nssLogoUrl: string;
  unitName: string;
  collegeNameDefault: string;
}

export interface AchievementInput {
  id?: string;
  title: string;
  description?: string | null;
  dateOrYear?: string | null;
  imageUrl?: string | null;
}

export interface ExecutiveInput {
  slug?: string;
  fullName: string;
  designation: string;
  collegeName: string;
  department: string;
  semester?: string | null;
  flagshipName?: string | null;
  flagshipLogoUrl?: string | null;
  bio?: string | null;
  profileImageUrl?: string | null;
  originalImageUrl?: string | null;
  imageConfig?: Partial<ImageConfig>;
  phone?: string | null;
  whatsapp?: string | null;
  instagramUrl?: string | null;
  linkedinUrl?: string | null;
  status?: ExecutiveStatus;
  achievements?: AchievementInput[];
}
