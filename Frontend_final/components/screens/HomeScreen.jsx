"use client";

import { Clock, RefreshCw, Trophy } from "lucide-react";

import dashboardService from "@/services/dashboardService";
import useAsyncData from "@/hooks/useAsyncData";
import { formatStudyTime } from "@/lib/format";

import Card from "@/components/ui/Card";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import AcademicWeekCard from "@/components/dashboard/AcademicWeekCard";
import ContinueLearningCard from "@/components/dashboard/ContinueLearningCard";
import QuickActions from "@/components/dashboard/QuickActions";
import StatCard from "@/components/dashboard/StatCard";
import RecentMaterials from "@/components/dashboard/RecentMaterials";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

const fetchDashboard = () => dashboardService.getDashboard();

/**
 * Screen 07: Home dashboard (web view)
 *
 * Every value comes from dashboardService (the student's records), so the
 * screen updates automatically as the database changes.
 *
 * Mobile: single column in design order. Desktop (lg, 12-col grid):
 *   [ Continue learning (8) ] [ Academic week (4) ]
 *   [        "         (8) ] [ Stats (4)          ]
 *   [ Recent materials (8)  ] [ Quick actions (4)  ]
 */
export default function HomeScreen() {
  const { data, loading, error, reload } = useAsyncData(fetchDashboard);

  return (
    <div className="max-w-[1200px] mx-auto px-5 md:px-8 lg:px-10 pt-5 lg:pt-9 pb-8">
      {loading && !data ? (
        <DashboardSkeleton />
      ) : error && !data ? (
        <LoadError message={error.message} onRetry={reload} />
      ) : (
        <Dashboard data={data} />
      )}
    </div>
  );
}

function Dashboard({ data }) {
  const { student, academicWeek, continueLearning, stats, recentMaterials, unreadNotifications } = data;

  return (
    <>
      <DashboardHeader student={student} unreadNotifications={unreadNotifications} />

      <div className="mt-4 lg:mt-8 grid gap-4 lg:gap-5 lg:grid-cols-12">
        {academicWeek && (
          <section
            className="lg:col-start-9 lg:col-span-4 lg:row-start-1 motion-safe:animate-fadeUp"
            style={{ animationDelay: "60ms" }}
          >
            <AcademicWeekCard week={academicWeek} />
          </section>
        )}

        {continueLearning && (
          <section
            className="lg:col-start-1 lg:col-span-8 lg:row-start-1 lg:row-span-2 motion-safe:animate-fadeUp"
            style={{ animationDelay: "120ms" }}
          >
            <ContinueLearningCard item={continueLearning} />
          </section>
        )}

        <section
          className="lg:col-start-9 lg:col-span-4 lg:row-start-3 lg:self-start motion-safe:animate-fadeUp"
          style={{ animationDelay: "180ms" }}
        >
          <QuickActions />
        </section>

        <section
          className="grid grid-cols-2 gap-2.5 lg:gap-4 lg:col-start-9 lg:col-span-4 lg:row-start-2 motion-safe:animate-fadeUp"
          style={{ animationDelay: "240ms" }}
        >
          <StatCard
            label="Quiz avg"
            value={stats.quizAveragePercent == null ? "—" : `${stats.quizAveragePercent}%`}
            icon={Trophy}
            iconClassName="text-[#13866A]"
          />
          <StatCard
            label="Study time"
            value={formatStudyTime(stats.studyTimeMinutes)}
            icon={Clock}
            iconClassName="text-[#1593A6]"
          />
        </section>

        <section
          className="lg:col-start-1 lg:col-span-8 lg:row-start-3 motion-safe:animate-fadeUp"
          style={{ animationDelay: "300ms" }}
        >
          <RecentMaterials materials={recentMaterials} />
        </section>
      </div>
    </>
  );
}

function LoadError({ message, onRetry }) {
  return (
    <Card className="mt-10 mx-auto max-w-[420px] p-6 text-center">
      <p className="text-[15px] font-semibold text-curio-ink">Couldn’t load your dashboard</p>
      <p className="mt-1.5 text-[13px] text-curio-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 h-[40px] px-4 rounded-[12px] bg-curio-primary text-white text-[14px] font-semibold transition-colors hover:bg-curio-accent"
      >
        <RefreshCw className="w-4 h-4" aria-hidden="true" />
        Try again
      </button>
    </Card>
  );
}
