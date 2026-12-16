import { readSession } from "@ksm/shared/server/session";
import { redirect } from "@ksm/shared/i18n/navigation";
import { setRequestLocale } from "next-intl/server";
import { roleSlug, inferRoleSlugFromPermissions, entitledSlugs, defaultSlug, ROLE_CODE_TO_SLUG } from "@ksm/shared/lib/roles";

export default async function SessionDebugPage({ params }: PageProps<"/[locale]/session-debug">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (!session) {
    redirect({ href: "/login", locale });
    return null;
  }

  const roles = session.user.roles ?? [];
  const permissions = session.user.permissions ?? [];
  const resolved = roleSlug(roles, permissions);
  const inferred = inferRoleSlugFromPermissions(permissions);
  const entitled = entitledSlugs(roles, permissions);
  const def = defaultSlug(roles, permissions);

  const mapped = roles.map((r) => `${r} → ${ROLE_CODE_TO_SLUG[r] ?? "(unmapped)"}`);

  const keyPerms = [
    "tenant:admin", "system:admin", "iam:admin",
    "hrm:employee:create", "hrm:payroll:run", "hrm:leave:approve",
    "hrm:medical:create", "hrm:contract:read",
  ];

  const normalized = permissions.map((p) => p.split("#")[0] ?? p);
  const normalizedSet = new Set(normalized);
  const IDENTITY_PERMISSIONS = ["tenant:admin", "system:admin", "iam:admin"];
  const canProvisionLogins = IDENTITY_PERMISSIONS.some((p) => normalizedSet.has(p));

  const data = {
    user: session.user.fullName,
    email: session.user.email ?? "(none)",
    workspace: session.workspace,
    rawRoles: roles,
    roleMapping: mapped,
    resolvedSlug: resolved,
    inferredFromPermissions: inferred,
    entitledSlugs: entitled,
    defaultSlug: def,
    canProvisionLogins,
    keyPermissions: Object.fromEntries(keyPerms.map((p) => [p, normalized.some((x) => x === p || x.startsWith(p + ":"))])),
    normalizedPermissions: normalized,
    allPermissions: permissions,
    buildNumber: process.env.NEXT_PUBLIC_BUILD_NUMBER ?? "?",
  };

  return (
    <div style={{ padding: 32, fontFamily: "monospace", fontSize: 13, lineHeight: 1.6 }}>
      <h2 style={{ fontFamily: "sans-serif", marginBottom: 16 }}>Session Debug</h2>
      <pre style={{ background: "#f5f5f5", padding: 20, borderRadius: 8, overflow: "auto", maxHeight: "80vh" }}>
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}
