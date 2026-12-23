import AdminShell from "@/components/admin/AdminShell";
import ExamForm from "@/components/admin/ExamForm";

export default function AdminCreateExamPage() {
  return (
    <AdminShell>
      <ExamForm mode="create" />
    </AdminShell>
  );
}
