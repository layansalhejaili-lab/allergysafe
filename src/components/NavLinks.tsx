"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";

export type NavItem = { href: string; label: string; icon: IconName; match: string[] };

export function NavLinks({ items, variant }: { items: NavItem[]; variant: "side" | "tab" }) {
  const path = usePathname();
  return (
    <>
      {items.map((item) => {
        const active = item.match.some((m) => path === m || path.startsWith(`${m}/`));
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
            <Icon name={item.icon} size={variant === "tab" ? 22 : 20} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}

export function ProfileLink({ label, title, href = "/account" }: { label: string; title: string; href?: string }) {
  const path = usePathname();
  return (
    <Link href={href} className="profile-btn" aria-label={title} title={title} aria-current={path === href ? "page" : undefined}>
      <span className="avatar"><Icon name="user" size={20} /></span>
      <span>{label}</span>
    </Link>
  );
}
