import "@/app/styles/v52-scan.css";
import type { Locale } from "@/lib/i18n";
import { formPageDetail } from "@/lib/v52/pages/forms";
import { v52ContentLocale } from "@/components/v52/V52PageBody";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { ScanLeadForm } from "@/components/v52/forms/ScanLeadForm";
import { BookingForm } from "@/components/v52/forms/BookingForm";
import { GeoScan } from "./GeoScan";

export function ScanPageBody({ locale }: { locale: Locale }) {
  const contentLocale = v52ContentLocale("scan", locale);
  const content = formPageDetail("scan", contentLocale);
  if (!content) throw new Error(`ScanPageBody: no typed content for "scan" (${contentLocale})`);
  return (
    <ContentTree
      content={content}
      locale={locale}
      slots={{
        "geo-scan": <GeoScan locale={locale} />,
        "scan-form": <ScanLeadForm locale={locale} />,
        "booking-form": <BookingForm locale={locale} />,
      }}
    />
  );
}
