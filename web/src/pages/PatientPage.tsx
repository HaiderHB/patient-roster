import { ArrowLeftOutlined, EditOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Descriptions, Flex, Skeleton } from "antd";
import { Link, useParams } from "react-router";
import { describeMissing, formatAge, formatUsDate } from "@shared";
import { ApiError } from "../api/client";
import { usePatient } from "../api/patients";
import { Notice } from "../components/States";
import { StatusMenu } from "../components/StatusMenu";
import { StatusTimeline } from "../components/StatusTimeline";
import { usePatientPanel } from "../components/usePatientPanel";
import { addressLines, fullName } from "../lib/format";

const notEntered = <span className="muted">Not entered yet</span>;

export function PatientPage() {
  const { id = "" } = useParams();
  const { data, isPending, isError, error, refetch } = usePatient(id);
  const { panel, openPanel } = usePatientPanel();

  if (isPending) {
    return (
      <div role="status" aria-label="Loading patient">
        <Skeleton active paragraph={{ rows: 6 }} />
      </div>
    );
  }
  if (isError) {
    return error instanceof ApiError && error.status === 404 ? (
      <Notice title="Patient not found" body="The link may be wrong." linkLabel="Go to all patients" linkTo="/" />
    ) : (
      <Notice title="This patient didn't load" body={error.message} actionLabel="Try again" onAction={() => void refetch()} />
    );
  }

  const { patient, statusHistory } = data;
  const address = addressLines(patient.address);
  // A churned record is closed, so nothing is being asked of it.
  const missing = patient.status === "churned" ? null : describeMissing(patient);

  return (
    <>
      <Link to="/" className="back-link">
        <ArrowLeftOutlined />
        All patients
      </Link>

      <div className="patient-head">
        <div>
          <h1 className="page-title">{fullName(patient)}</h1>
          <div className="muted">
            {patient.dateOfBirth
              ? `Age ${formatAge(patient.dateOfBirth)}, born ${formatUsDate(patient.dateOfBirth)}`
              : "Date of birth not entered yet"}
          </div>
        </div>
        <Flex align="center" gap={12}>
          <StatusMenu patient={patient} onNeedsDetails={(p) => openPanel(p, true)} />
          <Button icon={<EditOutlined />} onClick={() => openPanel(patient)}>
            Edit
          </Button>
        </Flex>
      </div>

      {missing && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title={`This record needs a ${missing} before the patient can be Active.`}
          action={
            <Button size="small" onClick={() => openPanel(patient)}>
              Add details
            </Button>
          }
        />
      )}

      <div className="patient-columns">
        <Card size="small" title={<h2 className="card-title">Details</h2>}>
          <Descriptions
            column={1}
            styles={{ label: { width: 140 } }}
            items={[
              { key: "name", label: "Legal name", children: fullName(patient) },
              {
                key: "dateOfBirth",
                label: "Date of birth",
                children: patient.dateOfBirth ? formatUsDate(patient.dateOfBirth) : notEntered,
              },
              {
                key: "address",
                label: "Address",
                children:
                  address.length > 0 ? (
                    <div>
                      {address.map((line) => (
                        <div key={line}>{line}</div>
                      ))}
                    </div>
                  ) : (
                    notEntered
                  ),
              },
            ]}
          />
        </Card>

        <Card size="small" title={<h2 className="card-title">Status history</h2>}>
          <StatusTimeline history={statusHistory} />
        </Card>
      </div>

      {panel}
    </>
  );
}
