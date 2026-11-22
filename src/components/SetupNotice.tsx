import type { Dict } from "@/lib/i18n/dict";
import { Icon } from "./Icon";

export function SetupNotice({ t }: { t: Dict }) {
  return (
    <div className="notice notice-warn" role="status">
      <Icon name="info" />
      <span><strong>{t.app.setupMissing}.</strong> {t.app.setupMissingBody}</span>
    </div>
  );
}
