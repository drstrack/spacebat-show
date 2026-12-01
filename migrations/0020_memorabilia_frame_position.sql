-- Renumber sort_order to the 1-based display position (1..n).
-- Display order stays ORDER BY sort_order, id, so the wall does not change.
-- The seed row in 0011 used sort_order 0; this makes that row 1.
-- Running the statement again assigns the same numbers. No new column.

update memorabilia_frame
set sort_order = ranked.pos
from (
  select id, row_number() over (order by sort_order asc, id asc) as pos
  from memorabilia_frame
) as ranked
where memorabilia_frame.id = ranked.id;
