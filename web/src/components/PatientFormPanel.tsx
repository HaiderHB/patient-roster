import { Alert, App, Button, Col, Drawer, Flex, Form, Input, Radio, Row, Select, type InputRef } from "antd";
import { useId, useRef, useState, type ChangeEvent } from "react";
import {
  formatAge,
  formatUsDate,
  parseUsDate,
  STATUS_LABELS,
  STATUSES,
  todayIso,
  toPatientInput,
  US_STATES,
  validatePatientInput,
  type Patient,
  type PatientInput,
  type Status,
} from "@shared";
import { ApiError } from "../api/client";
import { useSavePatient } from "../api/patients";
import { changedFields, fullName } from "../lib/format";

interface Props {
  open: boolean;
  onClose: () => void;
  /** The patient to edit. Leave out to add a new one. */
  patient?: Patient;
  /** Set when someone tried to mark an incomplete record Active: the form opens on what is missing. */
  wantsActive?: boolean;
}

/** What the inputs hold: plain strings, with the date as the person typed it. */
interface Values {
  firstName: string;
  middleName: string;
  lastName: string;
  dateOfBirth: string;
  status: Status;
  line1: string;
  line2: string;
  city: string;
  state: string;
  zip: string;
}

/** Where each input's error lives in the shared validation result. */
const ERROR_PATH: Record<keyof Values, string> = {
  firstName: "firstName",
  middleName: "middleName",
  lastName: "lastName",
  dateOfBirth: "dateOfBirth",
  status: "status",
  line1: "address.line1",
  line2: "address.line2",
  city: "address.city",
  state: "address.state",
  zip: "address.zip",
};

const BLANK: Values = {
  firstName: "",
  middleName: "",
  lastName: "",
  dateOfBirth: "",
  status: "inquiry",
  line1: "",
  line2: "",
  city: "",
  state: "",
  zip: "",
};

const STATUS_OPTIONS = STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }));
const STATE_OPTIONS = US_STATES.map(([value, label]) => ({ value: value as string, label: label as string }));

function valuesFrom(patient: Patient): Values {
  return {
    firstName: patient.firstName,
    middleName: patient.middleName ?? "",
    lastName: patient.lastName,
    dateOfBirth: patient.dateOfBirth ? formatUsDate(patient.dateOfBirth) : "",
    status: patient.status,
    line1: patient.address.line1 ?? "",
    line2: patient.address.line2 ?? "",
    city: patient.address.city ?? "",
    state: patient.address.state ?? "",
    zip: patient.address.zip ?? "",
  };
}

/** Runs the shared rules over the form. Returns the clean input, or the errors by path. */
function check(values: Values): { input: PatientInput | null; errors: Record<string, string> } {
  const typedDate = values.dateOfBirth.trim();
  const dateOfBirth = typedDate === "" ? null : parseUsDate(typedDate);

  const result = validatePatientInput({
    firstName: values.firstName,
    middleName: values.middleName,
    lastName: values.lastName,
    dateOfBirth,
    status: values.status,
    address: { line1: values.line1, line2: values.line2, city: values.city, state: values.state, zip: values.zip },
  });

  const errors = result.ok ? {} : { ...result.fields };
  // Something was typed but it is not a date. Say that, rather than "missing".
  if (typedDate !== "" && dateOfBirth === null) {
    errors.dateOfBirth = "Enter the date as MM/DD/YYYY, like 04/09/2019";
  }
  const hasErrors = Object.keys(errors).length > 0;
  return { input: result.ok && !hasErrors ? result.value : null, errors };
}

/**
 * The add and edit form, in a drawer over the page.
 *
 * The form keeps its own state and validates with the shared rules, the same
 * ones the API applies. Ant Design's Form is used for layout and error display
 * only. Give the panel a new `key` each time it opens so it starts clean
 * (usePatientPanel does this).
 */
