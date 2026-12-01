/**
 * Soft post-onboarding checklist (PRD §9) derived from live data — no DB todo state.
 */

export type SetupStepId =
  | "tables"
  | "menu"
  | "branding"
  | "offers"
  | "qr"
  | "go_live";

export type SetupStep = {
  id: SetupStepId;
  label: string;
  href: string;
  done: boolean;
  optional?: boolean;
};

export type SetupChecklistInput = {
  tableCount: number;
  menuItemCount: number;
  hasBranding: boolean;
  offerCount: number;
};

export function buildSetupChecklist(input: SetupChecklistInput): SetupStep[] {
  const tablesDone = input.tableCount > 0;
  const menuDone = input.menuItemCount > 0;
  const brandingDone = input.hasBranding;
  const offersDone = input.offerCount > 0;
  const qrDone = tablesDone;
  const requiredDone = tablesDone && menuDone && brandingDone;

  return [
    {
      id: "tables",
      label: "Ajouter des tables",
      href: "/dashboard/tables",
      done: tablesDone,
    },
    {
      id: "menu",
      label: "Créer le menu",
      href: "/dashboard/menu",
      done: menuDone,
    },
    {
      id: "branding",
      label: "Logo ou couverture",
      href: "/dashboard/settings",
      done: brandingDone,
    },
    {
      id: "offers",
      label: "Ajouter une offre",
      href: "/dashboard/offers",
      done: offersDone,
      optional: true,
    },
    {
      id: "qr",
      label: "Imprimer les QR codes",
      href: "/dashboard/qr",
      done: qrDone,
    },
    {
      id: "go_live",
      label: "Prêt à ouvrir",
      href: "/dashboard/qr",
      done: requiredDone,
    },
  ];
}

export function setupChecklistComplete(steps: SetupStep[]): boolean {
  return steps.filter((step) => !step.optional).every((step) => step.done);
}
