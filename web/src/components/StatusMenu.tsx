import { DownOutlined } from "@ant-design/icons";
import { App, Dropdown, Tag, type MenuProps } from "antd";
import { missingForActive, STATUS_LABELS, STATUSES, type Patient, type Status } from "@shared";
import { useSavePatient } from "../api/patients";
import { fullName } from "../lib/format";
import { STATUS_DOT_COLOR, STATUS_TAG_STYLE } from "../lib/status";

interface Props {
  patient: Patient;
  /** Called instead of saving when Active is chosen but the record is incomplete. */
  onNeedsDetails: (patient: Patient) => void;
}

const menuItems: MenuProps["items"] = STATUSES.map((status) => ({
  key: status,
  label: STATUS_LABELS[status],
  // The outer span takes Ant Design's icon sizing, so the dot inside stays round.
  icon: (
    <span aria-hidden>
      <span className="dot" style={{ background: STATUS_DOT_COLOR[status] }} />
    </span>
  ),
}));

/** The status tag as a menu: changing status is one click, wherever the patient appears. */
export function StatusMenu({ patient, onNeedsDetails }: Props) {
  const { message } = App.useApp();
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
        onSuccess: () => message.success(`${fullName(patient)} moved to ${STATUS_LABELS[status]}`),
        onError: (error) => message.error(error.message),
      },
    );
  }

  return (
    <Dropdown
      trigger={["click"]}
      autoFocus
      menu={{
        items: menuItems,
        selectable: true,
        selectedKeys: [patient.status],
        onClick: ({ key }) => choose(key as Status),
      }}
    >
      <button
        type="button"
        className="status-trigger"
        disabled={save.isPending}
        aria-label={`Status: ${STATUS_LABELS[patient.status]}. Change status`}
      >
        <Tag variant="outlined" className="status-tag" style={STATUS_TAG_STYLE[patient.status]}>
          {STATUS_LABELS[patient.status]}
          <DownOutlined className="status-caret" />
        </Tag>
      </button>
    </Dropdown>
  );
}
