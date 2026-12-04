import { setRequestLocale } from "next-intl/server";

import { OnboardingAdminPanel } from "@/components/recruitment/onboarding-admin-panel";

export default async function Page({ params }: PageProps<"/[locale]/hr-admin/recruitment/onboarding">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OnboardingAdminPanel />;
}
