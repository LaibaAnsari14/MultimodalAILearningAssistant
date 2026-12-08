import AdminSectionScreen from "@/components/screens/admin/AdminSectionScreen";

export const metadata = { title: "Section – CurioCortex admin" };

export default function AdminSectionPage({ params }) {
  return <AdminSectionScreen allocationId={decodeURIComponent(params.allocationId)} />;
}
