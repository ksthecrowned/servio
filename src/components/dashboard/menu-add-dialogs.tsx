"use client";

import { AddCategoryForm } from "@/components/dashboard/add-category-form";
import { AddItemForm } from "@/components/dashboard/add-item-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function MenuAddDialogs({
  categories,
  restaurantId,
}: {
  categories: { id: string; name: string }[];
  restaurantId: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="outline">
            + Catégorie
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter une catégorie</DialogTitle>
          </DialogHeader>
          <AddCategoryForm />
        </DialogContent>
      </Dialog>

      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" disabled={categories.length === 0}>
            + Plat
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un plat</DialogTitle>
          </DialogHeader>
          {categories.length > 0 ? (
            <AddItemForm categories={categories} restaurantId={restaurantId} />
          ) : (
            <p className="text-sm text-muted-foreground">Créez d’abord une catégorie.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
