import { Card } from "@/components/ui/Card";

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2.5" />
      <path d="m3 6.5 9 6.5 9-6.5" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 3v10.5a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M16 3c.3 2.3 1.9 4 4.3 4.3" />
    </svg>
  );
}

const CONTACT_LINKS = [
  { icon: MailIcon, label: "ykspusulan@gmail.com", href: "mailto:ykspusulan@gmail.com" },
  { icon: InstagramIcon, label: "@ykspusulan", href: "https://www.instagram.com/ykspusulan/" },
  { icon: TikTokIcon, label: "@ykspusulan.com", href: "https://www.tiktok.com/@ykspusulan.com" },
];

export default function IletisimPage() {
  return (
    <div>
      <h1 className="mb-4 font-sora text-[22px] font-bold tracking-tight text-textPrimary">İletişim</h1>
      <Card>
        <p className="mb-5 text-[13px] leading-relaxed text-textSecondary">
          Soru, öneri, hata bildirimi veya iş birliği talepleriniz için aşağıdaki kanallardan bize ulaşabilirsiniz. Mesajlarınıza en kısa
          sürede dönüş yapmaya çalışıyoruz.
        </p>
        <div className="space-y-3">
          {CONTACT_LINKS.map(({ icon: Icon, label, href }) => (
            <a
              key={href}
              href={href}
              target={href.startsWith("http") ? "_blank" : undefined}
              rel={href.startsWith("http") ? "noreferrer" : undefined}
              className="flex items-center gap-3 rounded-input border-[1.5px] border-borderStrong px-4 py-3 text-[13px] font-semibold text-textPrimary transition-colors hover:border-accent hover:text-accent"
            >
              <Icon />
              {label}
            </a>
          ))}
        </div>
      </Card>
    </div>
  );
}
