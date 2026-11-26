import { BookOpen } from "lucide-react";
import SelectField from "@/components/form/SelectField";

/**
 * Subject (course) picker.
 * @param {{id: string, title: string}[]} courses
 */
export default function SubjectSelect({ id = "subject", courses, value, onChange, error, disabled = false }) {
  return (
    <SelectField
      id={id}
      label="Subject"
      icon={BookOpen}
      options={courses.map((c) => ({ value: c.id, label: c.title }))}
      placeholder="Choose a subject"
      value={value}
      onChange={onChange}
      error={error}
      disabled={disabled}
    />
  );
}
