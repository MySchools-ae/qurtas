ALTER TABLE public.souq_items ADD COLUMN prefix text NOT NULL DEFAULT '';
CREATE OR REPLACE FUNCTION public.save_souq_item(p_data jsonb, p_cost numeric DEFAULT NULL::numeric)
 RETURNS bigint
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ DECLARE v_id bigint; BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
v_id=(p_data->>'id')::bigint;
IF v_id IS NULL THEN INSERT INTO public.souq_items(qurtapedia_id,order_code) VALUES((p_data->>'qurtapedia_id')::bigint,p_data->>'order_code') RETURNING id INTO v_id; END IF;
UPDATE public.souq_items SET qurtapedia_id=(p_data->>'qurtapedia_id')::bigint,order_code=p_data->>'order_code',headline_id=(p_data->>'headline_id')::bigint,grade_id=(p_data->>'grade_id')::bigint,condition_ids=ARRAY(SELECT jsonb_array_elements_text(p_data->'condition_ids')::bigint),serial=p_data->>'serial',serial_color=p_data->>'serial_color',front_face=p_data->>'front_face',back_face=p_data->>'back_face',additional_images=p_data->'additional_images',description_ar=p_data->>'description_ar',description_en=p_data->>'description_en',unit_price=(p_data->>'unit_price')::numeric,discount=(p_data->>'discount')::numeric,discount_type=p_data->>'discount_type',discount_start=NULLIF(p_data->>'discount_start','')::date,discount_end=NULLIF(p_data->>'discount_end','')::date,stock=(p_data->>'stock')::int,sold=(p_data->>'sold')::boolean,published=(p_data->>'published')::boolean,featured=(p_data->>'featured')::boolean,is_demo=(p_data->>'is_demo')::boolean,updated_at=now() WHERE id=v_id AND deleted_at IS NULL;
IF NOT FOUND THEN RAISE EXCEPTION 'Item unavailable'; END IF;
IF p_data ? 'prefix' THEN UPDATE public.souq_items SET prefix=btrim(COALESCE(p_data->>'prefix','')) WHERE id=v_id; END IF;
INSERT INTO public.souq_private(item_id,purchase_price) VALUES(v_id,p_cost) ON CONFLICT(item_id) DO UPDATE SET purchase_price=EXCLUDED.purchase_price;
-- Sale details are written only when the caller sends them, so older clients keep stored values.
IF p_data ? 'purchase_date' THEN UPDATE public.souq_private SET purchase_date=NULLIF(p_data->>'purchase_date','')::date WHERE item_id=v_id; END IF;
IF p_data ? 'buyer_member_id' THEN UPDATE public.souq_private SET buyer_member_id=COALESCE(p_data->>'buyer_member_id','') WHERE item_id=v_id; END IF;
RETURN v_id;
END $function$;