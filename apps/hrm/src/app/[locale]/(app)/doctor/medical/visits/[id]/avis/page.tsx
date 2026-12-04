import { setRequestLocale } from "next-intl/server";

import { AvisAptitude } from "@/components/medical/avis-aptitude";

export default async function Page({
  params,
}: PageProps<"/[locale]/doctor/medical/visits/[id]/avis">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <AvisAptitude visitId={id} />;
}
