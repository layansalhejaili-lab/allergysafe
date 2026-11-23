"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createProfile, storageAvailable } from "@/lib/store";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";
import { ProfileForm } from "./ProfileForm";

/** A1 — Create profile (extends M2 S1): name + allergy checkboxes, saved on this device. */
export function CreateProfileScreen() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <div className="auth-card">
      <div className="page-head">
        <h1>{t.auth.createTitle}</h1>
        <p className="sub">{t.auth.createIntro}</p>
      </div>
      <div className="notice notice-info small"><Icon name="info" /> <span>{t.auth.localNote}</span></div>
      <ProfileForm
        initial={{ name: "", allergies: [], other: "" }}
        submitLabel={t.auth.submitCreate}
        onSubmit={(v) => {
          createProfile(v);
          router.push(storageAvailable() ? "/analyze?welcome=1" : "/analyze?storage=0");
        }}
      />
      <Link href="/" className="btn btn-quiet">{t.auth.cancel}</Link>
    </div>
  );
}
