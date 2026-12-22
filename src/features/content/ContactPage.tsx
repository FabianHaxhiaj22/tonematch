"use client";

import Link from "next/link";
import { LockIcon } from "@/components/icons";
import { BUTTON_OUTLINE } from "@/components/ui/buttons";
import { useT } from "@/i18n/useT";
import { CONTACT_EMAIL, NEW_ISSUE_URL } from "./config";
import { ContentPage, TEXT_LINK } from "./ContentPage";

/**
 * /contact (M6d): a mailto link and a link to GitHub's new-issue page, nothing else: no form, no
 * script from a third party, no tracking. Two columns from 768 px, stacked below.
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
      <div className="grid gap-x-16 gap-y-10 border-t border-line pt-10 md:grid-cols-2">
        <div>
          <p className="eyebrow text-accent">{t("contact.emailLabel")}</p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="mt-2 inline-flex min-h-11 items-center font-display text-[clamp(1.375rem,3.2vw,2.5rem)] break-all underline decoration-1 underline-offset-[6px]"
          >
            {CONTACT_EMAIL}
          </a>
          <p className="mt-2 text-[0.8125rem] text-muted">{t("contact.noForm")}</p>
          <p className="mt-6 flex gap-2 text-[0.9375rem] text-muted">
            <LockIcon className="mt-0.5 shrink-0" />
            {t("contact.noPhotos")}
          </p>
          <p className="mt-6 text-[0.9375rem]">
            {t("contact.faqHint")}{" "}
            <Link href="/faq" className={TEXT_LINK}>
              {t("contact.faqLink")}
            </Link>
          </p>
        </div>
        <section
          aria-labelledby="bug-title"
          className="border-t border-line pt-10 md:border-t-0 md:border-l md:pt-0 md:pl-16"
        >
          <h2 id="bug-title" className="font-display text-[1.875rem] leading-tight">
            {t("contact.bug.title")}
          </h2>
          <p className="mt-3 max-w-[32rem] leading-relaxed text-muted">{t("contact.bug.body")}</p>
          <a href={NEW_ISSUE_URL} className={`${BUTTON_OUTLINE} mt-6`}>
            {t("contact.bug.action")}
          </a>
        </section>
      </div>
    </ContentPage>
  );
}
