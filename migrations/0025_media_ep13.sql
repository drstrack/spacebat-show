-- Episode 13 titles. Ratings stay as they are.
-- New titles are inserted once. A title already stored, matched by id, TMDB id, or
-- title plus year, is left in place and only gains an episode reference.
-- media_seed id 9 is the once-only marker. Deleting one of these titles does not remove
-- the marker, so a later boot does not insert that title again.
-- Episode references are appended only when that slug is not already stored, so a retry
-- after a partial apply does not add the same mention twice.
-- Spaceballs (1987) and Spaceballs: The New One are separate films. The year is part of
-- the id and the title match, so 1987 does not block the sequel.
-- Blade is the 1998 Wesley Snipes film, not Blade Runner. Ray is the 2004 Jamie Foxx film.
-- Charlie and the Chocolate Factory is the 2005 Tim Burton film.
-- Top Gun (1986) and Top Gun: Maverick are separate films.
-- The Brand has no air date yet, so the year is "upcoming".
-- Not included: Captain America, and passing mentions.

-- New titles.

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'gran-torino',
  'movie',
  'Gran Torino',
  '2008',
  'https://en.wikipedia.org/wiki/Gran_Torino',
  13223,
  'movie',
  'Disgruntled Korean War veteran Walt Kowalski sets out to reform his neighbor, Thao Lor, a Hmong teenager who tried to steal Kowalski''s prized possession: a 1972 Gran Torino.',
  '/zUybYvxWdAJy5hhYovsXtHSWI1l.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'gran-torino')
  and not exists (select 1 from media_item where tmdb_id = 13223 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'gran torino'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'unforgiven',
  'movie',
  'Unforgiven',
  '1992',
  'https://en.wikipedia.org/wiki/Unforgiven',
  33,
  'movie',
  'William Munny is a retired, once-ruthless killer turned gentle widower and hog farmer. To help support his two motherless children, he accepts one last bounty-hunter mission to find the men who brutalized a prostitute. Joined by his former partner and a cocky greenhorn, he takes on a corrupt sheriff.',
  '/54roTwbX9fltg85zjsmrooXAs12.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'unforgiven')
  and not exists (select 1 from media_item where tmdb_id = 33 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'unforgiven' and kind = 'movie' and year like '1992%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-brand',
  'movie',
  'The Brand',
  'upcoming',
  null,
  972237,
  'movie',
  'A young man enters San Quentin and catches the attention of the powerful leader of a white prison gang, drawing him into a world of prison politics and the rise of an unprecedented criminal enterprise.',
  '/kD1JNqJ1afx7EAprZjugvoer2ID.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'the-brand')
  and not exists (select 1 from media_item where tmdb_id = 972237 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the brand' and kind = 'movie'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'spaceballs',
  'movie',
  'Spaceballs',
  '1987',
  'https://en.wikipedia.org/wiki/Spaceballs',
  957,
  'movie',
  'When the nefarious Dark Helmet hatches a plan to snatch Princess Vespa and steal her planet''s air, space-bum-for-hire Lone Starr and his clueless sidekick fly to the rescue. Along the way, they meet Yogurt, who puts Lone Starr wise to the power of "The Schwartz." Can he master it in time to save the day?',
  '/kNbaxEsnCyWBTfANVPHayujBsxp.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'spaceballs')
  and not exists (select 1 from media_item where tmdb_id = 957 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'spaceballs' and kind = 'movie' and year like '1987%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'spaceballs-the-new-one',
  'movie',
  'Spaceballs: The New One',
  '2027 (upcoming)',
  'https://en.wikipedia.org/wiki/Spaceballs:_The_New_One',
  1306322,
  'movie',
  'Forty years after the events of the first Spaceballs, the galaxy is once again under threat. A threat so evil, so unstoppable, so completely lacking in any original ideas, that it has vowed to bring back the past... every last bit of it. With Lone Starr in hiding, Queen Vespa on the throne, and the Schwartz stretched thinner than a franchise releasing TV episodes theatrically, the only hope for the galaxy is Vespa''s undisciplined son, Prince Starburst, and a mysterious Palace advisor named Destiny. Together, they must find Lone Starr, Yogurt, and any other iconic legacy characters fans are demanding before they discover the hard way that, while some threats you can fight, the reboot is not one of them.',
  '/2Aexrr55eKl75kf4SHzx0mYFEli.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'spaceballs-the-new-one')
  and not exists (select 1 from media_item where tmdb_id = 1306322 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) in ('spaceballs: the new one', 'spaceballs 2', 'spaceballs 2: the new one')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'ironheart',
  'tv',
  'Ironheart',
  '2025',
  'https://en.wikipedia.org/wiki/Ironheart_(miniseries)',
  114471,
  'tv',
  'After the events of Black Panther: Wakanda Forever, technology is pitted against magic when Riri Williams, a young, genius inventor determined to make her mark on the world, returns to her hometown of Chicago. Her unique take on building iron suits is brilliant, but in pursuit of her ambitions, she finds herself wrapped up with the mysterious yet charming Parker Robbins aka "The Hood."',
  '/dOh6MJpdlQhYpLBhzhNQeYGKTZ5.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'ironheart')
  and not exists (select 1 from media_item where tmdb_id = 114471 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'ironheart' and kind = 'tv'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'black-panther',
  'movie',
  'Black Panther',
  '2018',
  'https://en.wikipedia.org/wiki/Black_Panther_(film)',
  284054,
  'movie',
  'King T''Challa returns home to the reclusive, technologically advanced African nation of Wakanda to serve as his country''s new leader. However, T''Challa soon finds that he is challenged for the throne by factions within his own country as well as without. Using powers reserved to Wakandan kings, T''Challa assumes the Black Panther mantle to join with ex-girlfriend Nakia, the queen-mother, his princess-kid sister, members of the Dora Milaje (the Wakandan ''special forces'') and an American secret agent, to prevent Wakanda from being dragged into a world war.',
  '/uxzzxijgPIY7slzFvMotPv8wjKA.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'black-panther')
  and not exists (select 1 from media_item where tmdb_id = 284054 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'black panther' and kind = 'movie' and year like '2018%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'black-panther-wakanda-forever',
  'movie',
  'Black Panther: Wakanda Forever',
  '2022',
  'https://en.wikipedia.org/wiki/Black_Panther:_Wakanda_Forever',
  505642,
  'movie',
  'Queen Ramonda, Shuri, M’Baku, Okoye and the Dora Milaje fight to protect their nation from intervening world powers in the wake of King T’Challa’s death. As the Wakandans strive to embrace their next chapter, the heroes must band together with the help of War Dog Nakia and Everett Ross and forge a new path for the kingdom of Wakanda.',
  '/sv1xJUazXeYqALzczSZ3O6nkH75.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'black-panther-wakanda-forever')
  and not exists (select 1 from media_item where tmdb_id = 505642 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'black panther: wakanda forever'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'blade-1998',
  'movie',
  'Blade',
  '1998',
  'https://en.wikipedia.org/wiki/Blade_(1998_film)',
  36647,
  'movie',
  'The Daywalker known as "Blade" - a half-vampire, half-mortal man - becomes the protector of humanity against an underground army of vampires.',
  '/oWT70TvbsmQaqyphCZpsnQR7R32.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'blade-1998')
  and not exists (select 1 from media_item where tmdb_id = 36647 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'blade' and kind = 'movie' and year like '1998%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-legend-of-zelda',
  'movie',
  'The Legend of Zelda',
  '2027 (upcoming)',
  'https://en.wikipedia.org/wiki/The_Legend_of_Zelda_(film)',
  1177369,
  'movie',
  'A live-action adaptation of Nintendo''s Legend of Zelda video game series.',
  '/9qA9JEwEKbnkLuy03uPiRUpdHZ.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'the-legend-of-zelda')
  and not exists (select 1 from media_item where tmdb_id = 1177369 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the legend of zelda' and kind = 'movie'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'digger',
  'movie',
  'Digger',
  '2026',
  'https://en.wikipedia.org/wiki/Digger_(2026_film)',
  1248832,
  'movie',
  'The most powerful man in the world embarks on a frantic mission to prove he is humanity''s savior before the disaster he''s unleashed destroys everything.',
  '/1ATXKrIPJyKNwnJ6lcG088Sa6zi.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'digger')
  and not exists (select 1 from media_item where tmdb_id = 1248832 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'digger' and kind = 'movie' and year like '2026%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'eyes-wide-shut',
  'movie',
  'Eyes Wide Shut',
  '1999',
  'https://en.wikipedia.org/wiki/Eyes_Wide_Shut',
  345,
  'movie',
  'After Dr. Bill Harford''s wife, Alice, admits to having sexual fantasies about a man she met, Bill becomes obsessed with having a sexual encounter. He discovers an underground sexual group and attends one of their meetings -- and quickly discovers that he is in over his head.',
  '/knEIz1eNGl5MQDbrEAVWA7iRqF9.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'eyes-wide-shut')
  and not exists (select 1 from media_item where tmdb_id = 345 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'eyes wide shut'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'american-made',
  'movie',
  'American Made',
  '2017',
  'https://en.wikipedia.org/wiki/American_Made_(film)',
  337170,
  'movie',
  'The true story of pilot Barry Seal, who transported contraband for the CIA and the Medellin cartel in the 1980s.',
  '/23ILgoPSO5ShKcTZOuiTVfqFAUB.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'american-made')
  and not exists (select 1 from media_item where tmdb_id = 337170 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'american made' and kind = 'movie' and year like '2017%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'magnolia',
  'movie',
  'Magnolia',
  '1999',
  'https://en.wikipedia.org/wiki/Magnolia_(film)',
  334,
  'movie',
  'On one random day in the San Fernando Valley, a dying father, a young wife, a male caretaker, a famous lost son, a police officer in love, a boy genius, an ex-boy genius, a game show host and an estranged daughter will each become part of a dazzling multiplicity of plots, but one story.',
  '/tpfC325Jk6S38VTe5dDWjWtoyxr.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'magnolia')
  and not exists (select 1 from media_item where tmdb_id = 334 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'magnolia' and kind = 'movie' and year like '1999%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'collateral',
  'movie',
  'Collateral',
  '2004',
  'https://en.wikipedia.org/wiki/Collateral_(film)',
  1538,
  'movie',
  'Cab driver Max picks up a man who offers him $600 to drive him around. But the promise of easy money sours when Max realizes his fare is an assassin.',
  '/nV5316WUsVij8sVXLCF1g7TFitg.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'collateral')
  and not exists (select 1 from media_item where tmdb_id = 1538 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'collateral' and kind = 'movie' and year like '2004%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'american-psycho',
  'movie',
  'American Psycho',
  '2000',
  'https://en.wikipedia.org/wiki/American_Psycho_(film)',
  1359,
  'movie',
  'A wealthy New York investment banking executive hides his alternate psychopathic ego from his co-workers and friends as he escalates deeper into his illogical, gratuitous fantasies.',
  '/9uGHEgsiUXjCNq8wdq4r49YL8A1.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'american-psycho')
  and not exists (select 1 from media_item where tmdb_id = 1359 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'american psycho' and kind = 'movie' and year like '2000%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'ray-2004',
  'movie',
  'Ray',
  '2004',
  'https://en.wikipedia.org/wiki/Ray_(film)',
  1677,
  'movie',
  'Born on a sharecropping plantation in Northern Florida, Ray Charles went blind at seven. Inspired by a fiercely independent mom who insisted he make his own way, he found his calling and his gift behind a piano keyboard. Touring across the Southern musical circuit, the soulful singer gained a reputation and then exploded with worldwide fame when he pioneered coupling gospel and country together.',
  '/tSPC7sO2XYNL9QcMmK88tuUALL5.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'ray-2004')
  and not exists (select 1 from media_item where tmdb_id = 1677 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'ray' and kind = 'movie' and year like '2004%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'rob-lowe-the-outsider',
  'movie',
  'Rob Lowe: The Outsider',
  '2026',
  null,
  1802703,
  'movie',
  'Traces Lowe''s career from his breakout roles in “The Outsiders” and “St. Elmo’s Fire” to his Emmy-nominated performance on “The West Wing” and how he maintained his Hollywood career.',
  '/dydflxYhZ0UCS5gaz8iCKFcEAvE.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'rob-lowe-the-outsider')
  and not exists (select 1 from media_item where tmdb_id = 1802703 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'rob lowe: the outsider'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-outsiders',
  'movie',
  'The Outsiders',
  '1983',
  'https://en.wikipedia.org/wiki/The_Outsiders_(film)',
  227,
  'movie',
  'In 1960s Tulsa, class divisions ignite a violent rivalry between the working-class Greasers and the privileged Socs. When a deadly encounter forces two Greasers, Ponyboy and Johnny, to flee, their struggle for survival and redemption exposes the fragile innocence and enduring bonds of youth on the wrong side of town.',
  '/fWoauna09D6J1HsFwSlj32L2pOd.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'the-outsiders')
  and not exists (select 1 from media_item where tmdb_id = 227 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the outsiders' and kind = 'movie' and year like '1983%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'f1',
  'movie',
  'F1',
  '2025',
  'https://en.wikipedia.org/wiki/F1_(film)',
  911430,
  'movie',
  'Racing legend Sonny Hayes is coaxed out of retirement to lead a struggling Formula 1 team—and mentor a young hotshot driver—while chasing one more chance at glory.',
  '/9PXZIUsSDh4alB80jheWX4fhZmy.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'f1')
  and not exists (select 1 from media_item where tmdb_id = 911430 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'f1' and kind = 'movie' and year like '2025%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'mission-impossible-the-final-reckoning',
  'movie',
  'Mission: Impossible - The Final Reckoning',
  '2025',
  'https://en.wikipedia.org/wiki/Mission:_Impossible_–_The_Final_Reckoning',
  575265,
  'movie',
  'Ethan Hunt and team continue their search for the terrifying AI known as the Entity — which has infiltrated intelligence networks all over the globe — with the world''s governments and a mysterious ghost from Hunt''s past on their trail. Joined by new allies and armed with the means to shut the Entity down for good, Hunt is in a race against time to prevent the world as we know it from changing forever.',
  '/iKPsC9EFUafRP9SrUznI61getVP.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'mission-impossible-the-final-reckoning')
  and not exists (select 1 from media_item where tmdb_id = 575265 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) in ('mission: impossible - the final reckoning', 'mission: impossible – the final reckoning')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'knight-and-day',
  'movie',
  'Knight and Day',
  '2010',
  'https://en.wikipedia.org/wiki/Knight_and_Day',
  37834,
  'movie',
  'A fugitive couple goes on a glamorous and sometimes deadly adventure where nothing and no one – even themselves – are what they seem. Amid shifting alliances and unexpected betrayals, they race across the globe, with their survival ultimately hinging on the battle of truth vs. trust.',
  '/phhp52CZZJiGYmiOTp9ZBDkGHB3.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'knight-and-day')
  and not exists (select 1 from media_item where tmdb_id = 37834 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'knight and day'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'top-gear',
  'tv',
  'Top Gear',
  '2002–',
  'https://en.wikipedia.org/wiki/Top_Gear_(2002_TV_series)',
  45,
  'tv',
  'This fast-paced and stunt-filled motor show tests whether cars, both mundane and extraordinary, live up to their manufacturers'' claims. The long-running show travels to locations around the world, performing extreme stunts and challenges to see what the featured cars are capable of doing. The current hosts are Paddy McGuinness, Chris Harris and Andrew "Freddie" Flintoff.',
  '/aqM6QnuhSXzjHlKbXyKUqxaGiWu.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'top-gear')
  and not exists (select 1 from media_item where tmdb_id = 45 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'top gear' and kind = 'tv' and year like '2002%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'thor-ragnarok',
  'movie',
  'Thor: Ragnarok',
  '2017',
  'https://en.wikipedia.org/wiki/Thor:_Ragnarok',
  284053,
  'movie',
  'Thor is imprisoned on the other side of the universe and finds himself in a race against time to get back to Asgard to stop Ragnarok, the destruction of his home-world and the end of Asgardian civilization, at the hands of a powerful new threat, the ruthless Hela.',
  '/rzRwTcFvttcN1ZpX2xv4j3tSdJu.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'thor-ragnarok')
  and not exists (select 1 from media_item where tmdb_id = 284053 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'thor: ragnarok'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'saturday-night-live',
  'tv',
  'Saturday Night Live',
  '1975–',
  'https://en.wikipedia.org/wiki/Saturday_Night_Live',
  1667,
  'tv',
  'A late-night live television sketch comedy and variety show created by Lorne Michaels. The show''s comedy sketches, which parody contemporary culture and politics, are performed by a large and varying cast of repertory and newer cast members. Each episode is hosted by a celebrity guest, who usually delivers an opening monologue and performs in sketches with the cast, and features performances by a musical guest.',
  '/s1cZBqbMwAF3w8S3Yo0j5nr2Yuo.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'saturday-night-live')
  and not exists (select 1 from media_item where tmdb_id = 1667 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'saturday night live' and kind = 'tv'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-last-of-the-mohicans',
  'movie',
  'The Last of the Mohicans',
  '1992',
  'https://en.wikipedia.org/wiki/The_Last_of_the_Mohicans_(1992_film)',
  9361,
  'movie',
  'In war-torn colonial America, in the midst of a bloody battle between British, the French and Native American allies, the aristocratic daughter of a British Colonel and her party are captured by a group of Huron warriors. Fortunately, a group of three Mohican trappers comes to their rescue.',
  '/qzJMPWRtZveBkxXOv3ucWhoJuyj.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'the-last-of-the-mohicans')
  and not exists (select 1 from media_item where tmdb_id = 9361 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the last of the mohicans' and kind = 'movie' and year like '1992%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'the-incredibles',
  'movie',
  'The Incredibles',
  '2004',
  'https://en.wikipedia.org/wiki/The_Incredibles',
  9806,
  'movie',
  'Bob Parr has given up his superhero days to log in time as an insurance adjuster and raise his three children with his formerly heroic wife in suburbia. But when he receives a mysterious assignment, it''s time to get back into costume.',
  '/2LqaLgk4Z226KkgPJuiOQ58wvrm.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'the-incredibles')
  and not exists (select 1 from media_item where tmdb_id = 9806 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'the incredibles' and kind = 'movie' and year like '2004%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'pans-labyrinth',
  'movie',
  'Pan''s Labyrinth',
  '2006',
  'https://en.wikipedia.org/wiki/Pan%27s_Labyrinth',
  1417,
  'movie',
  'In post–civil war Spain, 10-year-old Ofelia moves with her pregnant mother to live under the control of her cruel stepfather. Drawn into a mysterious labyrinth, she meets a faun who reveals that she may be a lost princess from an underground kingdom. To return to her true father, she must complete a series of surreal and perilous tasks that blur the line between reality and fantasy.',
  '/khBQ6nN5FLfg9XgPXIZDkABJjqo.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'pans-labyrinth')
  and not exists (select 1 from media_item where tmdb_id = 1417 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) in ('pan''s labyrinth', 'el laberinto del fauno')
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'charlie-and-the-chocolate-factory',
  'movie',
  'Charlie and the Chocolate Factory',
  '2005',
  'https://en.wikipedia.org/wiki/Charlie_and_the_Chocolate_Factory_(film)',
  118,
  'movie',
  'A young boy wins a tour through the most magnificent chocolate factory in the world, led by the world''s most unusual candy maker.',
  '/iKP6wg3c6COUe8gYutoGG7qcPnO.jpg',
  0,
  null,
  '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]',
  0,
  1798070400000,
  1798070400000
where not exists (select 1 from media_seed where id = 9)
  and not exists (select 1 from media_item where id = 'charlie-and-the-chocolate-factory')
  and not exists (select 1 from media_item where tmdb_id = 118 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'charlie and the chocolate factory' and kind = 'movie' and year like '2005%'
  );

-- Episode references for titles already on the site, and for a new title that was
-- stored earlier under a different id. Nothing else on those rows changes.

update media_item
set episodes = case
  when trim(episodes) = '[]' then '[{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}]'
  else substr(trim(episodes), 1, length(trim(episodes)) - 1) || ',' || '{"slug":"christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai","title":"Christmas Eve Eve, Dan''s 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI"}' || ']'
end
where not exists (select 1 from media_seed where id = 9)
  and episodes not like '%christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai%'
  and substr(trim(episodes), length(trim(episodes)), 1) = ']'
  and (
    id in ('gran-torino', 'unforgiven', 'the-brand', 'spaceballs', 'spaceballs-the-new-one', 'ironheart', 'black-panther', 'black-panther-wakanda-forever', 'blade-1998', 'the-legend-of-zelda', 'digger', 'eyes-wide-shut', 'american-made', 'magnolia', 'collateral', 'american-psycho', 'ray-2004', 'rob-lowe-the-outsider', 'the-outsiders', 'f1', 'mission-impossible-the-final-reckoning', 'knight-and-day', 'top-gear', 'thor-ragnarok', 'saturday-night-live', 'the-last-of-the-mohicans', 'the-incredibles', 'pans-labyrinth', 'charlie-and-the-chocolate-factory', 'the-big-bang-theory', 'the-old-man-the-gun', 'superman', 'man-of-steel', 'avengers-doomsday', 'andor', 'star-wars-starfighter', 'project-hail-mary', 'spider-man-brand-new-day', 'vanilla-sky', 'top-gun-maverick', 'top-gun')
    or (lower(title) = 'gran torino')
    or (tmdb_id = 13223 and tmdb_type = 'movie')
    or (lower(title) = 'unforgiven' and kind = 'movie' and year like '1992%')
    or (tmdb_id = 33 and tmdb_type = 'movie')
    or (lower(title) = 'the brand' and kind = 'movie')
    or (tmdb_id = 972237 and tmdb_type = 'movie')
    or (lower(title) = 'spaceballs' and kind = 'movie' and year like '1987%')
    or (tmdb_id = 957 and tmdb_type = 'movie')
    or (lower(title) in ('spaceballs: the new one', 'spaceballs 2', 'spaceballs 2: the new one'))
    or (tmdb_id = 1306322 and tmdb_type = 'movie')
    or (lower(title) = 'ironheart' and kind = 'tv')
    or (tmdb_id = 114471 and tmdb_type = 'tv')
    or (lower(title) = 'black panther' and kind = 'movie' and year like '2018%')
    or (tmdb_id = 284054 and tmdb_type = 'movie')
    or (lower(title) = 'black panther: wakanda forever')
    or (tmdb_id = 505642 and tmdb_type = 'movie')
    or (lower(title) = 'blade' and kind = 'movie' and year like '1998%')
    or (tmdb_id = 36647 and tmdb_type = 'movie')
    or (lower(title) = 'the legend of zelda' and kind = 'movie')
    or (tmdb_id = 1177369 and tmdb_type = 'movie')
    or (lower(title) = 'digger' and kind = 'movie' and year like '2026%')
    or (tmdb_id = 1248832 and tmdb_type = 'movie')
    or (lower(title) = 'eyes wide shut')
    or (tmdb_id = 345 and tmdb_type = 'movie')
    or (lower(title) = 'american made' and kind = 'movie' and year like '2017%')
    or (tmdb_id = 337170 and tmdb_type = 'movie')
    or (lower(title) = 'magnolia' and kind = 'movie' and year like '1999%')
    or (tmdb_id = 334 and tmdb_type = 'movie')
    or (lower(title) = 'collateral' and kind = 'movie' and year like '2004%')
    or (tmdb_id = 1538 and tmdb_type = 'movie')
    or (lower(title) = 'american psycho' and kind = 'movie' and year like '2000%')
    or (tmdb_id = 1359 and tmdb_type = 'movie')
    or (lower(title) = 'ray' and kind = 'movie' and year like '2004%')
    or (tmdb_id = 1677 and tmdb_type = 'movie')
    or (lower(title) = 'rob lowe: the outsider')
    or (tmdb_id = 1802703 and tmdb_type = 'movie')
    or (lower(title) = 'the outsiders' and kind = 'movie' and year like '1983%')
    or (tmdb_id = 227 and tmdb_type = 'movie')
    or (lower(title) = 'f1' and kind = 'movie' and year like '2025%')
    or (tmdb_id = 911430 and tmdb_type = 'movie')
    or (lower(title) in ('mission: impossible - the final reckoning', 'mission: impossible – the final reckoning'))
    or (tmdb_id = 575265 and tmdb_type = 'movie')
    or (lower(title) = 'knight and day')
    or (tmdb_id = 37834 and tmdb_type = 'movie')
    or (lower(title) = 'top gear' and kind = 'tv' and year like '2002%')
    or (tmdb_id = 45 and tmdb_type = 'tv')
    or (lower(title) = 'thor: ragnarok')
    or (tmdb_id = 284053 and tmdb_type = 'movie')
    or (lower(title) = 'saturday night live' and kind = 'tv')
    or (tmdb_id = 1667 and tmdb_type = 'tv')
    or (lower(title) = 'the last of the mohicans' and kind = 'movie' and year like '1992%')
    or (tmdb_id = 9361 and tmdb_type = 'movie')
    or (lower(title) = 'the incredibles' and kind = 'movie' and year like '2004%')
    or (tmdb_id = 9806 and tmdb_type = 'movie')
    or (lower(title) in ('pan''s labyrinth', 'el laberinto del fauno'))
    or (tmdb_id = 1417 and tmdb_type = 'movie')
    or (lower(title) = 'charlie and the chocolate factory' and kind = 'movie' and year like '2005%')
    or (tmdb_id = 118 and tmdb_type = 'movie')
    or (lower(title) = 'the big bang theory' and kind = 'tv')
    or (tmdb_id = 1418 and tmdb_type = 'tv')
    or (lower(title) = 'the old man & the gun')
    or (lower(title) = 'superman' and kind = 'movie' and year like '2025%')
    or (tmdb_id = 1061474 and tmdb_type = 'movie')
    or (lower(title) = 'man of steel' and kind = 'movie' and year like '2013%')
    or (tmdb_id = 49521 and tmdb_type = 'movie')
    or (lower(title) = 'avengers: doomsday')
    or (lower(title) = 'andor' and kind = 'tv')
    or (lower(title) = 'star wars: starfighter')
    or (lower(title) = 'project hail mary')
    or (lower(title) = 'spider-man: brand new day')
    or (lower(title) = 'vanilla sky')
    or (lower(title) = 'top gun: maverick')
    or (tmdb_id = 361743 and tmdb_type = 'movie')
    or (lower(title) = 'top gun' and kind = 'movie' and year like '1986%')
    or (tmdb_id = 744 and tmdb_type = 'movie')
  );

insert into media_seed (id, note)
select 9, 'episode-13'
where not exists (select 1 from media_seed where id = 9);
