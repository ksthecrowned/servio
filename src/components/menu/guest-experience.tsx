"use client";

import {
  ArrowLeft,
  Baby,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Droplets,
  GlassWater,
  Menu as MenuIcon,
  MessageCircleQuestion,
  MoreHorizontal,
  ReceiptText,
  Send,
  Sparkles,
  TriangleAlert,
  Utensils,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { listTableOrders, type TableOrder } from "@/app/actions/orders";
import { listTableRequests, requestWaiterAssistance, type TableRequest } from "@/app/actions/waiter-requests";
import { requestDetail, requestPhase, requestTitle } from "@/lib/request-status";
import type { MenuItemForCart } from "@/lib/cart-types";
import { DishCard, FeaturedCard } from "@/components/menu/dish-card";
import { CartScreen, DishOrderPanel, GuestCartBar, TableOrders, useQuickAdd } from "@/components/menu/guest-ordering";
import { MenuHeader } from "@/components/menu/menu-header";
import { MenuHero } from "@/components/menu/menu-hero";
import { formatCurrency } from "@/lib/currency";
import { bellCount, featuredDishes, opensSheetOnQuickAdd } from "@/lib/guest-ui";

type View = "menu" | "detail" | "cart" | "call" | "water" | "bill" | "other" | "question" | "requests";
type Dish = MenuItemForCart & { categoryName: string };
type Category = { id: string; name: string; menu_items: MenuItemForCart[] };

const TYPE_TITLE: Record<string, string> = {
  call_waiter: "Appeler un serveur",
  water: "Demander de l’eau",
  bill: "Demander l’addition",
  cutlery: "Demander des couverts",
  other: "Autre demande",
};

function formatPrice(price: number) {
  return formatCurrency(price);
}

function tableLine(label?: string | null) {
  if (!label) return null;
  return /^table\b/i.test(label) ? label : `Table ${label}`;
}

function clock(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function Btn({
  children,
  onClick,
  variant = "primary",
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
}) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`btn btn-${variant}`}>
      {children}
    </button>
  );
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
  const [view, setView] = useState<View>("menu");
  const [dish, setDish] = useState<Dish | null>(null);
  const [requests, setRequests] = useState<TableRequest[]>([]);
  const [orders, setOrders] = useState<TableOrder[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const quickAdd = useQuickAdd();
  // Where the guest was on the menu, to come back there from a dish.
  const menuScroll = useRef(0);

  const dishes = useMemo(
    () => categories.flatMap((category) => category.menu_items.map((item) => ({ ...item, categoryName: category.name }))),
    [categories],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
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
    const timer = setInterval(load, 4000);
    return () => {
      cancel = true;
      clearInterval(timer);
    };
  }, [branchId, tableId]);

  const navigate = (next: View) => {
    if (view === "menu") menuScroll.current = window.scrollY;
    setView(next);
    if (next === "menu") {
      // Back on the menu: return to where the guest was once it has rendered.
      requestAnimationFrame(() => window.scrollTo({ top: menuScroll.current }));
    } else {
      window.scrollTo({ top: 0 });
    }
  };

  const openDish = (item: Dish) => {
    setDish(item);
    navigate("detail");
  };

  const badge = bellCount(requests, orders);

  async function send(type: string, title: string, note?: string) {
    if (requests.some((request) => !request.resolved_at && request.type === type && (request.note ?? "") === (note ?? ""))) {
      setToast("Cette demande est déjà en cours");
      navigate("requests");
      return;
    }
    const result = await requestWaiterAssistance(branchId, tableId, type, note);
    if (result.error) {
      setToast(result.error);
      return;
    }
    setRequests(await listTableRequests(branchId, tableId));
    setToast("Demande envoyée");
    navigate("requests");
    void title;
  }

  return (
    <>
      {toast ? (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          <span>{toast}</span>
        </div>
      ) : null}

      <MenuHeader
        restaurant={restaurant}
        tableLine={tableLine(tableLabel) ?? "Table"}
        badge={badge}
        onBell={() => navigate("requests")}
        searchOpen={searchOpen}
        query={query}
        onSearchOpen={() => {
          if (view !== "menu") navigate("menu");
          setSearchOpen(true);
        }}
        onSearchClose={() => {
          setSearchOpen(false);
          setQuery("");
        }}
        onQuery={setQuery}
      />

      {view === "menu" && (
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
      )}
      {view === "detail" && dish && (
        <DishDetail
          key={dish.id}
          dish={dish}
          back={() => navigate("menu")}
          ask={() => navigate("question")}
          added={() => {
            setToast("Ajouté au panier");
            navigate("menu");
          }}
        />
      )}
      {view === "call" && (
        <CallScreen
          active={requests.some((request) => request.type === "call_waiter" && !request.resolved_at)}
          confirm={() => void send("call_waiter", "Appeler un serveur")}
          menu={() => navigate("menu")}
          tableLabel={tableLabel}
        />
      )}
      {view === "water" && (
        <WaterScreen
          submit={(value) => void send("water", "Demander de l’eau", value)}
          menu={() => navigate("menu")}
          tableLabel={tableLabel}
        />
      )}
      {view === "bill" && (
        <BillScreen
          submit={() => void send("bill", "Demander l’addition")}
          menu={() => navigate("menu")}
          tableLabel={tableLabel}
        />
      )}
      {view === "other" && (
        <OtherScreen
          submit={(type, note) => void send(type, TYPE_TITLE[type] ?? "Autre demande", note)}
          menu={() => navigate("menu")}
          tableLabel={tableLabel}
        />
      )}
      {view === "question" && dish && (
        <QuestionScreen
          dish={dish}
          submit={(question) =>
            void send("other", "Question sur un plat", `Question sur un plat · ${dish.name} · ${question}`)
          }
          back={() => navigate("detail")}
          menu={() => navigate("menu")}
          tableLabel={tableLabel}
        />
      )}
      {view === "cart" && (
        <CartScreen
          restaurantSlug={restaurantSlug}
          branchSlug={branchSlug}
          tableId={tableId}
          menu={() => navigate("menu")}
        />
      )}
      {view === "requests" && (
        <RequestsScreen
          requests={requests}
          orders={orders}
          restaurantSlug={restaurantSlug}
          branchSlug={branchSlug}
          navigate={navigate}
          tableLabel={tableLabel}
        />
      )}

      {view === "menu" || view === "requests" ? <GuestCartBar onOpen={() => navigate("cart")} /> : null}
    </>
  );
}

