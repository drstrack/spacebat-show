-- Episode 12 titles. Ratings stay as they are.
-- New titles are inserted once. A title already stored, matched by id, TMDB id, or
-- title plus year, is left in place and only gains an episode reference.
-- media_seed id 8 is the once-only marker. Deleting one of these titles does not remove
-- the marker, so a later boot does not insert that title again.
-- Episode references are appended only when that slug is not already stored, so a retry
-- after a partial apply does not add the same mention twice.
-- Dune (1984) and Dune (2021) share a title. The year is part of the id and the title
-- match, so 1984 does not block 2021. The Avengers (1998) is the film, not the 1961
-- series and not a Marvel Avengers film. The Fall Guy is the 1981 television series.
-- Hero is the 2002 film. Alice in Wonderland is the 2010 film.
-- Dune: Part Three is released in 2026, so the year is 2026.
-- The Accountant 2 is TMDB movie/870028, whose title there is The Accountant².
-- Not included: the Daniel Craig Bond films as a group, JFK (1991), and passing mentions
-- of Star Trek TOS, TNG, Picard, and Voyager, Babylon 5, Iron Man, Kill Bill, Spider-Man,
-- Twin Peaks, Blue Velvet, Ahsoka, and The Acolyte.

-- New titles.

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'star-trek-starfleet-academy',
  'tv',
  'Star Trek: Starfleet Academy',
  '2026–',
  'https://en.wikipedia.org/wiki/Star_Trek:_Starfleet_Academy_(TV_series)',
  223530,
  'tv',
  'A young group of cadets come together to pursue a common dream of hope and optimism. Under the watchful and demanding eyes of their instructors, they will discover what it takes to become Starfleet officers as they navigate blossoming friendships, explosive rivalries, first loves and a new enemy that threatens both the Academy and the Federation itself.',
  '/m4JnADIJkF5ck6jq7GUEcPBKxd0.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'star-trek-starfleet-academy')
  and not exists (select 1 from media_item where tmdb_id = 223530 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'star trek: starfleet academy' and kind = 'tv'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'star-trek-discovery',
  'tv',
  'Star Trek: Discovery',
  '2017–2024',
  'https://en.wikipedia.org/wiki/Star_Trek:_Discovery',
  67198,
  'tv',
  'Follow the voyages of Starfleet on their missions to discover new worlds and new life forms, and one Starfleet officer who must learn that to truly understand all things alien, you must first understand yourself.',
  '/xwpOHgym48Ftz7fbJq5te5xoiwu.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'star-trek-discovery')
  and not exists (select 1 from media_item where tmdb_id = 67198 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'star trek: discovery' and kind = 'tv'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'star-trek-enterprise',
  'tv',
  'Star Trek: Enterprise',
  '2001–2005',
  'https://en.wikipedia.org/wiki/Star_Trek:_Enterprise',
  314,
  'tv',
  'During the mid-22nd century, a century before Captain Kirk''s five-year mission, Jonathan Archer captains the United Earth ship Enterprise during the early years of Starfleet, leading up to the Earth-Romulan War and the formation of the Federation.',
  '/tsbBTABtNgu0ycsFpnIhiQ5woOM.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'star-trek-enterprise')
  and not exists (select 1 from media_item where tmdb_id = 314 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'star trek: enterprise' and kind = 'tv'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'star-trek-deep-space-nine',
  'tv',
  'Star Trek: Deep Space Nine',
  '1993–1999',
  'https://en.wikipedia.org/wiki/Star_Trek:_Deep_Space_Nine',
  580,
  'tv',
  'At Deep Space Nine, a space station located next to a wormhole in the vicinity of the liberated planet of Bajor, Commander Sisko and crew welcome alien visitors, root out evildoers and solve all types of unexpected problems that come their way.',
  '/vE6138ykaEXQkCSEHyuBIgfGlUZ.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'star-trek-deep-space-nine')
  and not exists (select 1 from media_item where tmdb_id = 580 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'star trek: deep space nine' and kind = 'tv'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-last-samurai',
  'movie',
  'The Last Samurai',
  '2003',
  'https://en.wikipedia.org/wiki/The_Last_Samurai',
  616,
  'movie',
  'Nathan Algren is an American hired to instruct the Japanese army in the ways of modern warfare, which finds him learning to respect the samurai and the honorable principles that rule them. Pressed to destroy the samurai''s way of life in the name of modernization and open trade, Algren decides to become an ultimate warrior himself and to fight for their right to exist.',
  '/a8jmJPs5eZBARmnuEEvZwbjwyz4.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'the-last-samurai')
  and not exists (select 1 from media_item where tmdb_id = 616 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the last samurai'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-avengers-1998',
  'movie',
  'The Avengers',
  '1998',
  'https://en.wikipedia.org/wiki/The_Avengers_(1998_film)',
  9320,
  'movie',
  'British Ministry agent John Steed, under direction from "Mother", investigates a diabolical plot by arch-villain Sir August de Wynter to rule the world with his weather control machine. Steed investigates the beautiful Doctor Mrs. Emma Peel, the only suspect, but simultaneously falls for her and joins forces with her to combat Sir August.',
  '/1p5thyQ4pCy876HpdvFARqJ62N9.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'the-avengers-1998')
  and not exists (select 1 from media_item where tmdb_id = 9320 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the avengers' and kind = 'movie' and year like '1998%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'dune-part-three',
  'movie',
  'Dune: Part Three',
  '2026',
  'https://en.wikipedia.org/wiki/Dune:_Part_Three',
  1170608,
  'movie',
  'Nearly two decades after he seized control of the Imperium, Paul Atreides is now a ruthless Emperor, and must face the consequences of his reign as old allies return, terrifying new threats emerge, and betrayal lurks in every shadow. Haunted by visions of Imperial collapse and the reappearance of his long-lost love, Paul is drawn into a sweeping conspiracy, with Chani at the heart of its unfolding mystery. As enemies close in, Paul must confront the true cost of power and the fate of those he loves the most.',
  '/glt0v4I89rMWstDNCaFXc5SNyO1.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'dune-part-three')
  and not exists (select 1 from media_item where tmdb_id = 1170608 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'dune: part three'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'dune-part-two',
  'movie',
  'Dune: Part Two',
  '2024',
  'https://en.wikipedia.org/wiki/Dune:_Part_Two',
  693134,
  'movie',
  'Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a path of revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the known universe, Paul endeavors to prevent a terrible future only he can foresee.',
  '/6izwz7rsy95ARzTR3poZ8H6c5pp.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'dune-part-two')
  and not exists (select 1 from media_item where tmdb_id = 693134 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'dune: part two'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'dune-2021',
  'movie',
  'Dune',
  '2021',
  'https://en.wikipedia.org/wiki/Dune_(2021_film)',
  438631,
  'movie',
  'Paul Atreides, a brilliant and gifted young man born into a great destiny beyond his understanding, must travel to the most dangerous planet in the universe to ensure the future of his family and his people. As malevolent forces explode into conflict over the planet''s exclusive supply of the most precious resource in existence - a commodity capable of unlocking humanity''s greatest potential - only those who can conquer their fear will survive.',
  '/v1tRXZ4JtD2Iv6fjkPvT4GiwslV.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'dune-2021')
  and not exists (select 1 from media_item where tmdb_id = 438631 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'dune' and kind = 'movie' and year like '2021%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'dune-1984',
  'movie',
  'Dune',
  '1984',
  'https://en.wikipedia.org/wiki/Dune_(1984_film)',
  841,
  'movie',
  'In the year 10,191, the most precious substance in the universe is the spice Melange. The spice extends life. The spice expands consciousness. The spice is vital to space travel. The spice exists on only one planet in the entire universe, the vast desert planet Arrakis, also known as Dune. Its native inhabitants, the Fremen, have long held a prophecy that a man would come, a messiah who would lead them to true freedom.',
  '/4kJmUCE7mkVJjXa7A0g2rY4IGTm.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'dune-1984')
  and not exists (select 1 from media_item where tmdb_id = 841 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'dune' and kind = 'movie' and year like '1984%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-fall-guy-1981',
  'tv',
  'The Fall Guy',
  '1981–1986',
  'https://en.wikipedia.org/wiki/The_Fall_Guy',
  5031,
  'tv',
  'Hollywood stuntman Colt Seavers picks up some extra pocket money by using his rough-and-tumble skills to track and capture bail jumpers.',
  '/q8IS76HrmnjwGAvMwcanxohNja4.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'the-fall-guy-1981')
  and not exists (select 1 from media_item where tmdb_id = 5031 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the fall guy' and kind = 'tv' and year like '1981%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-bionic-woman',
  'tv',
  'The Bionic Woman',
  '1976–1978',
  'https://en.wikipedia.org/wiki/The_Bionic_Woman',
  2275,
  'tv',
  'After fully recovering from her near fatal bout of bionic rejection, Jaime Sommers, the first female cyborg, is assigned to spy missions of her own.',
  '/3V3XrXk1DSp1z0qsGOZRI1K2acd.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'the-bionic-woman')
  and not exists (select 1 from media_item where tmdb_id = 2275 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the bionic woman' and kind = 'tv' and year like '1976%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'top-gun-maverick',
  'movie',
  'Top Gun: Maverick',
  '2022',
  'https://en.wikipedia.org/wiki/Top_Gun:_Maverick',
  361743,
  'movie',
  'After more than thirty years of service as one of the Navy’s top aviators, and dodging the advancement in rank that would ground him, Pete “Maverick” Mitchell finds himself training a detachment of TOP GUN graduates for a specialized mission the likes of which no living pilot has ever seen.',
  '/n0YuM4f5lvGAP6MAW2kBIzugXnc.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'top-gun-maverick')
  and not exists (select 1 from media_item where tmdb_id = 361743 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'top gun: maverick'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'elf',
  'movie',
  'Elf',
  '2003',
  'https://en.wikipedia.org/wiki/Elf_(film)',
  10719,
  'movie',
  'When young Buddy falls into Santa''s gift sack on Christmas Eve, he''s transported back to the North Pole and raised as a toy-making elf by Santa''s helpers. But as he grows into adulthood, he can''t shake the nagging feeling that he doesn''t belong. Buddy vows to visit Manhattan and find his real dad, a workaholic.',
  '/oOleziEempUPu96jkGs0Pj6tKxj.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'elf')
  and not exists (select 1 from media_item where tmdb_id = 10719 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'elf' and kind = 'movie' and year like '2003%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'how-the-grinch-stole-christmas',
  'movie',
  'How the Grinch Stole Christmas',
  '2000',
  'https://en.wikipedia.org/wiki/How_the_Grinch_Stole_Christmas_(2000_film)',
  8871,
  'movie',
  'The Grinch decides to rob Whoville of Christmas - but a dash of kindness from little Cindy Lou Who and her family may be enough to melt his heart...',
  '/1WZbbPApEivA421gCOluuzMMKCk.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'how-the-grinch-stole-christmas')
  and not exists (select 1 from media_item where tmdb_id = 8871 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'how the grinch stole christmas' and kind = 'movie' and year like '2000%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'tombstone',
  'movie',
  'Tombstone',
  '1993',
  'https://en.wikipedia.org/wiki/Tombstone_(film)',
  11969,
  'movie',
  'Legendary marshal Wyatt Earp, now a weary gunfighter, joins his brothers Morgan and Virgil to pursue their collective fortune in the thriving mining town of Tombstone. But Earp is forced to don a badge again and get help from his notorious pal Doc Holliday when a gang of renegade brigands and rustlers begins terrorizing the town.',
  '/wGFCvylul8iEQhJOKfwZGGvXMzA.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'tombstone')
  and not exists (select 1 from media_item where tmdb_id = 11969 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'tombstone' and kind = 'movie' and year like '1993%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-accountant',
  'movie',
  'The Accountant',
  '2016',
  'https://en.wikipedia.org/wiki/The_Accountant_(2016_film)',
  302946,
  'movie',
  'As a math savant uncooks the books for a new client, the Treasury Department closes in on his activities and the body count starts to rise.',
  '/fceheXB5fC4WrLVuWJ6OZv9FXYr.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'the-accountant')
  and not exists (select 1 from media_item where tmdb_id = 302946 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the accountant' and kind = 'movie' and year like '2016%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-accountant-2',
  'movie',
  'The Accountant 2',
  '2025',
  'https://en.wikipedia.org/wiki/The_Accountant_2',
  870028,
  'movie',
  'When an old acquaintance is murdered, Wolff is compelled to solve the case. Realizing more extreme measures are necessary, Wolff recruits his estranged and highly lethal brother, Brax, to help. In partnership with Marybeth Medina, they uncover a deadly conspiracy, becoming targets of a ruthless network of killers who will stop at nothing to keep their secrets buried.',
  '/lUvfTcOZiK0sdcX0WNLPbMyKjGm.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'the-accountant-2')
  and not exists (select 1 from media_item where tmdb_id = 870028 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where (lower(title) in ('the accountant 2', 'the accountant²') or (lower(title) = 'the accountant' and kind = 'movie' and year like '2025%'))
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'hero-2002',
  'movie',
  'Hero',
  '2002',
  'https://en.wikipedia.org/wiki/Hero_(2002_film)',
  79,
  'movie',
  'During China''s Warring States period, a district prefect arrives at the palace of Qin Shi Huang, claiming to have killed the three assassins who had made an attempt on the king''s life three years ago.',
  '/1NBtOH3KPU9UUp1vzVHJ8qzdW88.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'hero-2002')
  and not exists (select 1 from media_item where tmdb_id = 79 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'hero' and kind = 'movie' and year like '2002%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'alice-in-wonderland-2010',
  'movie',
  'Alice in Wonderland',
  '2010',
  'https://en.wikipedia.org/wiki/Alice_in_Wonderland_(2010_film)',
  12155,
  'movie',
  'Alice, now 19 years old, returns to the whimsical world she first entered as a child and embarks on a journey to discover her true destiny.',
  '/o0kre9wRCZz3jjSjaru7QU0UtFz.jpg',
  0,
  null,
  '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]',
  0,
  1797552000000,
  1797552000000
where not exists (select 1 from media_seed where id = 8)
  and not exists (select 1 from media_item where id = 'alice-in-wonderland-2010')
  and not exists (select 1 from media_item where tmdb_id = 12155 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'alice in wonderland' and kind = 'movie' and year like '2010%'
  );

-- Episode references for titles already on the site, and for a new title that was
-- stored earlier under a different id. Nothing else on those rows changes.

update media_item
set episodes = case
  when trim(episodes) = '[]' then '[{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}]'
  else substr(trim(episodes), 1, length(trim(episodes)) - 1) || ',' || '{"slug":"naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control","title":"Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control"}' || ']'
end
where not exists (select 1 from media_seed where id = 8)
  and episodes not like '%naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control%'
  and substr(trim(episodes), length(trim(episodes)), 1) = ']'
  and (
    id in ('star-trek-starfleet-academy', 'star-trek-discovery', 'star-trek-enterprise', 'star-trek-deep-space-nine', 'the-last-samurai', 'the-avengers-1998', 'dune-part-three', 'dune-part-two', 'dune-2021', 'dune-1984', 'the-fall-guy-1981', 'the-bionic-woman', 'top-gun-maverick', 'elf', 'how-the-grinch-stole-christmas', 'tombstone', 'the-accountant', 'the-accountant-2', 'hero-2002', 'alice-in-wonderland-2010', 'the-batman-part-ii', 'batman-v-superman-dawn-of-justice', 'on-her-majesty-s-secret-service', 'the-avengers-1961', 'avengers-doomsday', 'the-six-million-dollar-man', 'clarkson-s-farm')
    or (lower(title) = 'star trek: starfleet academy' and kind = 'tv')
    or (tmdb_id = 223530 and tmdb_type = 'tv')
    or (lower(title) = 'star trek: discovery' and kind = 'tv')
    or (tmdb_id = 67198 and tmdb_type = 'tv')
    or (lower(title) = 'star trek: enterprise' and kind = 'tv')
    or (tmdb_id = 314 and tmdb_type = 'tv')
    or (lower(title) = 'star trek: deep space nine' and kind = 'tv')
    or (tmdb_id = 580 and tmdb_type = 'tv')
    or (lower(title) = 'the last samurai')
    or (tmdb_id = 616 and tmdb_type = 'movie')
    or (lower(title) = 'the avengers' and kind = 'movie' and year like '1998%')
    or (tmdb_id = 9320 and tmdb_type = 'movie')
    or (lower(title) = 'dune: part three')
    or (tmdb_id = 1170608 and tmdb_type = 'movie')
    or (lower(title) = 'dune: part two')
    or (tmdb_id = 693134 and tmdb_type = 'movie')
    or (lower(title) = 'dune' and kind = 'movie' and year like '2021%')
    or (tmdb_id = 438631 and tmdb_type = 'movie')
    or (lower(title) = 'dune' and kind = 'movie' and year like '1984%')
    or (tmdb_id = 841 and tmdb_type = 'movie')
    or (lower(title) = 'the fall guy' and kind = 'tv' and year like '1981%')
    or (tmdb_id = 5031 and tmdb_type = 'tv')
    or (lower(title) = 'the bionic woman' and kind = 'tv' and year like '1976%')
    or (tmdb_id = 2275 and tmdb_type = 'tv')
    or (lower(title) = 'top gun: maverick')
    or (tmdb_id = 361743 and tmdb_type = 'movie')
    or (lower(title) = 'elf' and kind = 'movie' and year like '2003%')
    or (tmdb_id = 10719 and tmdb_type = 'movie')
    or (lower(title) = 'how the grinch stole christmas' and kind = 'movie' and year like '2000%')
    or (tmdb_id = 8871 and tmdb_type = 'movie')
    or (lower(title) = 'tombstone' and kind = 'movie' and year like '1993%')
    or (tmdb_id = 11969 and tmdb_type = 'movie')
    or (lower(title) = 'the accountant' and kind = 'movie' and year like '2016%')
    or (tmdb_id = 302946 and tmdb_type = 'movie')
    or ((lower(title) in ('the accountant 2', 'the accountant²') or (lower(title) = 'the accountant' and kind = 'movie' and year like '2025%')))
    or (tmdb_id = 870028 and tmdb_type = 'movie')
    or (lower(title) = 'hero' and kind = 'movie' and year like '2002%')
    or (tmdb_id = 79 and tmdb_type = 'movie')
    or (lower(title) = 'alice in wonderland' and kind = 'movie' and year like '2010%')
    or (tmdb_id = 12155 and tmdb_type = 'movie')
    or (lower(title) = 'the batman: part ii')
    or (tmdb_id = 806704 and tmdb_type = 'movie')
    or (lower(title) = 'batman v superman: dawn of justice')
    or (tmdb_id = 209112 and tmdb_type = 'movie')
    or (lower(title) = 'on her majesty''s secret service')
    or (tmdb_id = 668 and tmdb_type = 'movie')
    or (lower(title) = 'the avengers' and kind = 'tv' and year like '1961%')
    or (tmdb_id = 2473 and tmdb_type = 'tv')
    or (lower(title) = 'avengers: doomsday')
    or (lower(title) = 'the six million dollar man')
    or (tmdb_id = 1663 and tmdb_type = 'tv')
    or (lower(title) = 'clarkson''s farm')
    or (tmdb_id = 117648 and tmdb_type = 'tv')
  );

insert into media_seed (id, note)
select 8, 'episode-12'
where not exists (select 1 from media_seed where id = 8);
