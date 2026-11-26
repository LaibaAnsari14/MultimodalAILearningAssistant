"use client";

import { Bell, ChevronLeft, LogOut, Moon, Target, User } from "lucide-react";

import ROUTES from "@/config/routes";
import { THEME_OPTIONS, WEEKLY_GOAL_OPTIONS } from "@/services/settingsService";
import useSettings from "@/hooks/useSettings";
import { useAppShell } from "@/components/layout/AppShellContext";

import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import SectionCard from "@/components/ui/SectionCard";
import ListRow from "@/components/ui/ListRow";
import SelectMenu from "@/components/ui/SelectMenu";
import Switch from "@/components/ui/Switch";
import ErrorState from "@/components/ui/ErrorState";

const valueTag = (text) => (
  <span className="text-[11px] lg:text-[12px] font-bold text-curio-accent whitespace-nowrap">{text}</span>
);

/**
 * Screen: Settings (web view)
 * Preferences load from settingsService and save instantly on change.
 */
export default function SettingsScreen() {
  const { settings, loading, error, reload, update, saveError } = useSettings();
  const { signOut } = useAppShell();

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader
        title="Settings"
        subtitle="Account, learning, and app preferences"
        backIcon={ChevronLeft}
      />

      {loading ? (
        <div className="mt-5 space-y-3.5" aria-busy="true" aria-label="Loading settings">
          {[106, 106, 60].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Couldn’t load settings" message={error.message} onRetry={reload} />
      ) : (
        <div className="mt-5 space-y-3.5">
          {saveError && (
            <p role="alert" className="text-[13px] text-red-500">
              {saveError}
            </p>
          )}

          <SectionCard title="Account & appearance" className="motion-safe:animate-fadeUp">
            <ListRow
              href={ROUTES.accountDetails}
              icon={User}
              title="Account details"
              subtitle={settings.email}
              titleClassName="text-[14.5px] lg:text-[15px] font-bold text-curio-ink"
            />
            <SelectMenu
              label="Theme"
              options={THEME_OPTIONS}
              value={settings.theme}
              onChange={(theme) => update({ theme })}
              renderTrigger={({ toggle, open, selected }) => (
                <ListRow
                  onClick={toggle}
                  aria-expanded={open}
                  aria-haspopup="listbox"
                  icon={Moon}
                  title="Theme"
                  trailing={valueTag(selected?.label ?? "System")}
                  titleClassName="text-[14.5px] lg:text-[15px] font-bold text-curio-ink"
                />
              )}
            />
          </SectionCard>

          <SectionCard
            title="Notifications & Goals"
            className="motion-safe:animate-fadeUp"
            style={{ animationDelay: "80ms" }}
          >
            <ListRow
              icon={Bell}
              title="Study notifications"
              subtitle="Lessons, deadlines, and streaks"
              chevron={false}
              titleClassName="text-[14.5px] lg:text-[15px] font-bold text-curio-ink"
              trailing={
                <Switch
                  label="Study notifications"
                  checked={settings.studyNotifications}
                  onChange={(studyNotifications) => update({ studyNotifications })}
                />
              }
            />
            <SelectMenu
              label="Weekly learning goal"
              options={WEEKLY_GOAL_OPTIONS}
              value={settings.weeklyGoalHours}
              onChange={(weeklyGoalHours) => update({ weeklyGoalHours })}
              renderTrigger={({ toggle, open, selected }) => (
                <ListRow
                  onClick={toggle}
                  aria-expanded={open}
                  aria-haspopup="listbox"
                  icon={Target}
                  tone="green"
                  title="Weekly learning goal"
                  trailing={valueTag(selected?.label ?? `${settings.weeklyGoalHours} hours`)}
                  titleClassName="text-[14.5px] lg:text-[15px] font-bold text-curio-ink"
                />
              )}
            />
          </SectionCard>

          <Card
            className="px-3 py-2 lg:px-4 shadow-[0_8px_24px_-14px_rgba(27,29,74,0.18)] motion-safe:animate-fadeUp"
            style={{ animationDelay: "160ms" }}
          >
            <ListRow
              onClick={signOut}
              icon={LogOut}
              tone="danger"
              title="Log out"
              titleClassName="text-[14px] lg:text-[15px] font-semibold text-[#D63A4A]"
              className="hover:!bg-[#FCEBEC]"
            />
          </Card>
        </div>
      )}
    </div>
  );
}
