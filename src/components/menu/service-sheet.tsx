"use client";

import {
  Baby,
  Bell,
  BellRing,
  Check,
  ChevronRight,
  Clock3,
  Droplets,
  GlassWater,
  MessageCircleQuestion,
  MoreHorizontal,
  ReceiptText,
  Send,
  TriangleAlert,
  Utensils,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import type { TableOrder } from "@/app/actions/orders";
import type { TableRequest } from "@/app/actions/waiter-requests";
import { BottomSheet } from "@/components/menu/bottom-sheet";
import { isOrderInProgress } from "@/components/menu/guest-ordering";
import { OrderStatusStepper } from "@/components/menu/order-status-stepper";
import { formatCurrency } from "@/lib/currency";
import { GUEST_CTA, GUEST_CTA_GHOST, GUEST_CTA_SECONDARY, GUEST_TEXTAREA } from "@/lib/guest-styles";
import { ORDER_STATUS_LABEL } from "@/lib/labels";
import { requestDetail, requestPhase, requestTitle } from "@/lib/request-status";
import { cn } from "@/lib/utils";

type Tab = "requests" | "orders";
type Panel = "home" | "call" | "water" | "bill" | "other";

function clock(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function tableLine(label?: string | null) {
  if (!label) return null;
  return /^table\b/i.test(label) ? label : `Table ${label}`;
}

/** Service & tracking sheet (§8 / §9). */
export function ServiceSheet({
  open,
  onClose,
  tab,
  onTab,
  requests,
  orders,
  restaurantSlug,
  branchSlug,
  tableLabel,
  onSend,
  initialPanel = "home",
}: {
  open: boolean;
  onClose: () => void;
  tab: Tab;
  onTab: (tab: Tab) => void;
  requests: TableRequest[];
  orders: TableOrder[];
  restaurantSlug: string;
  branchSlug: string;
  tableLabel?: string | null;
  onSend: (type: string, note?: string) => Promise<void>;
  initialPanel?: Panel;
}) {
  const [panel, setPanel] = useState<Panel>(initialPanel);

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        setPanel("home");
        onClose();
      }}
      title="Service & suivi"
    >
      <div className="px-5 pb-6">
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
          {(
            [
              { id: "requests" as const, label: "Demandes" },
              { id: "orders" as const, label: "Mes commandes" },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={tab === option.id}
              onClick={() => {
                onTab(option.id);
                setPanel("home");
              }}
              className={cn(
                "rounded-full px-2 py-2 text-sm font-medium transition-all",
                tab === option.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {tab === "orders" ? (
          <OrdersTab orders={orders} restaurantSlug={restaurantSlug} branchSlug={branchSlug} tableLabel={tableLabel} />
        ) : panel === "home" ? (
          <RequestsHome
            requests={requests}
            onPick={setPanel}
          />
        ) : panel === "call" ? (
          <CallPanel
            active={requests.some((r) => r.type === "call_waiter" && !r.resolved_at)}
            onConfirm={() => void onSend("call_waiter")}
            onBack={() => setPanel("home")}
          />
        ) : panel === "water" ? (
          <WaterPanel onSubmit={(note) => void onSend("water", note)} onBack={() => setPanel("home")} />
        ) : panel === "bill" ? (
          <BillPanel onConfirm={() => void onSend("bill")} onBack={() => setPanel("home")} />
        ) : (
          <OtherPanel
            onSubmit={(type, note) => void onSend(type, note)}
            onBack={() => setPanel("home")}
          />
        )}
      </div>
    </BottomSheet>
  );
}

function ActionRow({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 border-b border-border py-3.5 text-left font-semibold transition-colors hover:bg-muted/40"
    >
      <span className="grid size-10 place-items-center rounded-full bg-secondary text-primary">{icon}</span>
      <span className="flex-1">{label}</span>
      <ChevronRight size={18} className="text-muted-foreground" />
    </button>
  );
}

function RequestsHome({
  requests,
  onPick,
}: {
  requests: TableRequest[];
  onPick: (panel: Panel) => void;
}) {
  return (
    <div>
      <h3 className="mb-1 text-sm font-bold">Que souhaitez-vous ?</h3>
      <div className="border-t border-border">
        <ActionRow icon={<BellRing size={18} />} label="Appeler un serveur" onClick={() => onPick("call")} />
        <ActionRow icon={<GlassWater size={18} />} label="Demander de l'eau" onClick={() => onPick("water")} />
        <ActionRow icon={<ReceiptText size={18} />} label="Demander l'addition" onClick={() => onPick("bill")} />
        <ActionRow icon={<MoreHorizontal size={18} />} label="Couverts / autre" onClick={() => onPick("other")} />
      </div>

      {requests.length > 0 ? (
        <div className="mt-5">
          <p className="mb-3 text-center text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Demandes en cours
          </p>
          <div className="space-y-2">
            {requests.map((request) => {
              const title = requestTitle(request.type, request.note);
              const detail = requestDetail(request.note);
              const phase = requestPhase(request);
              return (
                <article
                  key={request.id}
                  className="flex items-center gap-3 rounded-xl border border-border/70 bg-card px-3 py-3"
                >
                  <span className="grid size-9 place-items-center rounded-full bg-muted text-primary">
                    {request.type === "water" ? (
                      <Droplets size={16} />
                    ) : request.type === "bill" ? (
                      <ReceiptText size={16} />
                    ) : title.startsWith("Question") ? (
                      <MessageCircleQuestion size={16} />
                    ) : (
                      <Bell size={16} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm">{title}</strong>
                    {detail ? <small className="block truncate text-xs text-muted-foreground">{detail}</small> : null}
                    <em className="block text-[11px] not-italic text-muted-foreground">il y a · {clock(request.created_at)}</em>
                  </span>
                  <span
                    className={cn(
                      "size-2.5 shrink-0 rounded-full",
                      phase === "done" ? "bg-emerald-500" : phase === "active" ? "bg-amber-400" : "bg-muted-foreground/40",
                    )}
                    title={phase === "done" ? "Résolu" : phase === "active" ? "En cours" : "En attente"}
                  />
                </article>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CallPanel({
  active,
  onConfirm,
  onBack,
}: {
  active: boolean;
  onConfirm: () => void;
  onBack: () => void;
}) {
  return (
    <div className="space-y-4 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-primary">
        {active ? <BellRing size={24} /> : <Bell size={24} />}
      </div>
      <div>
        <h3 className="font-[family-name:var(--font-display)] text-xl font-bold">
          {active ? "Serveur déjà prévenu" : "Appeler un serveur"}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {active ? "Votre demande est en cours de traitement." : "Un serveur va venir à votre table."}
        </p>
      </div>
      {active ? (
        <div className="flex items-center justify-center gap-2 rounded-xl bg-muted px-3 py-2.5 text-sm">
          <Clock3 size={16} /> Demande en cours
        </div>
      ) : (
        <button type="button" className={GUEST_CTA} onClick={onConfirm}>
          <BellRing size={18} /> Confirmer l&apos;appel
        </button>
      )}
      <button type="button" className={GUEST_CTA_GHOST} onClick={onBack}>
        Annuler
      </button>
    </div>
  );
}

function WaterPanel({ onSubmit, onBack }: { onSubmit: (note: string) => void; onBack: () => void }) {
  const [value, setValue] = useState("Eau plate");
  return (
    <div className="space-y-4">
      <div className="text-center">
        <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-secondary text-primary">
          <GlassWater size={24} />
        </div>
        <h3 className="font-[family-name:var(--font-display)] text-xl font-bold">Demander de l&apos;eau</h3>
      </div>
      <div className="grid gap-2">
        {["Eau plate", "Eau gazeuse", "Peu importe"].map((option) => (
          <button
            key={option}
            type="button"
            className={cn(
              "flex items-center justify-between rounded-xl border px-3.5 py-3 text-left font-semibold",
              value === option ? "border-primary bg-primary/5" : "border-border",
            )}
            onClick={() => setValue(option)}
          >
            <span>{option}</span>
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full border",
                value === option ? "border-primary bg-primary text-primary-foreground" : "border-border",
              )}
            >
              {value === option ? <Check size={12} /> : null}
            </span>
          </button>
        ))}
      </div>
      <button type="button" className={GUEST_CTA} onClick={() => onSubmit(value)}>
        <Send size={18} /> Envoyer
      </button>
      <button type="button" className={GUEST_CTA_GHOST} onClick={onBack}>
        Annuler
      </button>
    </div>
  );
}

function BillPanel({ onConfirm, onBack }: { onConfirm: () => void; onBack: () => void }) {
  return (
    <div className="space-y-4 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-secondary text-primary">
        <ReceiptText size={24} />
      </div>
      <div>
        <h3 className="font-[family-name:var(--font-display)] text-xl font-bold">Demander l&apos;addition</h3>
        <p className="mt-1 text-sm text-muted-foreground">Votre serveur viendra encaisser.</p>
      </div>
      <button type="button" className={GUEST_CTA} onClick={onConfirm}>
        Confirmer
      </button>
      <button type="button" className={GUEST_CTA_GHOST} onClick={onBack}>
        Annuler
      </button>
    </div>
  );
}

function OtherPanel({
  onSubmit,
  onBack,
}: {
  onSubmit: (type: string, note?: string) => void;
  onBack: () => void;
}) {
  const [selected, setSelected] = useState("");
  const [note, setNote] = useState("");
  const options = [
    { name: "Couverts", type: "cutlery", icon: <Utensils size={18} /> },
    { name: "Chaise bébé", type: "other", icon: <Baby size={18} /> },
    { name: "Problème", type: "other", icon: <TriangleAlert size={18} /> },
    { name: "Autre", type: "other", icon: <MoreHorizontal size={18} /> },
  ];
  const current = options.find((o) => o.name === selected);

  return (
    <div className="space-y-4">
      <div className="text-center">
        <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-secondary text-primary">
          <MoreHorizontal size={24} />
        </div>
        <h3 className="font-[family-name:var(--font-display)] text-xl font-bold">Autre demande</h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.name}
            type="button"
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold",
              selected === option.name ? "border-primary bg-primary text-primary-foreground" : "border-border",
            )}
            onClick={() => setSelected(option.name)}
          >
            {option.icon}
            {option.name}
          </button>
        ))}
      </div>
      {selected === "Autre" || selected ? (
        <textarea
          className={GUEST_TEXTAREA}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={selected === "Autre" ? "Décrivez votre demande…" : "Précision (facultatif)"}
        />
      ) : null}
      <button
        type="button"
        className={GUEST_CTA}
        disabled={!current || (selected === "Autre" && !note.trim())}
        onClick={() => current && onSubmit(current.type, [current.name, note.trim()].filter(Boolean).join(" · "))}
      >
        <Send size={18} /> Envoyer
      </button>
      <button type="button" className={GUEST_CTA_GHOST} onClick={onBack}>
        Annuler
      </button>
    </div>
  );
}

function OrdersTab({
  orders,
  restaurantSlug,
  branchSlug,
  tableLabel,
}: {
  orders: TableOrder[];
  restaurantSlug: string;
  branchSlug: string;
  tableLabel?: string | null;
}) {
  if (orders.length === 0) {
    return (
      <div className="py-10 text-center text-muted-foreground">
        <p className="font-[family-name:var(--font-display)] text-xl font-bold text-foreground">Aucune commande</p>
        <p className="mt-1 text-sm">Vos commandes actives apparaîtront ici.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <article key={order.id} className="rounded-[1.25rem] border border-border/70 bg-card p-4 shadow-sm">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div>
              <strong className="text-sm font-bold">
                Commande · {tableLine(tableLabel) ?? "Table"}
              </strong>
              <p className="text-xs text-muted-foreground">n° {order.order_number}</p>
            </div>
            <time className="text-xs text-muted-foreground">{clock(order.created_at)}</time>
          </div>
          <OrderStatusStepper status={order.status} />
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-sm font-bold">
            <span>Total</span>
            <span className="text-primary">{formatCurrency(order.total_amount)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-bold",
                isOrderInProgress(order) ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
              )}
            >
              {ORDER_STATUS_LABEL[order.status]}
            </span>
            <Link
              href={`/menu/${restaurantSlug}/${branchSlug}/order/${order.id}`}
              className={cn(GUEST_CTA_SECONDARY, "w-auto px-4 py-2 text-xs")}
            >
              Détails
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
