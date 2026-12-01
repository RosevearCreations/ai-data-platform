"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { ApplicationNavigationItem } from "@/lib/application-navigation";
import { isNavigationPathActive, splitNavigationItems } from "@/lib/build470-navigation";

import { ExperienceTelemetryCollector } from "@/app/ExperienceTelemetryCollector";
import { InterfacePreferenceController } from "@/app/InterfacePreferenceController";
import { NavigationAssist } from "@/app/NavigationAssist";
import { NavigationInsights } from "@/app/NavigationInsights";
import { OperatorCommandPalette } from "@/app/OperatorCommandPalette";
import { OperatorWorkspaceMenu } from "@/app/OperatorWorkspaceControls";
import { MasterThemeChooser467 } from "@/components/master-theme-chooser467";
import {
  APPLICATION_NAVIGATION,
  MODULE_CARDS,
  activeNavigationGroup,
  activeNavigationItem,
  moduleHubHref
} from "@/lib/application-navigation";
import {
  MASTER_INSTRUMENT_MODULES,
  isMasterInstrumentPath
} from "@/lib/master-instrument-navigation";

function HelpCircle({
  topic,
  label
}: {
  topic: string;
  label: string;
}) {
  return (
    <Link
      className="shellHelpCircle"
      href={"/help#" + topic}
      aria-label={"Help for " + label}
      title={"Help for " + label}
    >
      i
    </Link>
  );
}

function NavigationItemRow({ item, pathname }: { item: ApplicationNavigationItem; pathname: string }) {
  const active = isNavigationPathActive(pathname, item.href);
  return (
    <div className="applicationNavItemRow">
      <Link
        className={active ? "applicationNavLink active" : "applicationNavLink"}
        href={item.href}
        aria-current={active ? "page" : undefined}
      >
        <strong>{item.label}</strong>
        <span>{item.description}</span>
      </Link>
      <HelpCircle topic={item.helpTopic} label={item.label} />
    </div>
  );
}

