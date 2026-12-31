-- Episode 14 titles. Ratings stay as they are.
-- New titles are inserted once. A title already stored, matched by id, TMDB id, or
-- title plus year, is left in place and only gains an episode reference.
-- media_seed id 10 is the once-only marker. Deleting one of these titles does not remove
-- the marker, so a later boot does not insert that title again.
-- Episode references are appended only when that slug is not already stored, so a retry
-- after a partial apply does not add the same mention twice.
-- Battlestar Galactica is the 2004 series, not the 1978 series.
-- Loki is the Marvel television series. Invincible is the animated series.
-- The Town is the 2010 Ben Affleck film. WALL·E is TMDB movie/10681.
-- Once Upon a Time in... Hollywood is TMDB movie/466272.
-- Dr. Strangelove uses TMDB's official title.
-- Avengers: Secret Wars is TMDB movie/1003598. The Further Mis-Adventures of Cliff Booth
-- is TMDB movie/1457866.
-- Not included: RoboCop, Donahue, 60 Minutes, Knight Rider, Gladiator, Forrest Gump,
-- Captain America, and passing mentions.

-- New titles.

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'wall-e',
  'movie',
  'WALL·E',
  '2008',
  'https://en.wikipedia.org/wiki/WALL-E',
  10681,
  'movie',
  'After hundreds of lonely years of doing what he was built for, the curious and lovable robot WALL·E discovers a new purpose in life when he meets a sleek robot named EVE.',
  '/hbhFnRzzg6ZDmm8YAmxBnQpQIPh.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = 'wall-e')
  and not exists (select 1 from media_item where tmdb_id = 10681 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) in ('wall-e', 'wall·e') and kind = 'movie' and year like '2008%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-red-tent',
  'movie',
  'The Red Tent',
  '1969',
  'https://en.wikipedia.org/wiki/The_Red_Tent_(film)',
  8063,
  'movie',
  'Torn by personal guilt, Italian General Umberto Nobile reminisces about his 1928 failed Arctic expedition aboard the airship Italia.',
  '/ywTSr9hrYs72ZjIqZ9b805DNJfC.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = 'the-red-tent')
  and not exists (select 1 from media_item where tmdb_id = 8063 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the red tent' and kind = 'movie' and year like '1969%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'pacific-rim',
  'movie',
  'Pacific Rim',
  '2013',
  'https://en.wikipedia.org/wiki/Pacific_Rim_(film)',
  68726,
  'movie',
  'Using massive piloted robots to combat the alien threat, Earth''s survivors take the fight to the invading alien force lurking in the depths of the Pacific Ocean. Nearly defenseless in the face of the relentless enemy, the forces of mankind have no choice but to turn to two unlikely heroes who now stand as Earth''s final hope against the mounting apocalypse.',
  '/mmznhaQDwlHWpUwKuNxtQiubbmM.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = 'pacific-rim')
  and not exists (select 1 from media_item where tmdb_id = 68726 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'pacific rim' and kind = 'movie' and year like '2013%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-further-mis-adventures-of-cliff-booth',
  'movie',
  'The Further Mis-Adventures of Cliff Booth',
  '2026',
  'https://en.wikipedia.org/wiki/The_Further_Mis-Adventures_of_Cliff_Booth',
  1457866,
  'movie',
  'Eight years after the events of Once Upon a Time in... Hollywood, Cliff Booth returns to a changing Los Angeles. Now working as a fixer in the shadows of the Hollywood studio system, Cliff finds himself entangled in a dangerous web of secrets, crimes and betrayals that will test everything he knows about loyalty and survival.',
  '/thX8Rs7nfgmPHfCgjoFuRovy49l.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = 'the-further-mis-adventures-of-cliff-booth')
  and not exists (select 1 from media_item where tmdb_id = 1457866 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the further mis-adventures of cliff booth'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'once-upon-a-time-in-hollywood',
  'movie',
  'Once Upon a Time in... Hollywood',
  '2019',
  'https://en.wikipedia.org/wiki/Once_Upon_a_Time_in_Hollywood',
  466272,
  'movie',
  'Los Angeles, 1969. TV star Rick Dalton, a struggling actor specializing in westerns, and stuntman Cliff Booth, his best friend, try to survive in a constantly changing movie industry. Dalton is the neighbor of the young and promising actress and model Sharon Tate, who has just married the prestigious Polish director Roman Polanski…',
  '/8j58iEBw9pOXFD2L0nt0ZXeHviB.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = 'once-upon-a-time-in-hollywood')
  and not exists (select 1 from media_item where tmdb_id = 466272 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) in ('once upon a time in hollywood', 'once upon a time in... hollywood')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'good-will-hunting',
  'movie',
  'Good Will Hunting',
  '1997',
  'https://en.wikipedia.org/wiki/Good_Will_Hunting',
  489,
  'movie',
  'Will Hunting is a headstrong, working-class genius who is failing the lessons of life. After one too many run-ins with the law, Will''s last chance is a psychology professor, who might be the only man who can reach him.',
  '/z2FnLKpFi1HPO7BEJxdkv6hpJSU.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = 'good-will-hunting')
  and not exists (select 1 from media_item where tmdb_id = 489 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'good will hunting' and kind = 'movie' and year like '1997%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-town-2010',
  'movie',
  'The Town',
  '2010',
  'https://en.wikipedia.org/wiki/The_Town_(2010_film)',
  23168,
  'movie',
  'A proficient group of thieves rob a bank and hold the manager hostage. Things begin to get complicated when one of the crew members falls in love with her.',
  '/3NIzyXkfylsjflRKSz8Fts3lXzm.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = 'the-town-2010')
  and not exists (select 1 from media_item where tmdb_id = 23168 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the town' and kind = 'movie' and year like '2010%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  '12-angry-men',
  'movie',
  '12 Angry Men',
  '1957',
  'https://en.wikipedia.org/wiki/12_Angry_Men_(1957_film)',
  389,
  'movie',
  'The defense and the prosecution have rested and the jury is filing into the jury room to decide if a young Spanish-American is guilty or innocent of murdering his father. What begins as an open and shut case soon becomes a mini-drama of each of the jurors'' prejudices and preconceptions about the trial, the accused, and each other.',
  '/ppd84D2i9W8jXmsyInGyihiSyqz.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = '12-angry-men')
  and not exists (select 1 from media_item where tmdb_id = 389 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = '12 angry men' and kind = 'movie' and year like '1957%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'dr-strangelove',
  'movie',
  'Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb',
  '1964',
  'https://en.wikipedia.org/wiki/Dr._Strangelove',
  935,
  'movie',
  'After the insane General Jack D. Ripper initiates a nuclear strike on the Soviet Union, a war room full of politicians, generals and a Russian diplomat all frantically try to stop it.',
  '/gHm96BRW4GoI339rF1vYoYTB6Qe.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = 'dr-strangelove')
  and not exists (select 1 from media_item where tmdb_id = 935 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) in (
      'dr. strangelove or: how i learned to stop worrying and love the bomb',
      'dr. strangelove'
    ) and kind = 'movie' and year like '1964%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-good-the-bad-and-the-ugly',
  'movie',
  'The Good, the Bad and the Ugly',
  '1966',
  'https://en.wikipedia.org/wiki/The_Good,_the_Bad_and_the_Ugly',
  429,
  'movie',
  'While the Civil War rages on between the Union and the Confederacy, three men – a quiet loner, a ruthless hitman, and a Mexican bandit – comb the American Southwest in search of a strongbox containing $200,000 in stolen gold.',
  '/bX2xnavhMYjWDoZp1VM6VnU1xwe.jpg',
  0,
  null,
  '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]',
  0,
  1798588800000,
  1798588800000
where not exists (select 1 from media_seed where id = 10)
  and not exists (select 1 from media_item where id = 'the-good-the-bad-and-the-ugly')
  and not exists (select 1 from media_item where tmdb_id = 429 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) in ('the good, the bad and the ugly', 'the good, the bad, and the ugly')
      and kind = 'movie' and year like '1966%'
  );

-- Episode references for titles already on the site, and for a new title that was
-- stored earlier under a different id. Nothing else on those rows changes.

update media_item
set episodes = case
  when trim(episodes) = '[]' then '[{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}]'
  else substr(trim(episodes), 1, length(trim(episodes)) - 1) || ',' || '{"slug":"claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation","title":"Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation"}' || ']'
end
where not exists (select 1 from media_seed where id = 10)
  and episodes not like '%claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation%'
  and substr(trim(episodes), length(trim(episodes)), 1) = ']'
  and (
    id in ('wall-e', 'the-red-tent', 'pacific-rim', 'the-further-mis-adventures-of-cliff-booth', 'once-upon-a-time-in-hollywood', 'good-will-hunting', 'the-town-2010', '12-angry-men', 'dr-strangelove', 'the-good-the-bad-and-the-ugly', 'avengers-doomsday', 'battlestar-galactica-2004', 'avengers-secret-wars', 'spider-man-brand-new-day', 'loki', 'invincible')
    or (lower(title) in ('wall-e', 'wall·e') and kind = 'movie' and year like '2008%')
    or (tmdb_id = 10681 and tmdb_type = 'movie')
    or (lower(title) = 'the red tent' and kind = 'movie' and year like '1969%')
    or (tmdb_id = 8063 and tmdb_type = 'movie')
    or (lower(title) = 'pacific rim' and kind = 'movie' and year like '2013%')
    or (tmdb_id = 68726 and tmdb_type = 'movie')
    or (lower(title) = 'the further mis-adventures of cliff booth')
    or (tmdb_id = 1457866 and tmdb_type = 'movie')
    or (lower(title) in ('once upon a time in hollywood', 'once upon a time in... hollywood'))
    or (tmdb_id = 466272 and tmdb_type = 'movie')
    or (lower(title) = 'good will hunting' and kind = 'movie' and year like '1997%')
    or (tmdb_id = 489 and tmdb_type = 'movie')
    or (lower(title) = 'the town' and kind = 'movie' and year like '2010%')
    or (tmdb_id = 23168 and tmdb_type = 'movie')
    or (lower(title) = '12 angry men' and kind = 'movie' and year like '1957%')
    or (tmdb_id = 389 and tmdb_type = 'movie')
    or (lower(title) in ('dr. strangelove or: how i learned to stop worrying and love the bomb', 'dr. strangelove') and kind = 'movie' and year like '1964%')
    or (tmdb_id = 935 and tmdb_type = 'movie')
    or (lower(title) in ('the good, the bad and the ugly', 'the good, the bad, and the ugly') and kind = 'movie' and year like '1966%')
    or (tmdb_id = 429 and tmdb_type = 'movie')
    or (lower(title) = 'avengers: doomsday')
    or (lower(title) = 'battlestar galactica' and kind = 'tv' and year like '2004%')
    or (tmdb_id = 1972 and tmdb_type = 'tv')
    or (lower(title) = 'avengers: secret wars')
    or (tmdb_id = 1003598 and tmdb_type = 'movie')
    or (lower(title) = 'spider-man: brand new day')
    or (lower(title) = 'loki' and kind = 'tv')
    or (tmdb_id = 84958 and tmdb_type = 'tv')
    or (lower(title) = 'invincible' and kind = 'tv')
    or (tmdb_id = 95557 and tmdb_type = 'tv')
  );

insert into media_seed (id, note)
select 10, 'episode-14'
where not exists (select 1 from media_seed where id = 10);
