UPDATE site_config SET value = '[
  {"title":"Shop","links":[
    {"label":"Shop All","url":"/shop"},
    {"label":"Home Jersies","url":"/category/home-kits"},
    {"label":"Away Jersies","url":"/category/away-kits"},
    {"label":"Retro Classic","url":"/category/retro-classic"},
    {"label":"World Cup 2026","url":"/category/world-cup-2026"}
  ]},
  {"title":"Account","links":[
    {"label":"Profile","url":"/account/profile"},
    {"label":"Orders","url":"/account/orders"},
    {"label":"Wishlist","url":"/account/wishlist"},
    {"label":"Addresses","url":"/account/addresses"},
    {"label":"Cart","url":"/cart"}
  ]},
  {"title":"Help","links":[
    {"label":"About Us","url":"/pages/about"},
    {"label":"Contact Us","url":"/pages/contact"},
    {"label":"Shipping & Returns","url":"/pages/shipping"},
    {"label":"Size Guide","url":"/pages/size-guide"},
    {"label":"FAQ","url":"/faq"}
  ]}
]'::jsonb
WHERE key = 'footer_sections';