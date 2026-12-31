-- Episode 10 titles Daniel approved on 2026-12-04. Ratings stay as they are.
-- New titles are inserted once. A title already stored, matched by id, TMDB id, or title,
-- is left in place and only gains an episode reference.
-- media_seed id 6 is the once-only marker. Deleting one of these titles does not remove
-- the marker, so a later boot does not insert that title again.
-- Episode references are appended only when that slug is not already stored, so a retry
-- after a partial apply does not add the same mention twice.
-- The 1991 Kennedy film is not included. Blade Runner 2049 is not linked.
-- Voyage to the Bottom of the Sea is the 1964 television series, not the 1961 film.

-- New titles.

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'forbidden-planet',
  'movie',
  'Forbidden Planet',
  '1956',
  'https://en.wikipedia.org/wiki/Forbidden_Planet',
  830,
  'movie',
  'Starship C57D travels to planet Altair 4 in search of the crew of spaceship "Bellerophon," a scientific expedition that has been missing for twenty years. They find themselves unwelcome by the expedition''s lone survivor and warned of destruction by an invisible force if they don''t turn back immediately.',
  '/aq0OQfRS7hDDI8vyD0ICbH9eguC.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'forbidden-planet')
  and not exists (select 1 from media_item where tmdb_id = 830 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = lower('Forbidden Planet')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'avengers-endgame',
  'movie',
  'Avengers: Endgame',
  '2019',
  'https://en.wikipedia.org/wiki/Avengers:_Endgame',
  299534,
  'movie',
  'After the devastating events of Avengers: Infinity War, the universe is in ruins due to the efforts of the Mad Titan, Thanos. With the help of remaining allies, the Avengers must assemble once more in order to undo Thanos'' actions and restore order to the universe once and for all, no matter what consequences may be in store.',
  '/jtDv3lCnST0fZRvdYFwR5CVwK2x.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'avengers-endgame')
  and not exists (select 1 from media_item where tmdb_id = 299534 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = lower('Avengers: Endgame')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-brothers-sun',
  'tv',
  'The Brothers Sun',
  '2024',
  'https://en.wikipedia.org/wiki/The_Brothers_Sun',
  227004,
  'tv',
  'When a mysterious enemy targets his family, a Taipei triad member heads to Los Angeles to protect his strong-willed mother and oblivious younger brother.',
  '/aTPMj3Bqb0WfHsIv8zUOROSjb7S.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'the-brothers-sun')
  and not exists (select 1 from media_item where tmdb_id = 227004 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = lower('The Brothers Sun')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'will-trent',
  'tv',
  'Will Trent',
  '2023–',
  'https://en.wikipedia.org/wiki/Will_Trent',
  208569,
  'tv',
  'Special Agent Will Trent was abandoned at birth and endured a harsh coming-of-age in Atlanta''s overwhelmed foster care system. Determined to make sure no one feels as he did, he now has the highest clearance rate.',
  '/qG5O46gUxxYGImld03tl2zLhvrg.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'will-trent')
  and not exists (select 1 from media_item where tmdb_id = 208569 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where (lower(title) = lower('Will Trent') and kind = 'tv')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'euphoria',
  'tv',
  'Euphoria',
  '2019–',
  'https://en.wikipedia.org/wiki/Euphoria_(American_TV_series)',
  85552,
  'tv',
  'A group of high school students navigate love and friendships in a world of drugs, sex, trauma, and social media.',
  '/aJrG7OkoTMPWG5c8opz8a93AZPY.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'euphoria')
  and not exists (select 1 from media_item where tmdb_id = 85552 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where (lower(title) = 'euphoria' and kind = 'tv')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'splash',
  'movie',
  'Splash',
  '1984',
  'https://en.wikipedia.org/wiki/Splash_(film)',
  2619,
  'movie',
  'A successful businessman falls in love with the girl of his dreams. There''s one big complication though; he''s fallen hook, line and sinker for a mermaid.',
  '/7FutTsMWBwVhjk1Ujf1wtndUVZh.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'splash')
  and not exists (select 1 from media_item where tmdb_id = 2619 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where (lower(title) = 'splash' and kind = 'movie' and year like '1984%')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'born-on-the-fourth-of-july',
  'movie',
  'Born on the Fourth of July',
  '1989',
  'https://en.wikipedia.org/wiki/Born_on_the_Fourth_of_July_(film)',
  2604,
  'movie',
  'Paralyzed in the Vietnam war, Ron Kovic becomes an anti-war and pro-human rights political activist after feeling betrayed by the country he fought for.',
  '/c5gSie6ZA90iBs62yNM5MV4y9R7.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'born-on-the-fourth-of-july')
  and not exists (select 1 from media_item where tmdb_id = 2604 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = lower('Born on the Fourth of July')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'voltron',
  'movie',
  'Voltron',
  '2027 (upcoming)',
  'https://en.wikipedia.org/wiki/Voltron_(film)',
  953295,
  'movie',
  'A young man from Earth is whisked across the galaxy and discovers he is destined to help save the universe from galactic domination. Joining four guardians to pilot gigantic robotic Lions, he must learn to trust, to lead, and to open his heart-for only when five fight as one can they form VOLTRON, Defender of the Universe.',
  '/sqa4vVRMicrWhD1leBNP5QPKvvb.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'voltron')
  and not exists (select 1 from media_item where tmdb_id = 953295 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where (lower(title) = 'voltron' and kind = 'movie')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'voltron-defender-of-the-universe',
  'tv',
  'Voltron: Defender of the Universe',
  '1984–1985',
  'https://en.wikipedia.org/wiki/Voltron_(TV_series)',
  1013,
  'tv',
  'Five lion robots and their pilots defend the planet Arus and the galaxy from evil King Zarkon.',
  '/4OrMFtFaxH3rGT2bSx3xvSO7VAl.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'voltron-defender-of-the-universe')
  and not exists (select 1 from media_item where tmdb_id = 1013 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = lower('Voltron: Defender of the Universe')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'gigantor',
  'tv',
  'Gigantor',
  '1963',
  'https://en.wikipedia.org/wiki/Tetsujin_28-go_(1963_TV_series)',
  6153,
  'tv',
  'Gigantor is an American adaptation of the anime version of Tetsujin 28-go, a manga by Mitsuteru Yokoyama released in 1956. Jimmy Sparks controls a gigantic, powerful robot and uses it to fight crime. It debuted on U.S. television in 1964. As with Speed Racer, the characters'' original names were altered and the original series'' violence was toned down for American viewers.',
  '/c0JLcw2vwmBGPsPTlzYerydAAQm.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'gigantor')
  and not exists (select 1 from media_item where tmdb_id = 6153 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where (lower(title) = 'gigantor' and kind = 'tv')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'thundercats',
  'tv',
  'ThunderCats',
  '1985–1989',
  'https://en.wikipedia.org/wiki/ThunderCats_(1985_TV_series)',
  1988,
  'tv',
  'The inhabitants of the planet Thundera evacuate just before it is destroyed. They were pursued by a band of mutants. All but one of their escape ships was destroyed. Only a small group of Thunderians (Thundercats) remained. With only half engine power, the group, which was led by Jaga, had to set a course for the nearest planet. Jaga commanded their ship while the other seven were in their stasis tubes. Jaga died on their journey to Third Earth and their ship crashed there. Soon they made friends with various groups in the area and they designed a fortress. Mumm-Ra the centuries-old embodiment of evil, along with the mutants that destroyed the rest of the Thunderians are a constant threat. But Lion-O, the new leader of the Thundercats, with his weapon the "Sword of Omens" will help the Thundercats to have a standing chance.',
  '/6TO2Ma9S6lhlZaXRNH7OVuPwh0U.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'thundercats')
  and not exists (select 1 from media_item where tmdb_id = 1988 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where (lower(title) = 'thundercats' and kind = 'tv' and year like '1985%')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-time-tunnel',
  'tv',
  'The Time Tunnel',
  '1966–1967',
  'https://en.wikipedia.org/wiki/The_Time_Tunnel',
  103,
  'tv',
  'The Time Tunnel is a 1966–1967 U.S. color science fiction TV series, written around a theme of time travel adventure. The show was creator-producer Irwin Allen''s third science fiction television series, released by 20th Century Fox and broadcast on ABC. The show ran for one season of 30 episodes. Reruns are viewable on cable and by internet streaming. A pilot for a new series was produced in 2002, although it was not picked up.',
  '/6E3Ncd9iLWqi8m1GcdkU5bSwOnS.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'the-time-tunnel')
  and not exists (select 1 from media_item where tmdb_id = 103 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = lower('The Time Tunnel')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'star-blazers',
  'tv',
  'Star Blazers',
  '1974–',
  'https://en.wikipedia.org/wiki/Star_Blazers',
  7768,
  'tv',
  'Star Blazers is an American animated television series adaptation of the Japanese anime series, Space Battleship Yamato I, II, and III. Star Blazers was first broadcast in the United States in 1979. Significantly, it was the first popular English-translated anime that had an overarching plot and storyline that required the episodes to be shown in order. It dealt with somewhat more mature themes than other productions aimed at the same target audience at the time. As a result, it paved the way for future arc-based, plot-driven anime translations.',
  '/udfwCjRBqrFff6c7Lobdd8MNiBH.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'star-blazers')
  and not exists (select 1 from media_item where tmdb_id = 7768 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where (lower(title) = 'star blazers' and kind = 'tv')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'star-trek',
  'tv',
  'Star Trek',
  '1966–1969',
  'https://en.wikipedia.org/wiki/Star_Trek:_The_Original_Series',
  253,
  'tv',
  'Space. The Final Frontier. The U.S.S. Enterprise embarks on a five year mission to explore the galaxy. The Enterprise is under the command of Captain James T. Kirk with First Officer Mr. Spock, from the planet Vulcan. With a determined crew, the Enterprise encounters Klingons, Romulans, time paradoxes, tribbles and genetic supermen led by Khan Noonian Singh. Their mission is to explore strange new worlds, to seek new life and new civilizations, and to boldly go where no man has gone before.',
  '/f2wbC7fxiOJqzTb6HPr4N6bsjLF.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'star-trek')
  and not exists (select 1 from media_item where tmdb_id = 253 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where (lower(title) = 'star trek' and kind = 'tv' and year like '1966%')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'lost-in-space',
  'tv',
  'Lost in Space',
  '1965–1968',
  'https://en.wikipedia.org/wiki/Lost_in_Space',
  3051,
  'tv',
  'The space family Robinson is sent on a five-year mission to find a new planet to colonise. The voyage is sabotaged time and again by an inept stowaway, Dr. Zachary Smith. The family''s spaceship, Jupiter II, also carries a friendly robot who endures an endless stream of abuse from Dr. Smith, but is a trusted companion of young Will Robinson',
  '/f7xArCMZPBW7SoCsqsOXvc3X8Ry.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'lost-in-space')
  and not exists (select 1 from media_item where tmdb_id = 3051 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where (lower(title) = 'lost in space' and kind = 'tv' and year like '1965%')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'voyage-to-the-bottom-of-the-sea',
  'tv',
  'Voyage to the Bottom of the Sea',
  '1964–1968',
  'https://en.wikipedia.org/wiki/Voyage_to_the_Bottom_of_the_Sea_(TV_series)',
  321,
  'tv',
  'Join the crew of the Seaview aboard their super high-tech submarine, where no mission is too dangerous and no threat is too deadly, be it enemy agents, mad scientists, deadly sea creatures, or impending nuclear disaster.',
  '/m0NdwZheYAPCqw6aa7GASbIpDvG.jpg',
  0,
  null,
  '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]',
  0,
  1796342400000,
  1796342400000
where not exists (select 1 from media_seed where id = 6)
  and not exists (select 1 from media_item where id = 'voyage-to-the-bottom-of-the-sea')
  and not exists (select 1 from media_item where tmdb_id = 321 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where (lower(title) = 'voyage to the bottom of the sea' and kind = 'tv' and year like '1964%')
  );

-- Episode references for titles already on the site. Nothing else on those rows changes.

update media_item
set episodes = case
  when trim(episodes) = '[]' then '[{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}]'
  else substr(trim(episodes), 1, length(trim(episodes)) - 1) || ',' || '{"slug":"jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation","title":"JFK Whodunit, AI and the Three Laws, Economic Charts and the Alien Simulation"}' || ']'
end
where not exists (select 1 from media_seed where id = 6)
  and episodes not like '%jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation%'
  and substr(trim(episodes), length(trim(episodes)), 1) = ']'
  and (
    id in ('forbidden-planet', 'avengers-endgame', 'the-brothers-sun', 'will-trent', 'euphoria', 'splash', 'born-on-the-fourth-of-july', 'voltron', 'voltron-defender-of-the-universe', 'gigantor', 'thundercats', 'the-time-tunnel', 'star-blazers', 'star-trek', 'lost-in-space', 'voyage-to-the-bottom-of-the-sea', 'blade-runner-2099', 'blade-runner', 'i-robot', 'avengers-doomsday', 'avengers-age-of-ultron', 'avengers-secret-wars', 'spider-man-brand-new-day')
    or lower(title) = lower('Forbidden Planet')
    or (tmdb_id = 830 and tmdb_type = 'movie')
    or lower(title) = lower('Avengers: Endgame')
    or (tmdb_id = 299534 and tmdb_type = 'movie')
    or lower(title) = lower('The Brothers Sun')
    or (tmdb_id = 227004 and tmdb_type = 'tv')
    or (lower(title) = lower('Will Trent') and kind = 'tv')
    or (tmdb_id = 208569 and tmdb_type = 'tv')
    or (lower(title) = 'euphoria' and kind = 'tv')
    or (tmdb_id = 85552 and tmdb_type = 'tv')
    or (lower(title) = 'splash' and kind = 'movie' and year like '1984%')
    or (tmdb_id = 2619 and tmdb_type = 'movie')
    or lower(title) = lower('Born on the Fourth of July')
    or (tmdb_id = 2604 and tmdb_type = 'movie')
    or (lower(title) = 'voltron' and kind = 'movie')
    or (tmdb_id = 953295 and tmdb_type = 'movie')
    or lower(title) = lower('Voltron: Defender of the Universe')
    or (tmdb_id = 1013 and tmdb_type = 'tv')
    or (lower(title) = 'gigantor' and kind = 'tv')
    or (tmdb_id = 6153 and tmdb_type = 'tv')
    or (lower(title) = 'thundercats' and kind = 'tv' and year like '1985%')
    or (tmdb_id = 1988 and tmdb_type = 'tv')
    or lower(title) = lower('The Time Tunnel')
    or (tmdb_id = 103 and tmdb_type = 'tv')
    or (lower(title) = 'star blazers' and kind = 'tv')
    or (tmdb_id = 7768 and tmdb_type = 'tv')
    or (lower(title) = 'star trek' and kind = 'tv' and year like '1966%')
    or (tmdb_id = 253 and tmdb_type = 'tv')
    or (lower(title) = 'lost in space' and kind = 'tv' and year like '1965%')
    or (tmdb_id = 3051 and tmdb_type = 'tv')
    or (lower(title) = 'voyage to the bottom of the sea' and kind = 'tv' and year like '1964%')
    or (tmdb_id = 321 and tmdb_type = 'tv')
    or (lower(title) = 'blade runner 2099' and kind = 'tv')
    or (lower(title) = 'blade runner' and year like '1982%') or (tmdb_id = 78 and tmdb_type = 'movie')
    or lower(title) = 'i, robot'
    or lower(title) = 'avengers: doomsday'
    or lower(title) = 'avengers: age of ultron' or (tmdb_id = 99861 and tmdb_type = 'movie')
    or (lower(title) = 'avengers: secret wars' and year like '2027%') or (tmdb_id = 1003598 and tmdb_type = 'movie')
    or lower(title) = 'spider-man: brand new day'
  );

insert into media_seed (id, note)
select 6, 'episode-10'
where not exists (select 1 from media_seed where id = 6);
