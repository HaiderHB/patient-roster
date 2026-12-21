import { useState } from "react";
import type { Patient } from "@shared";
import { PatientFormPanel } from "./PatientFormPanel";

interface PanelState {
  /** Counts openings. Used as the panel's key, so each opening gets a fresh form. */
  run: number;
  open: boolean;
  patient?: Patient;
  wantsActive?: boolean;
}

/**
 * State for the add/edit panel. Returns the panel to render and a function
 * that opens it: for a new patient, to edit one, or to complete a record
 * that someone tried to mark Active.
 */
export function usePatientPanel() {
  const [state, setState] = useState<PanelState>({ run: 0, open: false });

  const openPanel = (patient?: Patient, wantsActive = false) =>
    setState((current) => ({ run: current.run + 1, open: true, patient, wantsActive }));

  // Closing keeps the patient in state so the title doesn't change while the drawer slides away.
  const closePanel = () => setState((current) => ({ ...current, open: false }));

  const panel = (
    <PatientFormPanel
      key={state.run}
      open={state.open}
      onClose={closePanel}
      patient={state.patient}
      wantsActive={state.wantsActive}
    />
  );

  return { panel, openPanel };
}
