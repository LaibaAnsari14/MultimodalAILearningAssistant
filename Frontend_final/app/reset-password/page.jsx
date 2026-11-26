import { Suspense } from "react";
import ResetPasswordScreen from "@/components/screens/ResetPasswordScreen";

export const metadata = { title: "Reset password – CurioCortex" };

export default function ResetPasswordPage() {
  // useSearchParams() (for ?token=) requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <ResetPasswordScreen />
    </Suspense>
  );
}