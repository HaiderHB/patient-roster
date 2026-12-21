import type { PatientInput, StateCode, Status } from "@shared";

/**
 * Fictional patients for the demo and for local development. Nobody here is real.
 *
 * It is one practice in northern New Jersey, so every ZIP starts with 0 (the
 * reason ZIP is stored as text). The set includes twins, siblings, two
 * unrelated families with the same surname, and records at every stage of
 * completeness.
 */

/** Each step is [status, days ago], oldest first. */
type Journey = [[Status, number], ...[Status, number][]];

export interface SeedPatient {
  details: Omit<PatientInput, "status">;
  journey: Journey;
}

type SeedAddress = [line1: string, line2: string | null, city: string, state: StateCode, zip: string | null];

function patient(
  [firstName, middleName, lastName]: [string, string | null, string],
  dateOfBirth: string | null,
  address: SeedAddress | null,
  journey: Journey,
): SeedPatient {
  const [line1 = null, line2 = null, city = null, state = null, zip = null] = address ?? [];
  return {
    details: { firstName, middleName, lastName, dateOfBirth, address: { line1, line2, city, state, zip } },
    journey,
  };
}

export const SEED_PATIENTS: SeedPatient[] = [
  // Active
  patient(["Leo", "James", "Park"], "2019-04-09", ["22 Birch Lane", "Apt 3", "Hoboken", "NJ", "07030"], [["inquiry", 210], ["onboarding", 196], ["active", 171]]),
  patient(["Amara", "Ngozi", "Eze"], "2018-11-23", ["140 Garden St", null, "Hoboken", "NJ", "07030"], [["inquiry", 330], ["onboarding", 318], ["active", 290]]),
  patient(["Mateo", "Alejandro", "Ramírez-Soto"], "2020-02-29", ["77 Palisade Ave", "Unit 2B", "Jersey City", "NJ", "07306"], [["inquiry", 150], ["onboarding", 139], ["active", 117]]),
  patient(["Sofia", null, "Ramírez-Soto"], "2017-08-14", ["77 Palisade Ave", "Unit 2B", "Jersey City", "NJ", "07306"], [["inquiry", 150], ["onboarding", 139], ["active", 110]]),
  patient(["Noah", null, "Bennett"], "2016-01-30", ["9 Orchard Ct", null, "Montclair", "NJ", "07042"], [["inquiry", 420], ["onboarding", 401], ["active", 380]]),
  patient(["Ava", "Grace", "Bennett"], "2021-06-17", ["9 Orchard Ct", null, "Montclair", "NJ", "07042"], [["inquiry", 95], ["onboarding", 84], ["active", 60]]),
  patient(["Eli", "Thomas", "Bennett"], "2021-06-17", ["9 Orchard Ct", null, "Montclair", "NJ", "07042"], [["inquiry", 95], ["onboarding", 84], ["active", 60]]),
  patient(["Priya", null, "Nair"], "2019-09-02", ["310 Monroe St", "Apt 5A", "Hoboken", "NJ", "07030"], [["inquiry", 260], ["onboarding", 244], ["active", 221]]),
  patient(["Jamal", "D.", "Carter"], "2015-03-11", ["58 Clinton Ave", null, "Newark", "NJ", "07102"], [["inquiry", 510], ["onboarding", 498], ["active", 470]]),
  patient(["Zoë", null, "O'Connell"], "2018-05-27", ["12 Willow Terrace", null, "Hoboken", "NJ", "07030"], [["inquiry", 180], ["onboarding", 166], ["active", 140]]),
  patient(["Daniel", null, "Kim"], "2020-12-05", ["401 Summit Ave", null, "Jersey City", "NJ", "07306"], [["inquiry", 75], ["onboarding", 62], ["active", 33]]),
  patient(["Hannah", "Ruth", "Rosenberg"], "2017-02-19", ["86 Park Pl", null, "Montclair", "NJ", "07042"], [["inquiry", 300], ["onboarding", 289], ["active", 262]]),
  patient(["Omar", null, "Haddad"], "2019-07-08", ["233 Bergenline Ave", "Apt 4", "Union City", "NJ", "07087"], [["inquiry", 128], ["onboarding", 115], ["active", 90]]),
  patient(["Lucía", null, "Fernández"], "2021-01-22", ["19 Avenue C", null, "Bayonne", "NJ", "07002"], [["inquiry", 66], ["onboarding", 51], ["active", 18]]),
  patient(["Ethan", null, "Walker"], "2014-10-03", ["705 Grand St", null, "Jersey City", "NJ", "07302"], [["inquiry", 640], ["onboarding", 628], ["active", 600]]),
  patient(["Mei Lin", null, "Zhang"], "2018-03-16", ["48 Paterson Plank Rd", null, "Secaucus", "NJ", "07094"], [["inquiry", 240], ["onboarding", 226], ["active", 199]]),
  patient(["Isaiah", null, "Thompson"], "2016-06-25", ["120 Broad St", "Apt 12", "Newark", "NJ", "07102"], [["inquiry", 370], ["onboarding", 355], ["active", 331]]),
  patient(["Anika", null, "Sharma"], "2020-08-30", ["15 Hudson Pl", null, "Hoboken", "NJ", "07030"], [["inquiry", 110], ["onboarding", 97], ["active", 71]]),
  patient(["Gabriel", null, "Santos"], "2019-12-12", ["62 Central Ave", null, "Jersey City", "NJ", "07306"], [["inquiry", 205], ["onboarding", 190], ["active", 163]]),
  patient(["Chloe", null, "Nguyen"], "2017-11-01", ["8 Maple Ct", null, "Secaucus", "NJ", "07094"], [["inquiry", 280], ["onboarding", 268], ["active", 240]]),
  patient(["Liam", null, "Nguyen"], "2022-04-18", ["301 Kennedy Blvd", null, "Bayonne", "NJ", "07002"], [["inquiry", 58], ["onboarding", 44], ["active", 9]]),
  patient(["Yusuf", null, "Ali"], "2015-09-09", ["44 Bloomfield Ave", null, "Montclair", "NJ", "07042"], [["inquiry", 450], ["onboarding", 436], ["active", 410]]),
  patient(["Nora", null, "Lindqvist"], "2021-03-03", ["500 Washington St", "Apt 9", "Hoboken", "NJ", "07030"], [["inquiry", 88], ["onboarding", 73], ["active", 47]]),

  // Onboarding, some still missing details
  patient(["Caleb", null, "Morris"], "2020-05-14", ["27 Prospect St", null, "Jersey City", "NJ", "07306"], [["inquiry", 38], ["onboarding", 24]]),
  patient(["Aaliyah", null, "Brooks"], "2018-12-20", ["93 Ferry St", null, "Newark", "NJ", "07105"], [["inquiry", 19], ["onboarding", 9]]),
  patient(["Theo", null, "Papadakis"], "2022-07-07", ["6 Garden Terrace", null, "Bayonne", "NJ", null], [["inquiry", 30], ["onboarding", 21]]),
  patient(["Ines", null, "Moreau"], "2019-01-15", ["71 Sip Ave", "Apt 2", "Jersey City", "NJ", "07306"], [["inquiry", 61], ["onboarding", 47]]),
  patient(["Samuel", null, "Adeyemi"], "2021-10-10", null, [["inquiry", 12], ["onboarding", 5]]),

  // Inquiries, from a first call with only a name to a complete record
  patient(["Ruby", null, "Castellano"], null, null, [["inquiry", 2]]),
  patient(["Jonah", null, "Weiss"], "2020-03-21", null, [["inquiry", 6]]),
  patient(["Ximena", null, "Flores"], null, null, [["inquiry", 15]]),
  patient(["Oliver", null, "Grant"], "2019-06-06", ["88 Valley Rd", null, "Montclair", "NJ", "07042"], [["inquiry", 1]]),
  patient(["Farah", null, "Qureshi"], null, null, [["inquiry", 27]]),
  patient(["Miles", null, "Jackson"], "2023-02-02", null, [["inquiry", 4]]),

  // Churned, including two who never started
  patient(["Tessa", null, "Albright"], "2013-08-19", ["14 Linden Ave", null, "Jersey City", "NJ", "07302"], [["inquiry", 600], ["onboarding", 588], ["active", 560], ["churned", 95]]),
  patient(["Marcus", null, "Hill"], "2012-04-04", ["250 Springfield Ave", null, "Newark", "NJ", "07102"], [["inquiry", 700], ["onboarding", 690], ["active", 665], ["churned", 210]]),
  patient(["Lena", null, "Kowalski"], "2016-09-27", ["37 Harrison Ave", null, "Montclair", "NJ", "07042"], [["inquiry", 300], ["onboarding", 285], ["active", 260], ["churned", 40]]),
  patient(["Arjun", null, "Mehta"], "2020-10-19", null, [["inquiry", 80], ["churned", 55]]),
  patient(["Grace", null, "Whitfield"], "2015-12-01", ["5 Castle Point Terrace", null, "Hoboken", "NJ", "07030"], [["inquiry", 520], ["onboarding", 505], ["active", 480], ["churned", 130]]),
  patient(["Diego", null, "Morales"], "2021-05-05", ["112 Avenue E", null, "Bayonne", "NJ", null], [["inquiry", 45], ["onboarding", 33], ["churned", 20]]),
];
