-- Create server-side order creation function
CREATE OR REPLACE FUNCTION public.create_order(
  _items jsonb,
  _shipping_address jsonb,
  _payment_method text DEFAULT 'cod'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
BEGIN
  -- Get authenticated user
  _user_id := auth.uid();
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Validate items array
  IF _items IS NULL OR jsonb_array_length(_items) = 0 THEN
    RAISE EXCEPTION 'No items provided';
  END IF;

  -- Create the order first (total will be updated)
  INSERT INTO orders (user_id, total, shipping_address, payment_method, status)
  VALUES (_user_id, 0, _shipping_address, _payment_method, 'pending')
  RETURNING id INTO _order_id;

  -- Process each item
  FOR _item IN SELECT * FROM jsonb_to_recordset(_items) AS x(product_id uuid, variant_id uuid, quantity int)
  LOOP
    -- Validate quantity
    IF _item.quantity IS NULL OR _item.quantity < 1 THEN
      RAISE EXCEPTION 'Invalid quantity for product %', _item.product_id;
    END IF;

    -- Look up product price from database
    SELECT id, price, is_active, stock INTO _product
    FROM products
    WHERE id = _item.product_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found', _item.product_id;
    END IF;

    IF NOT _product.is_active THEN
      RAISE EXCEPTION 'Product % is not available', _item.product_id;
    END IF;

    _unit_price := _product.price;

    -- If variant specified, use variant price if set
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

    -- Insert order item with server-validated price
    INSERT INTO order_items (order_id, product_id, variant_id, quantity, unit_price)
    VALUES (_order_id, _item.product_id, _item.variant_id, _item.quantity, _unit_price);

    _subtotal := _subtotal + (_unit_price * _item.quantity);
  END LOOP;

  -- Calculate shipping (free over 5000, otherwise 150)
  IF _subtotal >= 5000 THEN
    _shipping := 0;
  ELSE
    _shipping := 150;
  END IF;

  _total := _subtotal + _shipping;

  -- Update order with real total
  UPDATE orders SET total = _total WHERE id = _order_id;

  -- Clear the user's cart
  DELETE FROM cart_items WHERE user_id = _user_id;

  RETURN jsonb_build_object('order_id', _order_id, 'total', _total, 'subtotal', _subtotal, 'shipping', _shipping);
END;
$$;

REVOKE ALL ON FUNCTION public.create_order(jsonb, jsonb, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb, jsonb, text) TO authenticated;

-- Remove direct INSERT on order_items for non-admin users
DROP POLICY IF EXISTS "Users can insert order items" ON public.order_items;
-- Remove direct INSERT on orders for non-admin users
DROP POLICY IF EXISTS "Users can create orders" ON public.orders;