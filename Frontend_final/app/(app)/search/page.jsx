import { Suspense } from "react";
import SearchScreen from "@/components/screens/SearchScreen";

export const metadata = {
  title: "Search – CurioCortex",
};

export default function SearchPage() {
  // useSearchParams() inside SearchScreen requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <SearchScreen />
    </Suspense>
  );
}
