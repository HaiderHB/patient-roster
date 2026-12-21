import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Address, Patient, PatientInput, StatusChange } from "@shared";
import { api, ApiError } from "./client";

const keys = {
  all: ["patients"] as const,
  list: ["patients", "list"] as const,
  detail: (id: string) => ["patients", "detail", id] as const,
};

export interface PatientDetail {
  patient: Patient;
  statusHistory: StatusChange[];
}

/** Any subset of the entered fields; the address can be partial too. */
export type PatientPatch = Partial<Omit<PatientInput, "address">> & { address?: Partial<Address> };

export function usePatients() {
  return useQuery({
    queryKey: keys.list,
    queryFn: async () => (await api<{ patients: Patient[] }>("/patients")).patients,
  });
}

export function usePatient(id: string) {
  return useQuery({
    queryKey: keys.detail(id),
    queryFn: () => api<PatientDetail>(`/patients/${id}`),
    // A missing patient will still be missing on the next try.
    retry: (failures, error) => !(error instanceof ApiError && error.status === 404) && failures < 2,
  });
}

/** Creates a patient (no id) or changes one (with id). */
export function useSavePatient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id?: string; changes: PatientInput | PatientPatch }) =>
      id
        ? api<Patient>(`/patients/${id}`, { method: "PATCH", body: changes })
        : api<Patient>("/patients", { method: "POST", body: changes }),
    onSuccess: (saved) => {
      // Show the saved patient in the roster straight away, then refresh from the server.
      queryClient.setQueryData<Patient[]>(keys.list, (list) =>
        list?.some((p) => p.id === saved.id) ? list.map((p) => (p.id === saved.id ? saved : p)) : list,
      );
      void queryClient.invalidateQueries({ queryKey: keys.all });
    },
  });
}
