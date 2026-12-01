"use client";

import { deleteMenuItem } from "@/app/actions/menu";
import { ConfirmActionDialog } from "@/components/dashboard/confirm-action-dialog";

export function DeleteMenuItemButton({
  itemId,
  itemName,
}: {
  itemId: string;
  itemName: string;
}) {
  return (
    <ConfirmActionDialog
      triggerLabel="Supprimer"
      triggerVariant="ghost"
      title={`Supprimer « ${itemName} » ?`}
      description="Le plat disparaîtra du menu. S’il a déjà été commandé, la suppression sera refusée — masquez-le plutôt."
      confirmLabel="Supprimer"
      onConfirm={async () => {
        const result = await deleteMenuItem(itemId);
        return result.error;
      }}
    />
  );
}
