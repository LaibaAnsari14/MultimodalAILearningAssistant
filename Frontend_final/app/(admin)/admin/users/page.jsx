import { Suspense } from "react";
import AdminUsersScreen from "@/components/screens/admin/AdminUsersScreen";

export const metadata = { title: "Users – CurioCortex admin" };

export default function AdminUsersPage() {
  // useSearchParams() (for ?role=) requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <AdminUsersScreen />
    </Suspense>
  );
}
