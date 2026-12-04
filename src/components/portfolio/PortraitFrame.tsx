import type { ImageConfig } from "@/types/portfolio";

interface PortraitFrameProps {
  imageUrl: string | null;
  fullName: string;
  imageConfig: ImageConfig;
  className?: string;
  blendBackground?: "ivory" | "forest";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NSS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PortraitFrame({
  imageUrl,
  fullName,
  imageConfig,
  className = "",
  blendBackground = "ivory",
}: PortraitFrameProps) {
  const initials = getInitials(fullName);

  const fadeColor = blendBackground === "forest" ? "#163A2C" : "#F7F5F0";
  const fadeRgb = blendBackground === "forest" ? "22, 58, 44" : "247, 245, 240";

  const hasCrop =
    imageConfig.cropX > 0 ||
    imageConfig.cropY > 0 ||
    imageConfig.cropWidth < 100 ||
    imageConfig.cropHeight < 100;

  return (
    <div
      className={`relative overflow-hidden select-none ${
        blendBackground === "forest" ? "bg-[#163A2C]" : "bg-[#F7F5F0]"
      } ${className}`}
    >
      {imageUrl ? (
        <div
          className="relative h-full w-full overflow-hidden"
          style={
            hasCrop
              ? {
                  clipPath: `inset(${imageConfig.cropY}% ${Math.max(0, 100 - imageConfig.cropX - imageConfig.cropWidth)}% ${Math.max(0, 100 - imageConfig.cropY - imageConfig.cropHeight)}% ${imageConfig.cropX}%)`,
                }
              : undefined
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={`${fullName} portrait`}
            draggable={false}
            className="h-full w-full object-contain object-bottom transition-transform duration-200 ease-out will-change-transform"
            style={{
              transform: `translate(${imageConfig.posX}%, ${imageConfig.posY}%) scale(${imageConfig.scale})`,
              transformOrigin: "center bottom",
            }}
          />
        </div>
      ) : (
        <div className="relative flex h-full w-full flex-col items-center justify-center px-6 text-center">
          <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#163A2C] text-[#F7F5F0] sm:h-32 sm:w-32">
            <span className="font-serif text-4xl font-semibold tracking-wider sm:text-5xl">
              {initials}
            </span>
          </div>
          <p className="mt-4 text-xs font-medium uppercase tracking-[0.22em] text-[#55605A]">
            NSS Unit 635
          </p>
        </div>
      )}

      {/* Seamless blend into background */}
      {imageUrl && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
            style={{
              background: `linear-gradient(to top, ${fadeColor} 0%, rgba(${fadeRgb}, 0.72) 38%, transparent 100%)`,
            }}
          />
          {!imageConfig.bgRemoved && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(ellipse at 50% 45%, transparent 58%, rgba(${fadeRgb}, 0.65) 86%, ${fadeColor} 100%)`,
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
