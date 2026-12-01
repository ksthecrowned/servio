-- Allergènes + composition des plats (SPECS §4).

alter table menu_items
  add column if not exists ingredients text;

create table if not exists allergens (
  id   smallint primary key,
  name text not null,
  icon text
);

create table if not exists menu_item_allergens (
  menu_item_id uuid not null references menu_items(id) on delete cascade,
  allergen_id  smallint not null references allergens(id) on delete cascade,
  primary key (menu_item_id, allergen_id)
);

insert into allergens (id, name, icon) values
  (1,  'Gluten', '🌾'),
  (2,  'Crustacés', '🦐'),
  (3,  'Œufs', '🥚'),
  (4,  'Poisson', '🐟'),
  (5,  'Arachides', '🥜'),
  (6,  'Soja', '🫘'),
  (7,  'Lait', '🥛'),
  (8,  'Fruits à coque', '🌰'),
  (9,  'Céleri', '🥬'),
  (10, 'Moutarde', '🟡'),
  (11, 'Graines de sésame', '⚪'),
  (12, 'Anhydride sulfureux', '🍷'),
  (13, 'Lupin', '🌸'),
  (14, 'Mollusques', '🦑')
on conflict (id) do update
  set name = excluded.name,
      icon = excluded.icon;

alter table allergens enable row level security;
alter table menu_item_allergens enable row level security;

create policy "allergens_public_read" on allergens for select
  using (true);

create policy "menu_item_allergens_public_read" on menu_item_allergens for select
  using (true);

create policy "menu_item_allergens_member_manage" on menu_item_allergens for all
  using (
    private.is_restaurant_member((select restaurant_id from menu_items where id = menu_item_id))
    or private.is_platform_admin()
  )
  with check (
    private.is_restaurant_member((select restaurant_id from menu_items where id = menu_item_id))
    or private.is_platform_admin()
  );

create index if not exists menu_item_allergens_allergen_id_idx
  on menu_item_allergens (allergen_id);
