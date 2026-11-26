"use client";

import { useState } from "react";
import { BookOpen, Bookmark, History, Pencil } from "lucide-react";

import ROUTES from "@/config/routes";
import profileService from "@/services/profileService";
import useAsyncData from "@/hooks/useAsyncData";
import { formatStudyTime } from "@/lib/format";

import PageHeader from "@/components/ui/PageHeader";
import IconButton from "@/components/ui/IconButton";
import SectionCard from "@/components/ui/SectionCard";
import ListRow from "@/components/ui/ListRow";
import ErrorState from "@/components/ui/ErrorState";
import ProfileIdentityCard from "@/components/profile/ProfileIdentityCard";
import ProfileStat from "@/components/profile/ProfileStat";

const fetchProfile = () => profileService.getProfile();

/** Courses shown before "View all" expands the list. */
const COURSE_PREVIEW = 3;
/** Icon tile colours cycle through enrolled courses. */
const COURSE_TONES = ["indigo", "cyan", "green"];

/**
 * Screen: Profile (web view)
 * Identity, stats and enrolled courses from profileService.
 * Desktop: courses and library sit side by side.
 */
export default function ProfileScreen() {
  const { data: profile, loading, error, reload } = useAsyncData(fetchProfile);
  const [showAllCourses, setShowAllCourses] = useState(false);

  const editButton = (
    <IconButton icon={Pencil} label="Edit profile" href={ROUTES.editProfile} className="!text-curio-accent" />
  );

  return (
    <div className="max-w-[960px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Profile" showBack={false} action={editButton} />

      {loading && !profile ? (
        <ProfileSkeleton />
      ) : error && !profile ? (
        <ErrorState title="Couldn’t load your profile" message={error.message} onRetry={reload} />
      ) : (
        <>
          <div className="mt-5">
            <ProfileIdentityCard profile={profile} />
          </div>

          <div
            className="mt-3 grid grid-cols-3 gap-2 lg:gap-4 motion-safe:animate-fadeUp"
            style={{ animationDelay: "80ms" }}
          >
            <ProfileStat label="Courses" value={profile.stats.coursesCount} />
            <ProfileStat label="Study time" value={formatStudyTime(profile.stats.studyTimeMinutes)} />
            <ProfileStat label="Streak" value={`${profile.stats.streakDays}d`} />
          </div>

          <div className="mt-3.5 grid gap-3.5 lg:gap-5 lg:grid-cols-2 lg:items-start">
            <SectionCard
              title="Enrolled courses"
              className="motion-safe:animate-fadeUp"
              style={{ animationDelay: "160ms" }}
              action={
                profile.courses.length > COURSE_PREVIEW
                  ? { label: showAllCourses ? "Show less" : "View all", onClick: () => setShowAllCourses((v) => !v) }
                  : undefined
              }
            >
              {profile.courses.length === 0 ? (
                <p className="px-1.5 py-3 text-[13px] text-curio-muted">You’re not enrolled in any courses yet.</p>
              ) : (
                (showAllCourses ? profile.courses : profile.courses.slice(0, COURSE_PREVIEW)).map((course, i) => {
                  const toneName = COURSE_TONES[i % COURSE_TONES.length];
                  return (
                    <ListRow
                      key={course.id}
                      href={ROUTES.course(course.id)}
                      icon={BookOpen}
                      tone={toneName}
                      chevronTone={toneName}
                      title={course.shortTitle}
                      subtitle={course.code}
                      titleClassName="text-[14.5px] lg:text-[15px] font-bold text-curio-ink"
                    />
                  );
                })
              )}
            </SectionCard>

            <SectionCard
              title="Your library & history"
              className="motion-safe:animate-fadeUp"
              style={{ animationDelay: "220ms" }}
            >
              <ListRow href={ROUTES.bookmarks} icon={Bookmark} title="Bookmarks" titleClassName="text-[14.5px] lg:text-[15px] font-bold text-curio-ink" />
              <ListRow href={ROUTES.activity} icon={History} title="Activity history" titleClassName="text-[14.5px] lg:text-[15px] font-bold text-curio-ink" />
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}

function ProfileSkeleton() {
  const block = "rounded-[16px] bg-[#E1E4F0] animate-pulse";
  return (
    <div className="mt-5 space-y-3" aria-busy="true" aria-label="Loading profile">
      <div className={`${block} h-[98px] lg:h-[132px]`} />
      <div className="grid grid-cols-3 gap-2 lg:gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${block} h-[64px] lg:h-[84px]`} />
        ))}
      </div>
      <div className="grid gap-3.5 lg:grid-cols-2">
        <div className={`${block} h-[190px]`} />
        <div className={`${block} h-[130px]`} />
      </div>
    </div>
  );
}
