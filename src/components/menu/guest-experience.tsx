"use client";

import { CheckCircle2, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { listTableOrders, type TableOrder } from "@/app/actions/orders";
import { listTableRequests, requestWaiterAssistance, type TableRequest } from "@/app/actions/waiter-requests";
import { CartBar } from "@/components/menu/cart-bar";
import { CartSheet } from "@/components/menu/cart-sheet";
import { DishCard, FeaturedCard } from "@/components/menu/dish-card";
import { DishSheet } from "@/components/menu/dish-sheet";
import { useQuickAdd } from "@/components/menu/guest-ordering";
import { MenuHeader } from "@/components/menu/menu-header";
import { MenuHero } from "@/components/menu/menu-hero";
import { ServiceSheet } from "@/components/menu/service-sheet";
import type { MenuItemForCart } from "@/lib/cart-types";
import { bellCount, featuredDishes, opensSheetOnQuickAdd } from "@/lib/guest-ui";
import { GUEST_PILL, GUEST_PILL_ACTIVE } from "@/lib/guest-styles";
import { cn } from "@/lib/utils";

type Dish = MenuItemForCart & { categoryName: string };
type Category = { id: string; name: string; menu_items: MenuItemForCart[] };
type ServiceTab = "requests" | "orders";

function tableLine(label?: string | null) {
  if (!label) return null;
  return /^table\b/i.test(label) ? label : `Table ${label}`;
}

function plural(count: number, word: string) {
  return `${count} ${word}${count > 1 ? "s" : ""}`;
}

export function GuestExperience({
  restaurant,
  categories,
  tableLabel,
  restaurantSlug,
  branchSlug,
  branchId,
  tableId,
  rating,
}: {
  restaurant: {
    name: string;
    description: string | null;
    cuisine_type: string | null;
    logo_url: string | null;
    cover_image_url: string | null;
  };
  categories: Category[];
  tableLabel?: string | null;
  restaurantSlug: string;
  branchSlug: string;
  branchId: string;
  tableId: string;
  rating: number | null;
}) {
  const [dish, setDish] = useState<Dish | null>(null);
  const [dishOpen, setDishOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [serviceTab, setServiceTab] = useState<ServiceTab>("requests");
  const [requests, setRequests] = useState<TableRequest[]>([]);
  const [orders, setOrders] = useState<TableOrder[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const quickAdd = useQuickAdd();

  const dishes = useMemo(
    () => categories.flatMap((category) => category.menu_items.map((item) => ({ ...item, categoryName: category.name }))),
    [categories],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancel = false;
    const load = () => {
      void listTableRequests(branchId, tableId).then((rows) => {
        if (!cancel) setRequests(rows);
      });
      void listTableOrders(branchId, tableId).then((rows) => {
        if (!cancel) setOrders(rows);
      });
    };
    load();
    const timer = setInterval(load, 5000);
    return () => {
      cancel = true;
      clearInterval(timer);
    };
  }, [branchId, tableId]);

  const badge = bellCount(requests, orders);

  function openDish(item: Dish) {
    setDish(item);
    setDishOpen(true);
  }

  async function send(type: string, note?: string) {
    if (requests.some((request) => !request.resolved_at && request.type === type && (request.note ?? "") === (note ?? ""))) {
      setToast("Cette demande est déjà en cours");
      setServiceTab("requests");
      setServiceOpen(true);
      return;
    }
    const result = await requestWaiterAssistance(branchId, tableId, type, note);
    if (result.error) {
      setToast(result.error);
      return;
    }
    setRequests(await listTableRequests(branchId, tableId));
    setToast("Demande envoyée");
    setServiceTab("requests");
  }

  return (
    <>
      {toast ? (
        <div
          className="fixed top-3 left-1/2 z-60 flex w-[min(calc(100%-24px),480px)] -translate-x-1/2 animate-[guest-fade-up_0.35s_cubic-bezier(0.22,1,0.36,1)_both] items-center gap-2.5 rounded-2xl border border-foreground/8 bg-card/95 px-4 py-3.5 text-sm font-semibold shadow-[0_4px_16px_-8px_rgba(0,0,0,0.2)] backdrop-blur-xl"
          role="status"
        >
          <CheckCircle2 size={19} className="shrink-0 text-primary" />
          <span className="leading-snug">{toast}</span>
        </div>
      ) : null}

      <MenuHeader
        restaurant={restaurant}
        tableLine={tableLine(tableLabel) ?? "Table"}
        badge={badge}
        onBell={() => {
          setServiceTab(orders.some((o) => !["served", "completed", "cancelled"].includes(o.status)) ? "orders" : "requests");
          setServiceOpen(true);
        }}
        searchOpen={searchOpen}
        query={query}
        onSearchOpen={() => setSearchOpen(true)}
        onSearchClose={() => {
          setSearchOpen(false);
          setQuery("");
        }}
        onQuery={setQuery}
      />

      <MenuScreen
        restaurant={restaurant}
        tableLabel={tableLabel}
        rating={rating}
        categories={categories}
        dishes={dishes}
        query={query}
        openDish={openDish}
        quickAdd={(item) => {
          if (opensSheetOnQuickAdd(item)) {
            openDish(item);
            return;
          }
          quickAdd(item);
          setToast("Ajouté au panier");
        }}
      />

      <CartBar
        onOpen={() => setCartOpen(true)}
        obscured={dishOpen || cartOpen || serviceOpen}
      />

      <DishSheet
        dish={dish}
        open={dishOpen}
        onClose={() => setDishOpen(false)}
        onAdded={() => setToast("Ajouté au panier")}
        onAsk={() => {
          setDishOpen(false);
          setServiceTab("requests");
          setServiceOpen(true);
        }}
      />

      <CartSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        restaurantSlug={restaurantSlug}
        branchSlug={branchSlug}
        tableId={tableId}
        onOrdered={() => {
          setToast("Commande envoyée ✓ — La cuisine a reçu votre commande");
          setServiceTab("orders");
          void listTableOrders(branchId, tableId).then(setOrders);
        }}
      />

      <ServiceSheet
        open={serviceOpen}
        onClose={() => setServiceOpen(false)}
        tab={serviceTab}
        onTab={setServiceTab}
        requests={requests}
        orders={orders}
        restaurantSlug={restaurantSlug}
        branchSlug={branchSlug}
        tableLabel={tableLabel}
        onSend={send}
      />
    </>
  );
}

function MenuScreen({
  restaurant,
  tableLabel,
  rating,
  categories,
  dishes,
  query,
  openDish,
  quickAdd,
}: {
  restaurant: {
    name: string;
    cuisine_type: string | null;
    cover_image_url: string | null;
    logo_url: string | null;
  };
  tableLabel?: string | null;
  rating: number | null;
  categories: Category[];
  dishes: Dish[];
  query: string;
  openDish: (dish: Dish) => void;
  quickAdd: (dish: Dish) => void;
}) {
  const sections = useMemo(
    () =>
      categories
        .map((category) => ({ ...category, dishes: dishes.filter((dish) => dish.categoryName === category.name) }))
        .filter((category) => category.dishes.length > 0),
    [categories, dishes],
  );
  const featured = featuredDishes(dishes);
  const [active, setActive] = useState<string>("all");
  const pills = useRef<HTMLDivElement>(null);
  const needle = query.trim().toLowerCase();
  const results = needle
    ? dishes.filter((item) => `${item.name} ${item.description ?? ""}`.toLowerCase().includes(needle))
    : [];

  useEffect(() => {
    if (needle) return;
    const nodes = sections
      .map((section) => document.getElementById(`cat-${section.id}`))
      .filter((node): node is HTMLElement => node !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length === 0) {
          if (nodes[0] && nodes[0].getBoundingClientRect().top > 130) setActive("all");
          return;
        }
        const top = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        setActive(top.target.id.slice(4));
      },
      { rootMargin: "-130px 0px -55% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [sections, needle]);

  useEffect(() => {
    const strip = pills.current;
    const pill = strip?.querySelector<HTMLElement>(`[data-pill="${active}"]`);
    if (!strip || !pill) return;
    strip.scrollTo({ left: pill.offsetLeft - strip.clientWidth / 2 + pill.clientWidth / 2, behavior: "smooth" });
  }, [active]);

  function jump(id: string) {
    setActive(id);
    const target = id === "all" ? document.getElementById("menu-start") : document.getElementById(`cat-${id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const subtitle = [restaurant.cuisine_type, tableLine(tableLabel)].filter(Boolean).join(" · ");

  return (
    <div className="pb-6">
      <MenuHero restaurant={restaurant} subtitle={subtitle} rating={rating} />

      <div
        id="menu-start"
        className="sticky top-[70px] z-20 flex gap-2 overflow-x-auto border-b border-foreground/[0.05] bg-background/75 px-4 py-3.5 backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        ref={pills}
        role="tablist"
        aria-label="Catégories"
      >
        <button
          type="button"
          role="tab"
          data-pill="all"
          aria-selected={active === "all"}
          className={cn(GUEST_PILL, active === "all" && GUEST_PILL_ACTIVE)}
          onClick={() => jump("all")}
        >
          Tout
        </button>
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            role="tab"
            data-pill={section.id}
            aria-selected={active === section.id}
            className={cn(GUEST_PILL, active === section.id && GUEST_PILL_ACTIVE)}
            onClick={() => jump(section.id)}
          >
            {section.name}
          </button>
        ))}
      </div>

      {needle ? (
        <section className="scroll-mt-[130px] px-4 pt-7 pb-2">
          <SectionHeading title={`Recherche « ${query.trim()} »`} meta={plural(results.length, "résultat")} />
          {results.length ? (
            <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 min-[520px]:gap-5">
              {results.map((item, index) => (
                <DishCard
                  key={item.id}
                  dish={item}
                  index={index}
                  onOpen={() => openDish(item)}
                  onQuickAdd={() => quickAdd(item)}
                />
              ))}
            </div>
          ) : (
            <Empty title="Aucun résultat" copy="Essayez un autre nom ou parcourez nos catégories." />
          )}
        </section>
      ) : (
        <>
          {featured.length > 0 ? (
            <section className="scroll-mt-[130px] px-4 pt-7 pb-2">
              <SectionHeading
                title={
                  <>
                    <Sparkles size={15} className="text-[var(--copper)]" aria-hidden /> Sélection du moment
                  </>
                }
              />
              <div className="mx-[-16px] grid auto-cols-[78%] grid-flow-col gap-3.5 overflow-x-auto px-4 pt-1 pb-3 [scrollbar-width:none] snap-x snap-mandatory scroll-px-4 md:auto-cols-[48%] [&::-webkit-scrollbar]:hidden">
                {featured.map((item) => (
                  <FeaturedCard key={item.id} dish={item} onOpen={() => openDish(item)} />
                ))}
              </div>
            </section>
          ) : null}

          {sections.map((section) => (
            <section key={section.id} id={`cat-${section.id}`} className="scroll-mt-[130px] px-4 pt-8 pb-2">
              <SectionHeading title={section.name} meta={plural(section.dishes.length, "plat")} />
              <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 min-[520px]:gap-5">
                {section.dishes.map((item, index) => (
                  <DishCard
                    key={item.id}
                    dish={item}
                    index={index}
                    onOpen={() => openDish(item)}
                    onQuickAdd={() => quickAdd(item)}
                  />
                ))}
              </div>
            </section>
          ))}

          {sections.length === 0 ? (
            <Empty
              title="Le menu arrive bientôt"
              copy="Aucun plat n’est encore en ligne. Un serveur peut vous présenter la carte."
            />
          ) : null}
        </>
      )}
    </div>
  );
}

function SectionHeading({ title, meta }: { title: ReactNode; meta?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <h2 className="m-0 flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.35rem] font-semibold tracking-[-0.02em] leading-none">
        {title}
      </h2>
      {meta ? (
        <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold tracking-wide text-muted-foreground whitespace-nowrap">
          {meta}
        </span>
      ) : null}
    </div>
  );
}

function Empty({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="mx-1 my-6 rounded-[1.35rem] border border-dashed border-foreground/10 bg-card/60 px-6 py-12 text-center text-muted-foreground">
      <h3 className="m-0 font-[family-name:var(--font-display)] text-[1.65rem] font-semibold tracking-[-0.02em] text-foreground">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-[28ch] text-sm leading-relaxed">{copy}</p>
    </div>
  );
}
