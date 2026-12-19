import type { Locale } from "@/lib/i18n";
import { ProductGraphic } from "./ProductGraphic";

const COPY: Record<Locale, { title: string; lead: string }> = {
  en: { title: "Calendar preview", lead: "Sample week with draft, in-review, and scheduled posts. Nothing here is published." },
  "zh-hant": { title: "日曆預覽", lead: "示範一週的草稿、待審項目與已排期帖文。這裏沒有發佈任何內容。" },
  "zh-hans": { title: "日历预览", lead: "示范一周的草稿、待审项目与已排期帖文。这里没有发布任何内容。" },
};

/** Fills the content-calendar screens strip, which otherwise has review steps and no visual. */
export function CalendarScreens({ locale }: { locale: Locale }) {
  const copy = COPY[locale];
  return (
    <div className="v53-cal-screens">
      <h2>{copy.title}</h2>
      <p>{copy.lead}</p>
      <ProductGraphic slug="content-calendar" locale={locale} stage />
    </div>
  );
}