/** Service shortcuts, shown in "Mon suivi" until the service sheet (§9). */
function ServiceActions({ navigate }: { navigate: (view: View) => void }) {
  return (
    <section className="service-actions">
      <h2 className="list-title">Que souhaitez-vous ?</h2>
      <div className="action-grid">
        <Action icon={<BellRing />} label="Appeler un serveur" onClick={() => navigate("call")} />
        <Action icon={<GlassWater />} label="Demander de l’eau" onClick={() => navigate("water")} />
        <Action icon={<ReceiptText />} label="Demander l’addition" onClick={() => navigate("bill")} />
        <Action icon={<MoreHorizontal />} label="Couverts / autre" onClick={() => navigate("other")} />
      </div>
    </section>
  );
}

function Action({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" className="action-row" onClick={onClick}>
      <span className="action-icon">{icon}</span>
      <span>{label}</span>
      <ChevronRight size={18} />
    </button>
  );
}

function plural(count: number, word: string) {
  return `${count} ${word}${count > 1 ? "s" : ""}`;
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
  restaurant: { name: string; cuisine_type: string | null; cover_image_url: string | null };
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

  // Highlight the pill of the category being read.
  useEffect(() => {
    if (needle) return;
    const nodes = sections
      .map((section) => document.getElementById(`cat-${section.id}`))
      .filter((node): node is HTMLElement => node !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length === 0) {
          // Back above the first category: "Tout" again.
          if (nodes[0] && nodes[0].getBoundingClientRect().top > 130) setActive("all");
          return;
        }
        const top = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        setActive(top.target.id.slice(4));
      },
      // A section counts as read while it crosses the band under the pills.
      { rootMargin: "-130px 0px -55% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [sections, needle]);

  // Keep the active pill in view without moving the page.
  useEffect(() => {
    const strip = pills.current;
    const pill = strip?.querySelector<HTMLElement>(`[data-pill="${active}"]`);
    if (!strip || !pill) return;
    strip.scrollTo({ left: pill.offsetLeft - strip.clientWidth / 2 + pill.clientWidth / 2, behavior: "smooth" });
  }, [active]);

  function jump(id: string) {
    setActive(id);
    const target =
      id === "all" ? document.getElementById("menu-start") : document.getElementById(`cat-${id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const subtitle = [restaurant.cuisine_type, tableLine(tableLabel)].filter(Boolean).join(" · ");

  return (
    <div className="menu-page">
      <MenuHero restaurant={{ ...restaurant }} subtitle={subtitle} rating={rating} />

      <div id="menu-start" className="category-pills" ref={pills} role="tablist" aria-label="Catégories">
        <button
          type="button"
          role="tab"
          data-pill="all"
          aria-selected={active === "all"}
          className={active === "all" ? "active" : ""}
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
            className={active === section.id ? "active" : ""}
            onClick={() => jump(section.id)}
          >
            {section.name}
          </button>
        ))}
      </div>

      {needle ? (
        <section className="menu-section">
          <div className="menu-section-heading">
            <h2>Recherche « {query.trim()} »</h2>
            <span>{plural(results.length, "résultat")}</span>
          </div>
          {results.length ? (
            <div className="dish-grid">
              {results.map((item) => (
                <DishCard key={item.id} dish={item} onOpen={() => openDish(item)} onQuickAdd={() => quickAdd(item)} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>Aucun résultat</h3>
              <p>Essayez un autre nom ou parcourez nos catégories.</p>
            </div>
          )}
        </section>
      ) : (
        <>
          {featured.length > 0 ? (
            <section className="menu-section">
              <div className="menu-section-heading">
                <h2>
                  <Sparkles size={16} aria-hidden /> Sélection du moment
                </h2>
              </div>
              <div className="featured-row">
                {featured.map((item) => (
                  <FeaturedCard key={item.id} dish={item} onOpen={() => openDish(item)} />
                ))}
              </div>
            </section>
          ) : null}

          {sections.map((section) => (
            <section key={section.id} id={`cat-${section.id}`} className="menu-section">
              <div className="menu-section-heading">
                <h2>{section.name}</h2>
                <span>{plural(section.dishes.length, "plat")}</span>
              </div>
              <div className="dish-grid">
                {section.dishes.map((item) => (
                  <DishCard key={item.id} dish={item} onOpen={() => openDish(item)} onQuickAdd={() => quickAdd(item)} />
                ))}
              </div>
            </section>
          ))}

          {sections.length === 0 ? (
            <div className="empty-state">
              <h3>Le menu arrive bientôt</h3>
              <p>Aucun plat n’est encore en ligne. Un serveur peut vous présenter la carte.</p>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function DishDetail({
  dish,
  back,
  ask,
  added,
}: {
  dish: Dish;
  back: () => void;
  ask: () => void;
  added: () => void;
}) {
  return (
    <div className="dish-detail animate-in">
      <div className="detail-image">
        {dish.image_url ? <img src={dish.image_url} alt={dish.name} /> : <span className="dish-photo" />}
        <button type="button" className="floating-back" onClick={back} aria-label="Retour au menu">
          <ArrowLeft />
        </button>
        {dish.is_bestseller ? <span className="image-label">Recommandé</span> : null}
      </div>
      <div className="detail-body">
        <p className="eyebrow">{dish.categoryName}</p>
        <h1>{dish.name}</h1>
        <div className="detail-price">
          <strong>{formatPrice(dish.base_price)}</strong>
          <span className={`status-badge ${dish.is_available ? "success" : "pending"}`}>
            {dish.is_available ? "Disponible" : "Indisponible"}
          </span>
        </div>
        {dish.description ? <p className="lead">{dish.description}</p> : null}
        {dish.is_available ? <DishOrderPanel dish={dish} onAdded={added} /> : null}
        <div className="detail-actions">
          <Btn variant="secondary" onClick={ask}>
            <MessageCircleQuestion size={19} /> Poser une question au serveur
          </Btn>
          <Btn variant="ghost" onClick={back}>
            <MenuIcon size={19} /> Retour au menu
          </Btn>
        </div>
      </div>
    </div>
  );
}

function ServiceLayout({
  icon,
  title,
  copy,
  children,
  menu,
  tableLabel,
}: {
  icon: ReactNode;
  title: string;
  copy: string;
  children: ReactNode;
  menu: () => void;
  tableLabel?: string | null;
}) {
  return (
    <div className="screen service-screen animate-in">
      <div className="service-icon">{icon}</div>
      <p className="eyebrow">{tableLine(tableLabel)?.toUpperCase() ?? "TABLE"}</p>
      <h1>{title}</h1>
      <p className="service-copy">{copy}</p>
      {children}
      <Btn variant="ghost" onClick={menu}>
        <MenuIcon size={19} /> Retour au menu
      </Btn>
    </div>
  );
}

function CallScreen({
  active,
  confirm,
  menu,
  tableLabel,
}: {
  active: boolean;
  confirm: () => void;
  menu: () => void;
  tableLabel?: string | null;
}) {
  return (
    <ServiceLayout
      icon={active ? <BellRing /> : <Bell />}
      title={active ? "Serveur déjà prévenu" : "Appeler un serveur"}
      copy={active ? "Votre demande est actuellement en cours de traitement." : "Un serveur va venir à votre table."}
      menu={menu}
      tableLabel={tableLabel}
    >
      {active ? (
        <div className="info-band">
          <Clock3 /> Demande en cours
        </div>
      ) : (
        <Btn onClick={confirm}>
          <BellRing size={19} /> Confirmer l’appel
        </Btn>
      )}
    </ServiceLayout>
  );
}

function WaterScreen({
  submit,
  menu,
  tableLabel,
}: {
  submit: (value: string) => void;
  menu: () => void;
  tableLabel?: string | null;
}) {
  const [value, setValue] = useState("Eau plate");
  return (
    <ServiceLayout
      icon={<GlassWater />}
      title="Demander de l’eau"
      copy="Précisez votre préférence pour aider notre équipe."
      menu={menu}
      tableLabel={tableLabel}
    >
      <div className="choice-list">
        {["Eau plate", "Eau gazeuse", "Peu importe"].map((option) => (
          <button
            key={option}
            type="button"
            className={value === option ? "selected" : ""}
            onClick={() => setValue(option)}
          >
            <span>{option}</span>
            <span className="radio">{value === option ? <Check size={16} /> : null}</span>
          </button>
        ))}
      </div>
      <Btn onClick={() => submit(value)}>
        <Send size={19} /> Envoyer la demande
      </Btn>
    </ServiceLayout>
  );
}

function BillScreen({
  submit,
  menu,
  tableLabel,
}: {
  submit: () => void;
  menu: () => void;
  tableLabel?: string | null;
}) {
  return (
    <ServiceLayout
      icon={<ReceiptText />}
      title="Demander l’addition"
      copy="Souhaitez-vous demander l’addition à votre serveur ?"
      menu={menu}
      tableLabel={tableLabel}
    >
      <div className="quiet-card">
        <ReceiptText />
        <span>
          <strong>Règlement à table</strong>
          <small>Votre serveur viendra vous voir.</small>
        </span>
      </div>
      <Btn onClick={submit}>Demander l’addition</Btn>
    </ServiceLayout>
  );
}

function OtherScreen({
  submit,
  menu,
  tableLabel,
}: {
  submit: (type: string, note?: string) => void;
  menu: () => void;
  tableLabel?: string | null;
}) {
  const [selected, setSelected] = useState("");
  const [note, setNote] = useState("");
  const options = [
    { name: "Demander des couverts", type: "cutlery", icon: <Utensils /> },
    { name: "Demander une chaise bébé", type: "other", icon: <Baby /> },
    { name: "Signaler un problème", type: "other", icon: <TriangleAlert /> },
    { name: "Autre demande", type: "other", icon: <MoreHorizontal /> },
  ];
  const current = options.find((option) => option.name === selected);

  return (
    <ServiceLayout
      icon={<Sparkles />}
      title="Autres demandes"
      copy="Comment pouvons-nous rendre votre moment plus agréable ?"
      menu={menu}
      tableLabel={tableLabel}
    >
      <div className="other-list">
        {options.map((option) => (
          <button
            key={option.name}
            type="button"
            className={selected === option.name ? "selected" : ""}
            onClick={() => setSelected(option.name)}
          >
            {option.icon}
            <span>{option.name}</span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
      {selected ? (
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={selected === "Autre demande" ? "Décrivez votre demande…" : "Ajouter une précision (facultatif)"}
          aria-label="Précision de la demande"
        />
      ) : null}
      <Btn
        disabled={!current || (selected === "Autre demande" && !note.trim())}
        onClick={() => current && submit(current.type, [current.name, note.trim()].filter(Boolean).join(" · "))}
      >
        <Send size={19} /> Envoyer
      </Btn>
    </ServiceLayout>
  );
}

function QuestionScreen({
  dish,
  submit,
  back,
  menu,
  tableLabel,
}: {
  dish: Dish;
  submit: (question: string) => void;
  back: () => void;
  menu: () => void;
  tableLabel?: string | null;
}) {
  const [question, setQuestion] = useState("");
  return (
    <ServiceLayout
      icon={<MessageCircleQuestion />}
      title="Une question sur ce plat ?"
      copy={dish.name}
      menu={menu}
      tableLabel={tableLabel}
    >
      <button type="button" className="mini-dish" onClick={back}>
        {dish.image_url ? <img src={dish.image_url} alt="" /> : <span className="dish-photo-thumb" />}
        <span>
          <strong>{dish.name}</strong>
          <small>{formatPrice(dish.base_price)}</small>
        </span>
      </button>
      <label className="field-label">
        Votre question
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ex. : Est-il possible de retirer les produits laitiers ?"
        />
      </label>
      <Btn disabled={!question.trim()} onClick={() => submit(question.trim())}>
        <Send size={19} /> Envoyer la question
      </Btn>
    </ServiceLayout>
  );
}

function RequestsScreen({
  requests,
  orders,
  restaurantSlug,
  branchSlug,
  navigate,
  tableLabel,
}: {
  requests: TableRequest[];
  orders: TableOrder[];
  restaurantSlug: string;
  branchSlug: string;
  navigate: (view: View) => void;
  tableLabel?: string | null;
}) {
  const menu = () => navigate("menu");
  return (
    <div className="screen requests-screen animate-in">
      <div className="page-heading">
        <p className="eyebrow">SESSION{tableLine(tableLabel) ? ` · ${tableLine(tableLabel)?.toUpperCase()}` : ""}</p>
        <h1>Service & suivi</h1>
        <p>Appelez l’équipe et suivez vos commandes pendant le repas.</p>
      </div>
      <ServiceActions navigate={navigate} />
      <TableOrders orders={orders} restaurantSlug={restaurantSlug} branchSlug={branchSlug} />
      <div className="requests-list">
        {requests.length > 0 && orders.length > 0 ? <h2 className="list-title">Mes demandes</h2> : null}
        {requests.length ? (
          requests.map((request) => {
            const title = requestTitle(request.type, request.note);
            const detail = requestDetail(request.note);
            const phase = requestPhase(request);
            const step = phase === "done" ? 2 : phase === "active" ? 1 : 0;
            return (
              <article className="request-item" key={request.id}>
                <div className="request-top">
                  <span className="request-icon">
                    {request.type === "water" ? (
                      <Droplets size={18} />
                    ) : request.type === "bill" ? (
                      <ReceiptText size={18} />
                    ) : title.startsWith("Question") ? (
                      <MessageCircleQuestion size={18} />
                    ) : (
                      <Bell size={18} />
                    )}
                  </span>
                  <span>
                    <strong>{title}</strong>
                    {detail ? <small>{detail}</small> : null}
                    <em>{clock(request.created_at)}</em>
                  </span>
                  <span className={`status-badge ${phase === "done" ? "success" : phase === "active" ? "active" : "pending"}`}>
                    {phase === "done" ? "Terminée" : phase === "active" ? "Prise en charge" : "En attente"}
                  </span>
                </div>
                <div className="timeline">
                  {["Envoyée", "Prise en charge", "Terminée"].map((label, index) => {
                    const reached = index <= step;
                    return (
                      <div className={reached ? "done" : ""} key={label}>
                        <span>{reached ? <Check size={10} /> : null}</span>
                        <small>{label}</small>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <h3>Rien pour l’instant</h3>
            <p>Vos commandes et demandes de service apparaîtront ici.</p>
          </div>
        ) : null}
      </div>
      <Btn variant="secondary" onClick={menu}>
        <MenuIcon size={19} /> Voir le menu
      </Btn>
    </div>
  );
}
