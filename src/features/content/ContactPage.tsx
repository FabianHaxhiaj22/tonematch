"use client";

import Link from "next/link";
import { LockIcon } from "@/components/icons";
import { useT } from "@/i18n/useT";
import { CONTACT_EMAIL } from "./config";
import { ContentPage, TEXT_LINK } from "./ContentPage";

/**
 * /contact (M6d): a mailto link and nothing else: no form, no third-party service, no tracking.
 * The address is a placeholder until the owners choose one (SPEC §14).
 */
export function ContactPage() {
  const t = useT();
  return (
    <ContentPage
      meta={{ titleKey: "meta.contact.title", descriptionKey: "meta.contact.description" }}
      eyebrow={t("contact.eyebrow")}
      title={t("contact.title")}
      lede={<p>{t("contact.lede")}</p>}
    >
      <div className="grid max-w-[42rem] gap-8 border-t border-line pt-10">
        <div>
          <p className="eyebrow text-accent">{t("contact.emailLabel")}</p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="mt-2 inline-flex min-h-11 items-center font-display text-[clamp(1.75rem,4vw,2.25rem)] break-all underline decoration-1 underline-offset-[6px]"
          >
            {CONTACT_EMAIL}
          </a>
          <p className="mt-2 text-[0.8125rem] text-muted">{t("contact.noForm")}</p>
        </div>
        <p className="flex gap-2 text-[0.9375rem] text-muted">
          <LockIcon className="mt-0.5 shrink-0" />
          {t("contact.noPhotos")}
        </p>
        <p className="text-[0.9375rem]">
          {t("contact.faqHint")}{" "}
          <Link href="/faq" className={TEXT_LINK}>
            {t("contact.faqLink")}
          </Link>
        </p>
      </div>
    </ContentPage>
  );
}
