import { setRequestLocale } from "next-intl/server";

import { Convocations } from "@/components/medical/convocations";

export default async function Page({ params }: PageProps<"/[locale]/doctor/medical/convocations">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Convocations />;
}