export function PatientFormPanel({ open, onClose, patient, wantsActive }: Props) {
  const formId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<InputRef>(null);
  const { message } = App.useApp();
  const save = useSavePatient();
  // One panel saves once. This is set the moment a save starts and cleared only if it fails: a second
  // Enter can arrive before the button shows as busy, or while the saved panel is still sliding away.
  const saving = useRef(false);

  const [values, setValues] = useState<Values>(() => {
    const initial = patient ? valuesFrom(patient) : BLANK;
    return wantsActive ? { ...initial, status: "active" } : initial;
  });
  const [touched, setTouched] = useState<ReadonlySet<keyof Values>>(new Set());
  // When opened to complete a record, show what is missing straight away.
  const [showAllErrors, setShowAllErrors] = useState(Boolean(wantsActive));
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [hasEdits, setHasEdits] = useState(false);
  // False while the panel slides in, so the second click of a double-click on the button that opened it is ignored.
  const [settled, setSettled] = useState(false);

  const { input, errors } = check(values);
  const typedDob = parseUsDate(values.dateOfBirth);
  const age = typedDob && typedDob <= todayIso() ? formatAge(typedDob) : null;

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      bodyRef.current?.querySelector<HTMLElement>(".ant-form-item-has-error input")?.focus(),
    );

  function set(name: keyof Values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setServerErrors(({ [ERROR_PATH[name]]: _cleared, ...rest }) => rest);
    setHasEdits(true);
  }

  const touch = (name: keyof Values) => setTouched((current) => new Set(current).add(name));

  function errorFor(name: keyof Values): string | undefined {
    const path = ERROR_PATH[name];
    if (serverErrors[path]) return serverErrors[path];
    return showAllErrors || touched.has(name) ? errors[path] : undefined;
  }

  /** Props for the Form.Item around a field: which input the label is for, and the error under it. */
  function item(name: keyof Values) {
    const error = errorFor(name);
    return { htmlFor: `${formId}-${name}`, validateStatus: error ? ("error" as const) : undefined, help: error };
  }

  /** Props for a text input: its value, handlers and id. */
  function text(name: keyof Values) {
    return {
      id: `${formId}-${name}`,
      value: values[name],
      onChange: (event: ChangeEvent<HTMLInputElement>) => set(name, event.target.value),
      onBlur: () => touch(name),
      "aria-invalid": errorFor(name) ? (true as const) : undefined,
      autoComplete: "off",
    };
  }

  function handleSubmit() {
    if (saving.current) return;
    setShowAllErrors(true);
    setFormError(null);
    if (!input) {
      focusFirstError();
      return;
    }

    // Editing sends only what changed. Nothing changed means nothing to send.
    const changes = patient ? changedFields(toPatientInput(patient), input) : input;
    if (patient && Object.keys(changes).length === 0) {
      onClose();
      return;
    }

    saving.current = true;
    save.mutate(
      { id: patient?.id, changes },
      {
        onSuccess: (saved) => {
          message.success(patient ? "Changes saved" : `${fullName(saved)} added`);
          onClose();
        },
        onError: (error) => {
          saving.current = false;
          if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
            setServerErrors(error.fields);
            focusFirstError();
          } else {
            setFormError(error.message);
          }
        },
      },
    );
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size={600}
      title={patient ? `Edit ${fullName(patient)}` : "Add a patient"}
      // A half-typed form should not vanish because of a stray click outside it or a stray Escape.
      mask={{ closable: settled && !hasEdits }}
      keyboard={!hasEdits}
      afterOpenChange={(opened) => {
        setSettled(opened);
        if (opened) wantsActive ? focusFirstError() : firstFieldRef.current?.focus();
      }}
      footer={
        <Flex justify="end" gap={8}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" form={formId} loading={save.isPending}>
            {patient ? "Save changes" : "Add patient"}
          </Button>
        </Flex>
      }
    >
      <div ref={bodyRef}>
        <Form id={formId} layout="vertical" requiredMark={false} onFinish={handleSubmit}>
          <p className="form-hint">
            {wantsActive
              ? "Fill in what is missing to mark this patient Active."
              : "An inquiry only needs a name. The rest is required before a patient can be Active."}
          </p>
          {formError && <Alert type="error" showIcon title={formError} style={{ marginBottom: 16 }} />}

          <fieldset className="form-section">
            <legend className="form-section-title">Legal name</legend>
            <p className="form-hint">As written on the insurance card. Insurers match claims on it.</p>
            <Row gutter={12}>
              <Col xs={24} sm={8}>
                <Form.Item label="First" {...item("firstName")}>
                  <Input ref={firstFieldRef} {...text("firstName")} spellCheck={false} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={8}>
                <Form.Item label={<OptionalLabel>Middle</OptionalLabel>} {...item("middleName")}>
                  <Input {...text("middleName")} spellCheck={false} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={8}>
                <Form.Item label="Last" {...item("lastName")}>
                  <Input {...text("lastName")} spellCheck={false} />
                </Form.Item>
              </Col>
            </Row>
          </fieldset>

          <Form.Item label="Date of birth" extra={age ? `Age ${age}` : undefined} {...item("dateOfBirth")}>
            <Input
              {...text("dateOfBirth")}
              onBlur={() => {
                // Tidy what was typed (4/9/2019 becomes 04/09/2019) once the field is left.
                if (typedDob) set("dateOfBirth", formatUsDate(typedDob));
                touch("dateOfBirth");
              }}
              className="tabular"
              style={{ maxWidth: 180 }}
              placeholder="MM/DD/YYYY"
              inputMode="numeric"
            />
          </Form.Item>

          <fieldset className="form-section">
            <legend className="form-section-title" style={{ marginBottom: 8 }}>
              Status
            </legend>
            <Radio.Group
              optionType="button"
              buttonStyle="solid"
              options={STATUS_OPTIONS}
              value={values.status}
              onChange={(event) => set("status", event.target.value)}
            />
          </fieldset>

          <fieldset className="form-section">
            <legend className="form-section-title" style={{ marginBottom: 8 }}>
              Address
            </legend>
            <Form.Item label="Street" {...item("line1")}>
              <Input {...text("line1")} />
            </Form.Item>
            <Form.Item label={<OptionalLabel>Apartment or unit</OptionalLabel>} {...item("line2")}>
              <Input {...text("line2")} />
            </Form.Item>
            <Row gutter={12}>
              <Col xs={24} sm={10}>
                <Form.Item label="City" {...item("city")}>
                  <Input {...text("city")} />
                </Form.Item>
              </Col>
              <Col xs={14} sm={8}>
                <Form.Item label="State" {...item("state")}>
                  <Select
                    id={`${formId}-state`}
                    style={{ width: "100%" }}
                    placeholder="Select"
                    allowClear
                    options={STATE_OPTIONS}
                    value={values.state || undefined}
                    onChange={(value?: string) => set("state", value ?? "")}
                    onBlur={() => touch("state")}
                    // Typing "NJ" or "New Jersey" both find the state.
                    showSearch={{
                      filterOption: (typed, option) =>
                        `${option?.label} ${option?.value}`.toLowerCase().includes(typed.toLowerCase()),
                    }}
                  />
                </Form.Item>
              </Col>
              <Col xs={10} sm={6}>
                <Form.Item label="ZIP" {...item("zip")}>
                  <Input {...text("zip")} className="tabular" inputMode="numeric" maxLength={10} />
                </Form.Item>
              </Col>
            </Row>
          </fieldset>
        </Form>
      </div>
    </Drawer>
  );
}

function OptionalLabel({ children }: { children: string }) {
  return (
    <>
      {children}
      <span className="label-optional">Optional</span>
    </>
  );
}
