import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { missingForActive, STATUS_LABELS, STATUSES, type Patient, type Status } from "@shared";
import { useSavePatient } from "../api/patients";
import { fullName } from "../lib/format";
import { STATUS_STYLES } from "../lib/status";
import { StatusDot } from "./StatusBadge";

interface Props {
  patient: Patient;
  /** Called instead of saving when Active is chosen but the record is incomplete. */
  onNeedsDetails: (patient: Patient) => void;
}

/** The status badge as a menu: changing status is one click, wherever the patient appears. */
export function StatusMenu({ patient, onNeedsDetails }: Props) {
  const save = useSavePatient();

  function choose(status: Status) {
    if (status === patient.status) return;
    if (status === "active" && missingForActive(patient).length > 0) {
      onNeedsDetails(patient);
      return;
    }
    save.mutate(
      { id: patient.id, changes: { status } },
      {
        onSuccess: () => toast.success(`${fullName(patient)} moved to ${STATUS_LABELS[status]}`),
        onError: (error) => toast.error(error.message),
      },
    );
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        disabled={save.isPending}
        aria-label={`Status: ${STATUS_LABELS[patient.status]}. Change status`}
        className={`inline-flex items-center gap-1.5 rounded-full py-1 pl-2.5 pr-2 text-[13px] font-semibold transition-opacity hover:opacity-80 disabled:opacity-50 ${STATUS_STYLES[patient.status].badge}`}
      >
        <StatusDot status={patient.status} />
        {STATUS_LABELS[patient.status]}
        <ChevronDown aria-hidden className="size-3.5 opacity-70" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="start"
          sideOffset={6}
          className="z-50 min-w-44 rounded-lg border border-line bg-surface p-1 shadow-lg shadow-ink/10"
        >
          {STATUSES.map((status) => (
            <Menu.Item
              key={status}
              onSelect={() => choose(status)}
              className="flex cursor-default items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-ground"
            >
              <StatusDot status={status} />
              <span className="flex-1">{STATUS_LABELS[status]}</span>
              {status === patient.status && <Check aria-label="Current status" className="size-4" />}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
