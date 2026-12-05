-- Only newly attached message cards use this presentation. Sent cards are never updated.
CREATE FUNCTION listing_terms_private.message_price(p_row public.listings)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_terms listing_terms_private.listing_terms;v_label text;v_period text;
BEGIN
 SELECT * INTO v_terms FROM listing_terms_private.listing_terms WHERE listing_id=p_row.id;
 IF v_terms.transaction_kind IS NULL THEN RETURN p_row.price; END IF;
 v_label:=public.listing_price_legacy_label_v1(public.listing_price_read_model_v1(
  p_row.price_kind,p_row.price_amount,p_row.currency,p_row.price_revision,p_row.price));
 IF v_terms.transaction_kind='free_transfer' THEN RETURN 'Tasuta üleandmine'; END IF;
 IF v_terms.transaction_kind='wanted' THEN
  RETURN CASE p_row.price_kind WHEN 'fixed' THEN 'Ostueelarve kuni '||v_label
   WHEN 'negotiable' THEN 'Ostueelarve kokkuleppel' ELSE 'Ostusoov' END;
 END IF;
 IF v_terms.transaction_kind='rent' THEN
  v_period:=CASE v_terms.rental_period WHEN 'hour' THEN 'tund' WHEN 'day' THEN 'päev'
   WHEN 'week' THEN 'nädal' WHEN 'month' THEN 'kuu' WHEN 'year' THEN 'aasta' END;
  RETURN (CASE p_row.price_kind WHEN 'fixed' THEN v_label
   WHEN 'negotiable' THEN 'Rendihind kokkuleppel' ELSE 'Rendihind täpsustamata' END)
   ||CASE WHEN v_period IS NULL THEN '' ELSE ' / '||v_period END;
 END IF;
 RETURN v_label;
END;
$fn$;
