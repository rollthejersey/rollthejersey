
ALTER TABLE public.categories ADD COLUMN sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE public.categories ADD COLUMN show_on_landing boolean NOT NULL DEFAULT true;
ALTER TABLE public.brands ADD COLUMN sort_order integer NOT NULL DEFAULT 0;
