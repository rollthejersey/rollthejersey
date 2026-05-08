
CREATE TABLE public.payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  label text NOT NULL,
  description text,
  is_enabled boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view enabled payment methods"
ON public.payment_methods FOR SELECT
USING (is_enabled = true OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert payment methods"
ON public.payment_methods FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update payment methods"
ON public.payment_methods FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete payment methods"
ON public.payment_methods FOR DELETE
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER set_payment_methods_updated_at
BEFORE UPDATE ON public.payment_methods
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.payment_methods (key, label, description, is_enabled, sort_order) VALUES
  ('cod', 'Cash on Delivery', 'Pay with cash when your order is delivered. No advance payment required.', true, 1),
  ('mfs', 'Pay with MFS (bKash, Nagad, Visa, Mastercard)', 'Pay online via mobile financial services or card.', false, 2);

-- Update create_order: shipping outside Dhaka is 150 (was 110)
CREATE OR REPLACE FUNCTION public.create_order(_items jsonb, _shipping_address jsonb, _payment_method text DEFAULT 'cod'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _user_id uuid;
  _item record;
  _product record;
  _variant record;
  _unit_price numeric;
  _subtotal numeric := 0;
  _shipping numeric;
  _total numeric;
  _order_id uuid;
  _city text;
  _division text;
  _pm record;
BEGIN
  _user_id := auth.uid();
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _items IS NULL OR jsonb_array_length(_items) = 0 THEN
    RAISE EXCEPTION 'No items provided';
  END IF;

  -- Validate payment method is enabled
  SELECT * INTO _pm FROM public.payment_methods WHERE key = _payment_method;
  IF NOT FOUND OR NOT _pm.is_enabled THEN
    RAISE EXCEPTION 'Payment method % is not available', _payment_method;
  END IF;

  INSERT INTO orders (user_id, total, shipping_address, payment_method, status)
  VALUES (_user_id, 0, _shipping_address, _payment_method, 'pending')
  RETURNING id INTO _order_id;

  FOR _item IN SELECT * FROM jsonb_to_recordset(_items) AS x(product_id uuid, variant_id uuid, quantity int)
  LOOP
    IF _item.quantity IS NULL OR _item.quantity < 1 THEN
      RAISE EXCEPTION 'Invalid quantity for product %', _item.product_id;
    END IF;

    SELECT id, price, is_active, stock INTO _product
    FROM products WHERE id = _item.product_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found', _item.product_id;
    END IF;

    IF NOT _product.is_active THEN
      RAISE EXCEPTION 'Product % is not available', _item.product_id;
    END IF;

    _unit_price := _product.price;

    IF _item.variant_id IS NOT NULL THEN
      SELECT id, price, stock INTO _variant
      FROM product_variants
      WHERE id = _item.variant_id AND product_id = _item.product_id;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Variant % not found for product %', _item.variant_id, _item.product_id;
      END IF;

      IF _variant.price IS NOT NULL THEN
        _unit_price := _variant.price;
      END IF;
    END IF;

    INSERT INTO order_items (order_id, product_id, variant_id, quantity, unit_price)
    VALUES (_order_id, _item.product_id, _item.variant_id, _item.quantity, _unit_price);

    _subtotal := _subtotal + (_unit_price * _item.quantity);
  END LOOP;

  _city := lower(coalesce(_shipping_address->>'city', ''));
  _division := lower(coalesce(_shipping_address->>'division', ''));

  IF _city = 'dhaka' OR _division = 'dhaka' THEN
    _shipping := 80;
  ELSE
    _shipping := 150;
  END IF;

  _total := _subtotal + _shipping;

  UPDATE orders SET total = _total WHERE id = _order_id;

  DELETE FROM cart_items WHERE user_id = _user_id;

  RETURN jsonb_build_object('order_id', _order_id, 'total', _total, 'subtotal', _subtotal, 'shipping', _shipping);
END;
$function$;
