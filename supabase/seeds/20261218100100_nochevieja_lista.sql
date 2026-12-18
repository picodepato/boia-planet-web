-- Nochevieja (Álvaro, 2026-12-18): BOIA IN THE CLUB en el Kiki García, después
-- de las campanadas, va en lista con tope de 100 y sin hora de cierre (la
-- cierra el interruptor del Admin), como en el contenido de la web
-- (packages/store/src/sample/content.ts, `guestList`). No pisa lo que haya
-- cambiado el Admin. Reejecutable.
insert into public.event_guest_lists (event_id, enabled, cap, closes_at, open)
select e.id, true, 100, null, true
from public.events e
where e.slug = 'nochevieja-2026'
on conflict (event_id) do nothing;

-- Ya no hay venta online que esperar: se entra en lista y se paga en puerta.
update public.events
   set tickets_not_yet = false
 where slug = 'nochevieja-2026'
   and tickets_not_yet;
