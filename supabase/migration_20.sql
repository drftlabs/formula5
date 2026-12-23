-- Update 20: payment offers.
--  Pay online: 10% off and free shipping.  Part cash on delivery: pay 20% now, free shipping, no COD charge.
--  Pay everything on delivery: Rs 99 COD charge, no discount.
update public.site_settings set value = value || jsonb_build_object(
  'online_disc_type', 'percent', 'online_disc_value', 10, 'online_disc_cap', 0, 'online_ship_mode', 'free',
  'p1_pct', 20, 'p1_save', 0, 'p1_free_ship', true, 'p1_waive_cod', true,
  'p2_pct', 0, 'p2_save', 0,
  'cod_full_enabled', true, 'cod_fee', 99
) where key = 'site';
