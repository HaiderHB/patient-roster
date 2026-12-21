import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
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
import { StatusDot } from "./StatusBadge";
import { Button, inputClass } from "./ui";

interface Props {
  open: boolean;
  onClose: () => void;
  /** The patient to edit. Leave out to add a new one. */
  patient?: Patient;
  /** Set when someone tried to mark an incomplete record Active: the form opens on what is missing. */
  wantsActive?: boolean;
}

/** The add and edit form, as a panel that slides in over the page. */
export function PatientFormPanel({ open, onClose, patient, wantsActive }: Props) {
  // A half-typed form should not vanish because of a stray click outside it.
  const hasEdits = useRef(false);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/35 data-[state=open]:animate-fade-in" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={(event) => hasEdits.current && event.preventDefault()}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-surface shadow-2xl shadow-ink/20 data-[state=open]:animate-sheet-in"
        >
          <PatientForm
            patient={patient}
            wantsActive={wantsActive}
            onClose={onClose}
            onEdit={(edited) => (hasEdits.current = edited)}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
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

interface FormProps {
  patient?: Patient;
  wantsActive?: boolean;
  onClose: () => void;
  onEdit: (edited: boolean) => void;
}

function PatientForm({ patient, wantsActive, onClose, onEdit }: FormProps) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const save = useSavePatient();

  const [values, setValues] = useState<Values>(() => {
    const initial = patient ? valuesFrom(patient) : BLANK;
    return wantsActive ? { ...initial, status: "active" } : initial;
  });
  const [touched, setTouched] = useState<ReadonlySet<keyof Values>>(new Set());
  // When opened to complete a record, show what is missing straight away.
  const [showAllErrors, setShowAllErrors] = useState(Boolean(wantsActive));
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const { input, errors } = check(values);
  const typedDob = parseUsDate(values.dateOfBirth);
  const age = typedDob && typedDob <= todayIso() ? formatAge(typedDob) : null;

  const focusFirstError = () =>
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  useEffect(() => {
    onEdit(false);
    if (wantsActive) focusFirstError();
    // Runs once, when the panel opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function set(name: keyof Values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setServerErrors(({ [ERROR_PATH[name]]: _cleared, ...rest }) => rest);
    onEdit(true);
  }

  function errorFor(name: keyof Values): string | undefined {
    const path = ERROR_PATH[name];
    if (serverErrors[path]) return serverErrors[path];
    return showAllErrors || touched.has(name) ? errors[path] : undefined;
  }

  /** The props every text input and select shares: value, handlers and error wiring. */
  function bind(name: keyof Values) {
    const id = `${formId}-${name}`;
    const error = errorFor(name);
    return {
      id,
      name,
      value: values[name],
      onChange: (event: { target: { value: string } }) => set(name, event.target.value),
      onBlur: () => setTouched((current) => new Set(current).add(name)),
      "aria-invalid": error ? (true as const) : undefined,
      "aria-describedby": error ? `${id}-error` : undefined,
    };
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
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

    save.mutate(
      { id: patient?.id, changes },
      {
        onSuccess: (saved) => {
          toast.success(patient ? "Changes saved" : `${fullName(saved)} added`);
          onClose();
        },
        onError: (error) => {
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
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
        <div>
          <Dialog.Title className="text-xl font-semibold tracking-tight">
            {patient ? `Edit ${fullName(patient)}` : "Add a patient"}
          </Dialog.Title>
          <p className="mt-1 text-sm text-muted">
            {wantsActive
              ? "Fill in what is missing to mark this patient Active."
              : "An inquiry only needs a name. The rest is required before a patient can be Active."}
          </p>
        </div>
        <Dialog.Close className="rounded-md p-1.5 text-muted hover:bg-ground hover:text-ink" aria-label="Close">
          <X className="size-5" />
        </Dialog.Close>
      </header>

      <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-6 py-6">
        <fieldset>
          <legend className="font-semibold">Legal name</legend>
          <p className="mb-3 text-sm text-muted">As written on the insurance card. Insurers match claims on it.</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="First" {...fieldProps("firstName")}>
              <input {...bind("firstName")} className={inputClass} autoFocus={!wantsActive} autoComplete="off" spellCheck={false} />
            </Field>
            <Field label="Middle" optional {...fieldProps("middleName")}>
              <input {...bind("middleName")} className={inputClass} autoComplete="off" spellCheck={false} />
            </Field>
            <Field label="Last" {...fieldProps("lastName")}>
              <input {...bind("lastName")} className={inputClass} autoComplete="off" spellCheck={false} />
            </Field>
          </div>
        </fieldset>

        <Field label="Date of birth" hint={age ? `Age ${age}` : undefined} {...fieldProps("dateOfBirth")}>
          <input
            {...bind("dateOfBirth")}
            onBlur={() => {
              // Tidy what was typed (4/9/2019 becomes 04/09/2019) once the field is left.
              if (typedDob) set("dateOfBirth", formatUsDate(typedDob));
              setTouched((current) => new Set(current).add("dateOfBirth"));
            }}
            className={`${inputClass} max-w-44 tabular-nums`}
            placeholder="MM/DD/YYYY"
            inputMode="numeric"
            autoComplete="off"
          />
        </Field>

        <fieldset>
          <legend className="mb-2 font-semibold">Status</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STATUSES.map((status) => (
              <label
                key={status}
                className="flex cursor-pointer items-center gap-2 rounded-md border border-line-strong px-3 py-2.5 text-sm font-medium has-[:checked]:border-ink has-[:checked]:bg-ground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
              >
                <input
                  type="radio"
                  name="status"
                  value={status}
                  checked={values.status === status}
                  onChange={() => set("status", status)}
                  className="sr-only"
                />
                <StatusDot status={status} />
                {STATUS_LABELS[status]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-semibold">Address</legend>
          <div className="grid gap-4 sm:grid-cols-6">
            <Field label="Street" className="sm:col-span-6" {...fieldProps("line1")}>
              <input {...bind("line1")} className={inputClass} autoComplete="off" />
            </Field>
            <Field label="Apartment or unit" optional className="sm:col-span-6" {...fieldProps("line2")}>
              <input {...bind("line2")} className={inputClass} autoComplete="off" />
            </Field>
            <Field label="City" className="sm:col-span-3" {...fieldProps("city")}>
              <input {...bind("city")} className={inputClass} autoComplete="off" />
            </Field>
            <Field label="State" className="sm:col-span-2" {...fieldProps("state")}>
              <select {...bind("state")} className={inputClass}>
                <option value="">Select</option>
                {US_STATES.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="ZIP" className="sm:col-span-1" {...fieldProps("zip")}>
              <input {...bind("zip")} className={`${inputClass} tabular-nums`} inputMode="numeric" maxLength={10} autoComplete="off" />
            </Field>
          </div>
        </fieldset>
      </div>

      <footer className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
        {formError && (
          <p role="alert" className="mr-auto text-sm text-danger">
            {formError}
          </p>
        )}
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? "Saving" : patient ? "Save changes" : "Add patient"}
        </Button>
      </footer>
    </form>
  );

  /** Label wiring for a Field, matching the ids that bind() gives the input. */
  function fieldProps(name: keyof Values) {
    return { htmlFor: `${formId}-${name}`, error: errorFor(name) };
  }
}

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

/** A label, its input, and the error or hint underneath. */
function Field({ label, htmlFor, error, hint, optional, className = "", children }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-sm text-muted">{hint}</p>
      )}
    </div>
  );
}
