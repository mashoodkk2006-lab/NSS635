import { Phone } from "lucide-react";
import { buildTelHref, buildWhatsAppHref } from "@/lib/validators";

interface SocialIconsProps {
  instagramUrl: string | null;
  linkedinUrl: string | null;
  whatsapp: string | null;
  phone: string | null;
}

function InstagramSvg() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" />
    </svg>
  );
}

function LinkedInSvg() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 10.5V16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="8" cy="7.5" r="1" fill="currentColor" />
      <path
        d="M12 16.5V10.5M12 12.5C12 11.2 13.1 10.5 14.3 10.5C15.6 10.5 16.5 11.4 16.5 13V16.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WhatsAppSvg() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M20 11.7C20 16.1 16.4 19.7 12 19.7C10.5 19.7 9.1 19.3 7.9 18.6L4 19.7L5.1 16C4.4 14.8 4 13.3 4 11.7C4 7.3 7.6 3.7 12 3.7C16.4 3.7 20 7.3 20 11.7Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9.4 8.9C9.2 8.9 8.8 9 8.6 9.3C8.3 9.7 8.1 10.4 8.3 11.3C8.6 12.5 9.6 13.9 11 14.8C12.3 15.6 13.4 15.9 14.2 15.7C14.8 15.5 15.3 15 15.5 14.5C15.6 14.2 15.6 14 15.5 13.9L14.2 13.2C14 13.1 13.8 13.2 13.7 13.3L13.1 13.9C13 14 12.8 14.1 12.6 14C12 13.7 11.2 13.1 10.6 12.3C10.5 12.1 10.5 11.9 10.6 11.8L11.1 11.2C11.2 11 11.2 10.8 11.1 10.6L10.5 9.2C10.4 9 10.2 8.9 10 8.9H9.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function SocialIcons({
  instagramUrl,
  linkedinUrl,
  whatsapp,
  phone,
}: SocialIconsProps) {
  const items = [
    instagramUrl
      ? {
          key: "instagram",
          href: instagramUrl,
          label: "Open Instagram profile",
          external: true,
          icon: <InstagramSvg />,
        }
      : null,
    linkedinUrl
      ? {
          key: "linkedin",
          href: linkedinUrl,
          label: "Open LinkedIn profile",
          external: true,
          icon: <LinkedInSvg />,
        }
      : null,
    whatsapp
      ? {
          key: "whatsapp",
          href: buildWhatsAppHref(whatsapp),
          label: "Open WhatsApp chat",
          external: true,
          icon: <WhatsAppSvg />,
        }
      : null,
    phone
      ? {
          key: "phone",
          href: buildTelHref(phone),
          label: "Call executive",
          external: false,
          icon: <Phone className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  if (items.length === 0) return null;

  return (
    <section
      aria-label="Connect"
      className="animate-fade-up-delay-2 border-t border-[#E4DFD4] pt-8 sm:pt-10"
    >
      <div className="flex flex-col items-center text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B8974A]">
          Connect
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 sm:gap-5">
          {items.map((item) => (
            <a
              key={item.key}
              href={item.href}
              aria-label={item.label}
              title={item.label}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              className="group flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E4DFD4] bg-white text-[#163A2C] shadow-[0_6px_20px_-10px_rgba(22,58,44,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#163A2C] hover:bg-[#163A2C] hover:text-[#F7F5F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163A2C] active:scale-95"
            >
              {item.icon}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
