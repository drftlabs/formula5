-- Round 7. Safe to run twice.
-- 1. Two new categories for the home page and menu: Razors and Nutraceuticals (no products yet).
insert into public.categories(name,slug,description,accent,sort_order) values
  ('Razors','razors','Close and calm.','#7FD6D0',50),
  ('Nutraceuticals','nutraceuticals','From the inside.','#A9C4FF',60)
on conflict (slug) do nothing;

-- 2. Stock: 50 of every pack of every product.
update public.products
set sizes = coalesce((select jsonb_object_agg(k, 50) from jsonb_object_keys(sizes) as k), '{"1":50,"2":50,"3":50}'::jsonb)
where sizes is not null and sizes <> '{}'::jsonb;
update public.products set sizes = '{"1":50,"2":50,"3":50}'::jsonb where sizes is null or sizes = '{}'::jsonb;

-- 3. Free shipping above Rs 399.
update public.site_settings set value = jsonb_set(value, '{free_shipping_min}', '399'::jsonb, true) where key = 'site';

-- 4. How to use, in 2 to 3 steps, one step per line.
update public.products set how_to_use='Wet your back and chest, then spread a thin layer on clean skin.
Leave it on for 10 minutes. Do not let it dry hard.
Rinse well with water. Use twice a week.' where slug='back-facial';
update public.products set how_to_use='Wash and dry the skin where things rub.
Smooth a thin layer onto thighs or the spot that rubs.
Let it dry to a soft finish, then dress. Top up on long days.' where slug='chafe-off';
update public.products set how_to_use='Wet your skin in the shower.
Massage the scrub in small circles for a minute. Skip the face.
Rinse well. Use two or three times a week.' where slug='body-buff';
update public.products set how_to_use='Squeeze water out of damp hair.
Pump two or three times and run it through the ends.
Scrunch up. Let it dry without brushing.' where slug='happy-curls';
update public.products set how_to_use='Cleanse and moisturise as usual.
Press a pea-size amount over the T-zone: nose, chin and forehead.
Let it set for a minute, then go ahead with the rest of your routine.' where slug='pore-blur';
update public.products set how_to_use='Rub two drops between your palms.
Smooth over your hair from the roots to the bun.
Tie up. Add one more drop on flyaways if needed.' where slug='slick-bun-oil';
update public.products set how_to_use='Wash and dry your underarms. Wait 24 hours after shaving or waxing.
Smooth on a thin layer at night.
Let it sink in before dressing. Use every night.' where slug='soft-pits';
update public.products set how_to_use='Take off the helmet and let your hair breathe for a minute.
Pump once onto your palms.
Run through dry hair from mid-length to ends.' where slug='helmet-hair-fix';
update public.products set how_to_use='Dry your beard after a shower.
Warm three drops in your palms.
Work through the beard down to the skin, then comb.' where slug='soft-beard';
update public.products set how_to_use='Wash your feet and dry them well.
Massage a generous layer onto heels and the sides of your feet.
Pull on a pair of cotton socks and leave it overnight.' where slug='soft-heels';
update public.products set how_to_use='Make sure the tattoo is fully healed.
Warm a small amount between your palms.
Massage into the skin daily. Use sunscreen outdoors.' where slug='tattoo-shine';
update public.products set how_to_use='Cleanse your face and pat it dry.
Spread a thin layer on nose, chin and forehead.
Leave for 10 minutes, then rinse. Use once or twice a week.' where slug='t-zone-mask';
update public.products set how_to_use='Wet your body and add a coin-size amount to a long brush.
Lather over your back, chest and shoulders.
Rinse well. Use daily.' where slug='back-sweat-off';
update public.products set how_to_use='Warm the oil between your palms.
Massage into your scalp with your fingertips for five minutes.
Leave for 30 to 60 minutes, then shampoo out.' where slug='scalp-champi-oil';
update public.products set how_to_use='Cleanse your face and pat it dry.
Pump three times and press the serum into your skin.
Follow with moisturiser, then sunscreen in the morning.' where slug='vitamin-c-glow';
update public.products set how_to_use='Wet your toothbrush and dip it in the powder.
Brush gently for a minute. Do not scrub hard.
Rinse your mouth well. Use twice a week, not daily.' where slug='charcoal-smile';
update public.products set how_to_use='Start with damp or dry hair.
Pump twice onto your palms.
Smooth over the lengths, away from the scalp.' where slug='frizz-off';
update public.products set how_to_use='Wash and dry your elbows and knees.
Smooth on a thin layer at night.
Use twice a week to start. Wear sunscreen in the day.' where slug='soft-elbows';
update public.products set how_to_use='Wait 24 hours after waxing.
Smooth a thin layer over the waxed skin.
Use daily for the next few days.' where slug='soft-after-wax';
update public.products set how_to_use='Wet your hair with cool water.
Work a small amount into the scalp and lengths.
Rinse well. Use two or three times a week.' where slug='colour-crush-shampoo';
update public.products set how_to_use='Wet your face. Pump twice onto the brush.
Move the brush in small circles for 30 seconds.
Rinse well, pat dry and follow with moisturiser. Clean the brush weekly.' where slug='glow-wash';
update public.products set how_to_use='Keep the skin under your eyes clean and dry.
Roll gently along the under-eye area.
Pat it in with your ring finger. Use morning or night.' where slug='tired-eyes-roll-on';
update public.products set how_to_use='Cleanse your face and pat it dry at night.
Smooth a thin layer over your face and avoid the eye area.
Use two nights a week to start. Wear sunscreen the next day.' where slug='overnight-smooth';
update public.products set how_to_use='Part your hair so the hairline and temples are clear.
Roll along the temples and hairline at night.
Massage for a minute and leave it on.' where slug='hairline-roll-on';
update public.products set how_to_use='Make sure your lips are clean.
Roll on a thin layer.
Reapply whenever your lips feel dry.' where slug='soft-lips';
update public.products set how_to_use='Wash your hands and dry them well.
Roll a little oil around each nail.
Rub it in and repeat every night.' where slug='soft-cuticles';
