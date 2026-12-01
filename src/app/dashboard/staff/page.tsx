import QRCode from "qrcode";

import { AddStaffForm } from "@/components/dashboard/add-staff-form";
import { InviteManagerForm } from "@/components/dashboard/invite-manager-form";
import { NoBranchCallout } from "@/components/dashboard/no-branch-callout";
import { RemoveManagerButton } from "@/components/dashboard/remove-manager-button";
import { StaffActiveToggle } from "@/components/dashboard/staff-active-toggle";
import { StaffLoginCard } from "@/components/dashboard/staff-login-card";
import { StaffResetPinDialog } from "@/components/dashboard/staff-reset-pin-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { appUrl } from "@/lib/app-url";
import { ROLE_LABEL } from "@/lib/labels";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";

export default async function StaffPage() {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const loginUrl = `${appUrl()}/staff?r=${restaurant.restaurantSlug}`;
  const loginQr = await QRCode.toDataURL(loginUrl, { margin: 1, width: 220 });

  const [{ data: branches }, { data: staff }, { data: members }] = await Promise.all([
    supabase.from("branches").select("id, name").eq("restaurant_id", restaurant.restaurantId),
    supabase
      .from("staff")
      .select("id, name, role, is_active, branches!staff_branch_id_fkey(name)")
      .eq("restaurant_id", restaurant.restaurantId)
      .order("created_at", { ascending: false }),
    supabase
      .from("restaurant_members")
      .select("id, role, user_id")
      .eq("restaurant_id", restaurant.restaurantId)
      .order("created_at", { ascending: true }),
  ]);

  const memberUserIds = (members ?? []).map((member) => member.user_id);
  const { data: profiles } =
    memberUserIds.length > 0
      ? await supabase.from("profiles").select("id, full_name").in("id", memberUserIds)
      : { data: [] as { id: string; full_name: string | null }[] };

  const profileName = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));
  const dashboardMembers = (members ?? []).filter(
    (member) => member.role === "owner" || member.role === "manager",
  );
  const managerCount = dashboardMembers.filter((member) => member.role === "manager").length;
  const canInvite = restaurant.role === "owner" || restaurant.role === "manager";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Personnel</h1>
        <p className="text-muted-foreground">
          Les serveurs, la cuisine et la caisse se connectent avec leur rôle et un code PIN.
          Les gérants accèdent au tableau de bord par e-mail.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Connexion du personnel</CardTitle>
          <CardDescription>Comment votre équipe accède à Servio depuis son propre téléphone.</CardDescription>
        </CardHeader>
        <CardContent>
          <StaffLoginCard
            loginUrl={loginUrl}
            qrDataUrl={loginQr}
            restaurantCode={restaurant.restaurantSlug}
          />
        </CardContent>
      </Card>

      {canInvite ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Gérants (tableau de bord)</CardTitle>
            <CardDescription>
              Invitation par e-mail. Le gérant configure le menu, les tables et le personnel — pas
              besoin de PIN.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <InviteManagerForm />
            <div className="flex flex-col gap-2">
              {dashboardMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between border-b py-2 last:border-0"
                >
                  <div>
                    <p className="font-medium">{profileName.get(member.user_id) ?? "Compte"}</p>
                    <p className="text-xs text-muted-foreground">{ROLE_LABEL[member.role]}</p>
                  </div>
                  {member.role === "manager" && restaurant.role === "owner" ? (
                    <RemoveManagerButton memberId={member.id} />
                  ) : null}
                </div>
              ))}
              {managerCount === 0 ? (
                <p className="text-sm text-muted-foreground">Aucun gérant invité pour l’instant.</p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ajouter un membre de salle</CardTitle>
          <CardDescription>
            Rôles PIN uniquement (serveur, cuisine, caisse). Pour un accès tableau de bord, utilisez
            l’invitation gérant ci-dessus.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {branches && branches.length > 0 ? (
            <AddStaffForm branches={branches} />
          ) : (
            <NoBranchCallout description="Créez une succursale avant d’ajouter du personnel." />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Équipe de salle</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {(staff ?? []).map((member) => (
            <div key={member.id} className="flex items-center justify-between border-b py-2 last:border-0">
              <div>
                <p className="font-medium">{member.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(member.branches as unknown as { name: string } | null)?.name}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Badge variant="outline">{ROLE_LABEL[member.role]}</Badge>
                {!member.is_active && <Badge variant="destructive">Désactivé</Badge>}
                <StaffResetPinDialog staffId={member.id} staffName={member.name} />
                <StaffActiveToggle staffId={member.id} isActive={member.is_active} />
              </div>
            </div>
          ))}
          {(!staff || staff.length === 0) && (
            <p className="text-sm text-muted-foreground">Aucun membre pour l’instant.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