export function ApplicationShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/module-embed/")
  ) {
    return children;
  }

  const activeGroup = activeNavigationGroup(pathname);
  const activeItem = activeNavigationItem(pathname);
  const masterInstrumentActive = isMasterInstrumentPath(pathname);
  const moduleGroup = MODULE_CARDS.find((group) => group.id === activeGroup.id) ?? null;
  const activeModuleHub = moduleGroup ? moduleHubHref(moduleGroup.id) : null;

  return (
    <div className="applicationFrame">
      <ExperienceTelemetryCollector />
      <InterfacePreferenceController />
      <a className="skipToContent" href="#application-main-content">Skip to main content</a>
      <div
        className="applicationRouteStatus srOnly"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        Current section: {activeItem?.label ?? activeGroup.label}
      </div>
      <aside className="applicationSidebar" aria-label="Primary application navigation">
        <div className="applicationBrand">
          <Link href="/">
            <span className="applicationBrandMark" aria-hidden="true">AI</span>
            <span>
              <strong>AI Data Platform</strong>
              <small>Operator workspace</small>
            </span>
          </Link>
          <HelpCircle topic="shell-overview" label="Application navigation" />
        </div>
        <MasterThemeChooser467 />

        <nav className="applicationNavigation">
          {APPLICATION_NAVIGATION.map((group) => {
            const groupModule = MODULE_CARDS.find((module) => module.id === group.id) ?? null;
            const hubHref = groupModule ? moduleHubHref(groupModule.id) : null;
            const { current, historical } = splitNavigationItems(group.items);
            const activeHistorical = historical.some(item => isNavigationPathActive(pathname, item.href));
            return (
              <details
                className="applicationNavGroup"
                key={group.id}
                open={group.id === activeGroup.id}
              >
                <summary>
                  <span>{group.shortLabel}</span>
                  <HelpCircle topic={group.helpTopic} label={group.label} />
                </summary>
                <div className="applicationNavItems">
                  {hubHref ? (
                    <Link
                      className={pathname === hubHref ? "applicationNavHubLink active" : "applicationNavHubLink"}
                      href={hubHref}
                      aria-current={pathname === hubHref ? "page" : undefined}
                    >
                      <strong>Module hub</strong>
                      <span>Overview and sub-screens</span>
                    </Link>
                  ) : null}

                  {current.map(item => (
                    <NavigationItemRow item={item} pathname={pathname} key={item.href} />
                  ))}
                  {historical.length ? (
                    <details className="applicationNavGroup applicationNavArchive" open={activeHistorical}>
                      <summary>Previous builds and verification ({historical.length})</summary>
                      <div className="applicationNavItems">
                        {historical.map(item => (
                          <NavigationItemRow item={item} pathname={pathname} key={item.href} />
                        ))}
                      </div>
                    </details>
                  ) : null}
                </div>
              </details>
            );
          })}
        </nav>

        <div className="applicationSidebarFooter">
          <span>Operations Command · Marble Standard · Current evidence</span>
          <Link href="/help#help-system-standard">Help standard</Link>
        </div>
      </aside>

      <div className="applicationContent">
        <header className="applicationTopbar">
          <div className="applicationTopbarContext">
            <nav className="applicationBreadcrumbs" aria-label="Current application path">
              <Link href="/">Home</Link>
              {moduleGroup && activeModuleHub ? (
                <>
                  <span aria-hidden="true">›</span>
                  <Link href={activeModuleHub}>{moduleGroup.shortLabel}</Link>
                </>
              ) : null}
              {activeItem && activeItem.href !== "/" ? (
                <>
                  <span aria-hidden="true">›</span>
                  <span aria-current="page">{activeItem.label}</span>
                </>
              ) : moduleGroup && pathname === activeModuleHub ? (
                <>
                  <span aria-hidden="true">›</span>
                  <span aria-current="page">Module hub</span>
                </>
              ) : null}
            </nav>
            <span className="applicationTopbarEyebrow">Current module</span>
            <strong>{activeGroup.label}</strong>
          </div>
          {masterInstrumentActive ? (
            <nav className="masterInstrumentTopnav" aria-label="Unified Master instrument navigation">
              <Link
                className={pathname === "/master-suite" ? "active" : ""}
                href="/master-suite"
              >
                Master Suite
              </Link>
              {MASTER_INSTRUMENT_MODULES.map((module) => (
                <Link
                  className={
                    pathname === module.href || pathname.startsWith(module.href + "/")
                      ? "active"
                      : ""
                  }
                  href={module.href}
                  key={module.id}
                >
                  {module.label}
                </Link>
              ))}
              <Link className={pathname.startsWith("/master-sysop") ? "active" : ""} href="/master-sysop">
                Sysop
              </Link>
              <Link className={pathname.startsWith("/master-security-certification") ? "active" : ""} href="/master-security-certification">
                Security
              </Link>
              <Link className={pathname.startsWith("/module-health-intelligence") ? "active" : ""} href="/module-health-intelligence">
                Health
              </Link>
              <Link className={pathname.startsWith("/source-shell-onboarding") ? "active" : ""} href="/source-shell-onboarding">
                YW / iCamp
              </Link>
            </nav>
          ) : null}
          <div className="applicationTopbarActions">
            <Link href="/master-suite">Master Suite</Link>
            <Link href="/app-connections">Seven-App Connections</Link>
            <Link href="/integration-health">Live Status</Link>
            <Link href="/comms-complementary-plane">Operational ACKs</Link>
            <Link href="/master-security-certification">Security</Link>
            <Link href="/attention">Attention</Link>
            <Link href="/data-library">Data</Link>
            {activeModuleHub ? <Link href={activeModuleHub}>Module hub</Link> : null}
            <Link href="/search">Search</Link>
            <OperatorWorkspaceMenu />
            <OperatorCommandPalette />
            <NavigationAssist />
            <NavigationInsights />
            <Link href="/workflows">Workflows</Link>
            <Link href="/help">Help</Link>
            <HelpCircle topic={activeGroup.helpTopic} label={activeGroup.label} />
          </div>
        </header>
        <main id="application-main-content" className="applicationPage" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
