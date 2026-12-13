import { getTranslations } from "next-intl/server";

import "@ksm/shared/styles/ksm-editorial.css";
import { HrmSommaire } from "@/components/marketing/hrm-sommaire";
import { LocaleSwitcher } from "@ksm/shared/components/shell/locale-switcher";
import { Link } from "@ksm/shared/i18n/navigation";

/* KSM HRM — landing, refonte éditoriale. Signature : le sommaire / répertoire des modules. */

const ROLES = ["1", "2", "3"] as const;
const WHY = ["1", "2", "3"] as const;
const FAQ = ["1", "2", "3"] as const;

export async function Landing() {
  const t = await getTranslations("hrmLanding");
  const year = new Date().getFullYear();

  const modules = Array.from({ length: 8 }, (_, i) => {
    const k = i + 1;
    return { n: String(k).padStart(2, "0"), title: t(`sommaire.m${k}t`), desc: t(`sommaire.m${k}d`) };
  });

  return (
    <div className="ksm-ed" style={{ background: "var(--cream)" }}>
      {/* masthead */}
      <div className="wrap">
        <header className="mast">
          <Link href="/" className="logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hrm-logo.svg" alt={t("nav.wordmark")} />
            <span className="wordmk">{t("nav.wordmark")}</span>
          </Link>
          <nav>
            <a href="#modules">{t("nav.modules")}</a>
            <a href="#workspaces">{t("nav.workspaces")}</a>
            <a href="#why">{t("nav.why")}</a>
            <a href="#faq">{t("nav.faq")}</a>
          </nav>
          <div className="right">
            <LocaleSwitcher />
            <Link href="/login" className="btn-dark" style={{ padding: "9px 16px", fontSize: 13 }}>
              {t("nav.login")} <span className="arw">→</span>
            </Link>
          </div>
        </header>
      </div>

      {/* hero */}
      <div className="wrap">
        <section className="hr-hero">
          <div className="hr-eyebrow">
            <span className="kick">{t("hero.eyebrow")}</span>
            <hr className="rule" style={{ flex: 1 }} />
          </div>
          <h1 className="hr-h1">{t.rich("hero.title", { hl: (c) => <span className="hr-hl">{c}</span> })}</h1>
          <p className="hr-sub">{t("hero.sub")}</p>
          <div className="hr-cta">
            <Link href="/login" className="btn-or">{t("hero.signin")} <span className="arw">→</span></Link>
            <a href="#modules" className="btn-ghost">{t("hero.browse")} <span className="arw">↓</span></a>
          </div>
        </section>
      </div>

      {/* sommaire */}
      <div id="modules" className="wrap">
        <section className="sec" style={{ paddingTop: 56 }}>
          <div className="sechead">
            <div className="kick">{t("sommaire.kick")}</div>
            <h2>{t("sommaire.title")}</h2>
          </div>
          <HrmSommaire modules={modules} />
        </section>
      </div>

      {/* roles */}
      <div id="workspaces" className="wrap">
        <section className="sec" style={{ paddingTop: 0 }}>
          <div className="sechead">
            <div className="kick">{t("roles.kick")}</div>
            <h2>{t("roles.title")}</h2>
          </div>
          <div className="roles">
            {ROLES.map((r) => (
              <div className="role" key={r}>
                <div className="rn">{t(`roles.r${r}n`)}</div>
                <h3>{t(`roles.r${r}t`)}</h3>
                <p>{t(`roles.r${r}d`)}</p>
                <div className="tags">
                  <span className="tag">{t(`roles.r${r}a`)}</span>
                  <span className="tag">{t(`roles.r${r}b`)}</span>
                  <span className="tag">{t(`roles.r${r}c`)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* why */}
      <div id="why" className="wrap">
        <section className="sec" style={{ paddingTop: 0 }}>
          <div className="sechead">
            <div className="kick">{t("why.kick")}</div>
            <h2>{t("why.title")}</h2>
          </div>
          <div className="why">
            {WHY.map((w, i) => (
              <div className="w" key={w}>
                <div className="wn">{String(i + 1).padStart(2, "0")}</div>
                <h3>{t(`why.w${w}t`)}</h3>
                <p>{t(`why.w${w}d`)}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* faq */}
      <div id="faq" className="wrap">
        <section className="sec" style={{ paddingTop: 0 }}>
          <div className="sechead">
            <div className="kick">{t("faq.kick")}</div>
            <h2>{t("faq.title")}</h2>
          </div>
          <div className="faq" style={{ marginTop: 24 }}>
            {FAQ.map((n, i) => (
              <details key={n} open={i === 0}>
                <summary><span className="q">{t(`faq.q${n}`)}</span><span className="pm">+</span></summary>
                <div className="a">{t(`faq.a${n}`)}</div>
              </details>
            ))}
          </div>
        </section>
      </div>

      {/* finale */}
      <div className="wrap">
        <section className="finale">
          <div className="kick">{t("finale.kick")}</div>
          <h2>{t.rich("finale.title", { hl: (c) => <span className="hr-hl">{c}</span> })}</h2>
          <div className="actions">
            <Link href="/login" className="btn-or">{t("finale.signin")} <span className="arw">→</span></Link>
            <a href="#modules" className="btn-ghost">{t("finale.browse")} <span className="arw">↑</span></a>
          </div>
        </section>
      </div>

      {/* footer */}
      <footer className="foot">
        <div className="wrap">
          <div className="top">
            <div>
              <Link href="/" className="logo" style={{ display: "flex", alignItems: "center", gap: 11 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/hrm-logo.svg" alt={t("nav.wordmark")} style={{ height: 40 }} />
                <span className="wordmk">{t("nav.wordmark")}</span>
              </Link>
              <p className="tag">{t("footer.tag")}</p>
            </div>
            <div className="cols2">
              <div>
                <h4>{t("footer.product")}</h4>
                <div className="lk">
                  <a href="#modules">{t("footer.linkModules")}</a>
                  <a href="#workspaces">{t("footer.linkWorkspaces")}</a>
                  <a href="#why">{t("footer.linkWhy")}</a>
                </div>
              </div>
              <div>
                <h4>{t("footer.account")}</h4>
                <div className="lk">
                  <Link href="/login">{t("footer.signin")}</Link>
                  <Link href="/forgot-password">{t("footer.forgot")}</Link>
                </div>
              </div>
            </div>
          </div>
          <div className="cp">{t("footer.copyright", { year })}</div>
        </div>
      </footer>
      {process.env.NEXT_PUBLIC_BUILD_NUMBER && (
        <span
          title={`Build #${process.env.NEXT_PUBLIC_BUILD_NUMBER} — ${process.env.NEXT_PUBLIC_BUILD_SHA ?? "dev"}`}
          style={{
            position: "fixed",
            bottom: 12,
            right: 12,
            zIndex: 9999,
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "#1a1a1a",
            color: "#fff",
            fontSize: 11,
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 2px 8px rgba(0,0,0,.35)",
            userSelect: "none",
            cursor: "default",
          }}
        >
          {process.env.NEXT_PUBLIC_BUILD_NUMBER}
        </span>
      )}
    </div>
  );
}
