import { describe, it, expect } from "vitest";
import {
  appointmentPolicyLines, healthMedicalCsvValue, parsePractitioners, pickOptions,
  serialisePractitioners, MEDICAL_AID_OPTIONS,
} from "./healthMedical";
import { getCSVHeadersForCategory, getCategorySpecificFields, getUniversalCSVHeaders } from "./categoryFields";
import { getFieldReference } from "./listingFieldOptions";

describe("Health & Medical fields", () => {
  it("reads practitioners as Name|Title pairs separated by ||", () => {
    expect(parsePractitioners("Dr Jane Smith|General Practitioner||John Dube|Physiotherapist||Sam Nel")).toEqual([
      { name: "Dr Jane Smith", title: "General Practitioner" },
      { name: "John Dube", title: "Physiotherapist" },
      { name: "Sam Nel", title: "" },
    ]);
  });

  it("writes practitioners back in the same one-cell format", () => {
    const cell = "Dr Jane Smith|General Practitioner||John Dube|Physiotherapist";
    expect(serialisePractitioners(parsePractitioners(cell))).toBe(cell);
    expect(serialisePractitioners([{ name: " ", title: "Dentist" }])).toBeNull();
  });

  it("accepts only the listed medical aid, consultation and patient options", () => {
    expect(healthMedicalCsvValue("medical_aid", ["claim back", "Direct Billing"])).toEqual({ value: ["Direct Billing", "Claim Back"] });
    expect(healthMedicalCsvValue("consultation_options", ["in person", "ONLINE", "home visits"])).toEqual({ value: ["In-person", "Online", "Home Visits"] });
    expect(healthMedicalCsvValue("patients", ["Babies", "Seniors"])).toEqual({ value: ["Babies", "Seniors"] });
    expect(healthMedicalCsvValue("patients", ["Babies", "Pets"])).toHaveProperty("error");
    expect(pickOptions(["Cash"], MEDICAL_AID_OPTIONS).invalid).toEqual(["Cash"]);
  });

  it("allows one appointment policy only", () => {
    expect(healthMedicalCsvValue("appointment_policy", "walk-ins welcome")).toEqual({ value: "Walk-ins Welcome" });
    expect(healthMedicalCsvValue("appointment_policy", "Both")).toEqual({ value: "Both" });
    expect(healthMedicalCsvValue("appointment_policy", "Appointment Only|Both")).toHaveProperty("error");
    expect(healthMedicalCsvValue("appointment_policy", null)).toEqual({ value: null });
  });

  it("keeps services as free text", () => {
    expect(healthMedicalCsvValue("services", ["X-rays", " Vaccinations ", "x-rays"])).toEqual({ value: ["X-rays", "Vaccinations"] });
  });

  it("shows Both as appointments and walk-ins", () => {
    expect(appointmentPolicyLines("Both")).toEqual(["By Appointment", "Walk-ins Welcome"]);
    expect(appointmentPolicyLines("Appointment Only")).toEqual(["Appointment Only"]);
    expect(appointmentPolicyLines(null)).toEqual([]);
  });

  it("puts the six columns on the Health & Medical sheet only, in the requested order", () => {
    expect(getCSVHeadersForCategory("Health & Medical")).toEqual([
      "title", "card_primary_subcategory", "subcategories",
      "practitioners", "medical_aid", "consultation_options", "patients", "appointment_policy", "services",
    ]);
    expect(getCategorySpecificFields("Health & Medical")).toContain("practitioners");
    expect(getCSVHeadersForCategory("Wellness & Beauty")).not.toContain("medical_aid");
    expect(getUniversalCSVHeaders()).not.toContain("services");
    expect(getFieldReference("practitioners")).toContain("Name|Title||Name 2|Title 2");
    expect(getFieldReference("appointment_policy")).toContain("Walk-ins Welcome");
  });
});
