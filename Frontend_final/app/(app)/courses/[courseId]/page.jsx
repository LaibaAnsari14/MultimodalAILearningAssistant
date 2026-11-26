import CourseScreen from "@/components/screens/CourseScreen";

export const metadata = {
  title: "Course – CurioCortex",
};

export default function CoursePage({ params }) {
  return <CourseScreen courseId={decodeURIComponent(params.courseId)} />;
}
