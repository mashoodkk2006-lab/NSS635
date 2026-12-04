import { DEFAULT_IMAGE_CONFIG, type ExecutiveInput, type ImageConfig } from "@/types/portfolio";

export function cleanOptionalText(value: unknown, maxLength = 500): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

export function cleanRequiredText(value: unknown, label: string, maxLength = 160): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} is required.`);
  }
  return value.trim().slice(0, maxLength);
}

export function sanitizeExternalUrl(value: unknown, allowedHosts?: string[]): string | null {
  if (typeof value !== "string") return null;
  let trimmed = value.trim();
  if (!trimmed) return null;

  // Allow shorthand handles or URLs without protocol if they look like domains
  if (!/^https?:\/\//i.test(trimmed)) {
    if (trimmed.startsWith("@") && allowedHosts?.some((h) => h.includes("instagram"))) {
      trimmed = `https://instagram.com/${trimmed.slice(1)}`;
    } else if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    } else {
      throw new Error("URL must start with https:// or http://");
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http and https URLs are permitted.");
  }

  if (allowedHosts && allowedHosts.length > 0) {
    const hostname = parsed.hostname.toLowerCase();
    const matches = allowedHosts.some((host) => hostname === host || hostname.endsWith(`.${host}`));
    if (!matches) {
      throw new Error(`URL must be on ${allowedHosts.join(" or ")}.`);
    }
  }

  return parsed.toString();
}

export function sanitizePhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(/[^\d+]/g, "");
  const digits = normalized.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    throw new Error("Phone number must contain between 7 and 15 digits.");
  }
  return normalized.startsWith("+") ? `+${digits}` : digits;
}

export function sanitizeWhatsApp(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const fromPath = parsed.pathname.replace(/\D/g, "");
      const fromQuery = parsed.searchParams.get("phone")?.replace(/\D/g, "") ?? "";
      const digits = fromPath || fromQuery;
      if (digits.length >= 7 && digits.length <= 15) {
        return digits;
      }
    } catch {
      throw new Error("Invalid WhatsApp link.");
    }
  }

  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    throw new Error("WhatsApp number must contain between 7 and 15 digits.");
  }
  return digits;
}

export function buildWhatsAppHref(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  // Default India country code (+91) for 10-digit local numbers
  const intl = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${intl}`;
}

export function buildTelHref(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

export function sanitizeInternalAssetUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("/api/uploads/") ||
    trimmed.startsWith("/logos/") ||
    trimmed.startsWith("/images/")
  ) {
    if (trimmed.includes("..")) return null;
    return trimmed;
  }
  if (/^https:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:") {
        return parsed.toString();
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function normalizeImageConfig(input?: Partial<ImageConfig> | null): ImageConfig {
  const clamp = (num: unknown, min: number, max: number, fallback: number) => {
    if (typeof num !== "number" || !Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, Number(num.toFixed(2))));
  };

  return {
    posX: clamp(input?.posX, -50, 50, DEFAULT_IMAGE_CONFIG.posX),
    posY: clamp(input?.posY, -50, 50, DEFAULT_IMAGE_CONFIG.posY),
    scale: clamp(input?.scale, 0.6, 2.5, DEFAULT_IMAGE_CONFIG.scale),
    cropX: clamp(input?.cropX, 0, 90, DEFAULT_IMAGE_CONFIG.cropX),
    cropY: clamp(input?.cropY, 0, 90, DEFAULT_IMAGE_CONFIG.cropY),
    cropWidth: clamp(input?.cropWidth, 10, 100, DEFAULT_IMAGE_CONFIG.cropWidth),
    cropHeight: clamp(input?.cropHeight, 10, 100, DEFAULT_IMAGE_CONFIG.cropHeight),
    bgRemoved: Boolean(input?.bgRemoved),
  };
}

export function validateExecutivePayload(raw: Record<string, unknown>): ExecutiveInput {
  const fullName = cleanRequiredText(raw.fullName, "Full Name", 120);
  const designation = cleanRequiredText(raw.designation, "Designation", 120);
  const collegeName = cleanRequiredText(raw.collegeName, "College Name", 180);
  const department = cleanRequiredText(raw.department, "Department", 120);
  const semester = cleanOptionalText(raw.semester, 60);
  const flagshipName = cleanOptionalText(raw.flagshipName, 120);

  const achievementsRaw = Array.isArray(raw.achievements) ? raw.achievements : [];
  const achievements = achievementsRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      id: typeof item.id === "string" ? item.id : undefined,
      title: cleanRequiredText(item.title, "Achievement title", 160),
      description: cleanOptionalText(item.description, 800),
      dateOrYear: cleanOptionalText(item.dateOrYear, 60),
      imageUrl: sanitizeInternalAssetUrl(item.imageUrl),
    }));

  const status = raw.status === "draft" ? "draft" : "published";

  return {
    slug: typeof raw.slug === "string" ? raw.slug.trim() : undefined,
    fullName,
    designation,
    collegeName,
    department,
    semester,
    flagshipName,
    flagshipLogoUrl: sanitizeInternalAssetUrl(raw.flagshipLogoUrl),
    bio: cleanOptionalText(raw.bio, 1200),
    profileImageUrl: sanitizeInternalAssetUrl(raw.profileImageUrl),
    originalImageUrl: sanitizeInternalAssetUrl(raw.originalImageUrl),
    imageConfig: normalizeImageConfig(
      raw.imageConfig && typeof raw.imageConfig === "object"
        ? (raw.imageConfig as Partial<ImageConfig>)
        : undefined
    ),
    phone: sanitizePhone(raw.phone),
    whatsapp: sanitizeWhatsApp(raw.whatsapp),
    instagramUrl: sanitizeExternalUrl(raw.instagramUrl, ["instagram.com", "instagr.am"]),
    linkedinUrl: sanitizeExternalUrl(raw.linkedinUrl, ["linkedin.com"]),
    status,
    achievements,
  };
}
