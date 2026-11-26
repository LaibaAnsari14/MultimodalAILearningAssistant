import Link from "next/link";
import { Ellipsis } from "lucide-react";

import ROUTES from "@/config/routes";
import { MATERIAL_ACTIONS } from "@/config/navigation";
import { formatMaterialMeta } from "@/lib/format";
import Card from "@/components/ui/Card";
import DropdownMenu from "@/components/ui/DropdownMenu";
import MaterialTypeIcon from "@/components/materials/MaterialTypeIcon";

/**
 * "Recent materials" list.
 * @param {import("@/services/dashboardService").Material[]} materials
 */
export default function RecentMaterials({ materials }) {
  const now = new Date();

  return (
    <Card className="px-3 pt-3.5 pb-2 lg:px-5 lg:pt-5 lg:pb-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[16.5px] lg:text-[18px] text-curio-ink">Recent materials</h2>
        <Link
          href={ROUTES.materials}
          className="text-[12px] lg:text-[13px] font-bold text-curio-accent rounded hover:text-curio-primary hover:underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          View all
        </Link>
      </div>

      {materials.length === 0 ? (
        <p className="px-1 py-6 text-[13px] text-curio-muted">
          No materials yet.{" "}
          <Link href={ROUTES.upload} className="font-semibold text-curio-accent hover:underline">
            Upload
          </Link>{" "}
          your first lecture to get started.
        </p>
      ) : (
        <ul className="mt-2">
          {materials.map((material) => (
            <li key={material.id} className="relative flex items-center gap-1 rounded-[12px] transition-colors hover:bg-curio-canvas">
              <Link
                href={ROUTES.material(material.id)}
                className="flex-1 min-w-0 flex items-center gap-3 py-2 pl-1 rounded-[12px] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
              >
                <MaterialTypeIcon type={material.type} />
                <div className="min-w-0">
                  <p className="text-[14.5px] lg:text-[15px] font-bold text-curio-ink truncate">{material.title}</p>
                  <p className="mt-0.5 text-[11px] lg:text-[12px] text-curio-muted truncate">
                    {formatMaterialMeta(material, now)}
                  </p>
                </div>
              </Link>

              <DropdownMenu
                label={`More options for ${material.title}`}
                items={MATERIAL_ACTIONS.map((a) => ({ id: a.id, label: a.label, href: a.href(material) }))}
                trigger={<Ellipsis className="w-[18px] h-[18px]" aria-hidden="true" />}
                triggerClassName="w-8 h-8 rounded-[8px] flex items-center justify-center text-curio-ink/70 transition-colors hover:bg-white hover:text-curio-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
