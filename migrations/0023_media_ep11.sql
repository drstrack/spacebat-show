-- Episode 11 titles. Ratings stay as they are.
-- New titles are inserted once. A title already stored, matched by id, TMDB id, or
-- title plus year, is left in place and only gains an episode reference.
-- media_seed id 7 is the once-only marker. Deleting one of these titles does not remove
-- the marker, so a later boot does not insert that title again.
-- Episode references are appended only when that slug is not already stored, so a retry
-- after a partial apply does not add the same mention twice.
-- Ghost in the Shell and Solaris each exist twice. The year is part of the id and the
-- title match, so 1995 does not block 2017 and 1972 does not block 2002.
-- Sparta has no air date and no poster yet, so the year is "upcoming" and the poster is empty.
-- Atlas Shrugged, John Wick (2014), Sin City, Watchmen, Spartacus, and Spaceballs are not included.

-- New titles.

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  '300',
  'movie',
  '300',
  '2007',
  'https://en.wikipedia.org/wiki/300_(film)',
  1271,
  'movie',
  'A story very loosely based the 480 B.C. Battle of Thermopylae, where the King of Sparta led his army against the advancing Persians.',
  '/h7Lcio0c9ohxPhSZg42eTlKIVVY.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = '300')
  and not exists (select 1 from media_item where tmdb_id = 1271 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = '300' and kind = 'movie' and year like '2007%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  '300-rise-of-an-empire',
  'movie',
  '300: Rise of an Empire',
  '2014',
  'https://en.wikipedia.org/wiki/300:_Rise_of_an_Empire',
  53182,
  'movie',
  'Greek general Themistocles attempts to unite all of Greece by leading the charge that will change the course of the war. Themistocles faces the massive invading Persian forces led by mortal-turned-god, Xerxes and Artemesia, the vengeful commander of the Persian navy.',
  '/wYDdWN1McB1Sio4z1dPSkb40Z78.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = '300-rise-of-an-empire')
  and not exists (select 1 from media_item where tmdb_id = 53182 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = '300: rise of an empire'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'sparta',
  'tv',
  'Sparta',
  'upcoming',
  null,
  345104,
  'tv',
  'Set set 20 years before the events of 300. Plot TBA.',
  null,
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'sparta')
  and not exists (select 1 from media_item where tmdb_id = 345104 and tmdb_type = 'tv')
  and not exists (
    select 1 from media_item
    where lower(title) = 'sparta' and kind = 'tv'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'guardians-of-the-galaxy',
  'movie',
  'Guardians of the Galaxy',
  '2014',
  'https://en.wikipedia.org/wiki/Guardians_of_the_Galaxy_(film)',
  118340,
  'movie',
  'Light years from Earth, 26 years after being abducted, Peter Quill finds himself the prime target of a manhunt after discovering an orb wanted by Ronan the Accuser.',
  '/r7vmZjiyZw9rpJMQJdXpjgiCOk9.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'guardians-of-the-galaxy')
  and not exists (select 1 from media_item where tmdb_id = 118340 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'guardians of the galaxy' and kind = 'movie' and year like '2014%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'good-morning-vietnam',
  'movie',
  'Good Morning, Vietnam',
  '1987',
  'https://en.wikipedia.org/wiki/Good_Morning,_Vietnam',
  801,
  'movie',
  'A disk jockey goes to Vietnam to work for the Armed Forces Radio Service. While he becomes popular among the troops, his superiors disapprove of his humor.',
  '/sreISlFUn5TyR41QNjlfAdX5SEW.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'good-morning-vietnam')
  and not exists (select 1 from media_item where tmdb_id = 801 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'good morning, vietnam'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'mr-nobody',
  'movie',
  'Mr. Nobody',
  '2009',
  'https://en.wikipedia.org/wiki/Mr._Nobody_(film)',
  31011,
  'movie',
  'Nemo Nobody leads an ordinary existence with his wife and 3 children; one day, he wakes up as a mortal centenarian in the year 2092.',
  '/qNkIONc4Rgmzo23ph7qWp9QfVnW.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'mr-nobody')
  and not exists (select 1 from media_item where tmdb_id = 31011 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'mr. nobody'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'children-of-men',
  'movie',
  'Children of Men',
  '2006',
  'https://en.wikipedia.org/wiki/Children_of_Men',
  9693,
  'movie',
  'In 2027, in a chaotic world in which humans can no longer procreate, a former activist agrees to help transport a miraculously pregnant woman to a sanctuary at sea, where her child''s birth may help scientists save the future of humankind.',
  '/k9IAS4TehZFcKi4HVByxZNPfqex.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'children-of-men')
  and not exists (select 1 from media_item where tmdb_id = 9693 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'children of men'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'ghost-in-the-shell-1995',
  'movie',
  'Ghost in the Shell',
  '1995',
  'https://en.wikipedia.org/wiki/Ghost_in_the_Shell_(1995_film)',
  9323,
  'movie',
  'In the year 2029, the barriers of our world have been broken down by the net and by cybernetics, but this brings new vulnerability to humans in the form of brain-hacking. When a highly-wanted hacker known as ''The Puppetmaster'' begins involving them in politics, Section 9, a group of cybernetically enhanced cops, are called in to investigate and stop the Puppetmaster.',
  '/9gC88zYUBARRSThcG93MvW14sqx.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'ghost-in-the-shell-1995')
  and not exists (select 1 from media_item where tmdb_id = 9323 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'ghost in the shell' and kind = 'movie' and year like '1995%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'ghost-in-the-shell-2017',
  'movie',
  'Ghost in the Shell',
  '2017',
  'https://en.wikipedia.org/wiki/Ghost_in_the_Shell_(2017_film)',
  315837,
  'movie',
  'In the near future, Major is the first of her kind: a human saved from a terrible crash, then cyber-enhanced to be a perfect soldier devoted to stopping the world''s most dangerous criminals.',
  '/zCtL3UBgCoZzd7XTVGhvl6XY75E.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'ghost-in-the-shell-2017')
  and not exists (select 1 from media_item where tmdb_id = 315837 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'ghost in the shell' and kind = 'movie' and year like '2017%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'john-wick-chapter-2',
  'movie',
  'John Wick: Chapter 2',
  '2017',
  'https://en.wikipedia.org/wiki/John_Wick:_Chapter_2',
  324552,
  'movie',
  'John Wick is forced out of retirement by a former associate looking to seize control of a shadowy international assassins'' guild. Bound by a blood oath to aid him, Wick travels to Rome and does battle against some of the world''s most dangerous killers.',
  '/hXWBc0ioZP3cN4zCu6SN3YHXZVO.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'john-wick-chapter-2')
  and not exists (select 1 from media_item where tmdb_id = 324552 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'john wick: chapter 2'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'solaris-1972',
  'movie',
  'Solaris',
  '1972',
  'https://en.wikipedia.org/wiki/Solaris_(1972_film)',
  593,
  'movie',
  'A psychologist is sent to a space station orbiting a planet called Solaris to investigate the death of a doctor and the mental problems of cosmonauts on the station. He soon discovers that the water on the planet is a type of brain which brings out repressed memories and obsessions.',
  '/pgqj7QoBPWFLLKtLEpPmFYFRMgB.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'solaris-1972')
  and not exists (select 1 from media_item where tmdb_id = 593 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'solaris' and kind = 'movie' and year like '1972%'
  );

insert into media_item (
  id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, poster_path,
  best_guess, best_guess_reason, episodes, sort_rank, created_at, updated_at
)
select
  'solaris-2002',
  'movie',
  'Solaris',
  '2002',
  'https://en.wikipedia.org/wiki/Solaris_(2002_film)',
  2103,
  'movie',
  'A troubled psychologist is sent to investigate the crew of an isolated research station orbiting a bizarre planet.',
  '/drdrB1hEZmzFlK1xtW5HMxK3LUJ.jpg',
  0,
  null,
  '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]',
  0,
  1797033600000,
  1797033600000
where not exists (select 1 from media_seed where id = 7)
  and not exists (select 1 from media_item where id = 'solaris-2002')
  and not exists (select 1 from media_item where tmdb_id = 2103 and tmdb_type = 'movie')
  and not exists (
    select 1 from media_item
    where lower(title) = 'solaris' and kind = 'movie' and year like '2002%'
  );

-- Episode references for titles already on the site. Nothing else on those rows changes.

update media_item
set episodes = case
  when trim(episodes) = '[]' then '[{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}]'
  else substr(trim(episodes), 1, length(trim(episodes)) - 1) || ',' || '{"slug":"spin-the-gunn-100-a-punch-trade-in-education-diy-gpu","title":"Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU"}' || ']'
end
where not exists (select 1 from media_seed where id = 7)
  and episodes not like '%spin-the-gunn-100-a-punch-trade-in-education-diy-gpu%'
  and substr(trim(episodes), length(trim(episodes)), 1) = ']'
  and (
    id in ('300', '300-rise-of-an-empire', 'sparta', 'guardians-of-the-galaxy', 'good-morning-vietnam', 'mr-nobody', 'children-of-men', 'ghost-in-the-shell-1995', 'ghost-in-the-shell-2017', 'john-wick-chapter-2', 'solaris-1972', 'solaris-2002', 'blade-runner-2099', 'the-batman', 'the-batman-part-ii', 'man-of-tomorrow', 'avengers-doomsday', 'spider-man-brand-new-day', 'andor', 'batman-returns')
    or (lower(title) = '300' and kind = 'movie' and year like '2007%')
    or (tmdb_id = 1271 and tmdb_type = 'movie')
    or lower(title) = '300: rise of an empire'
    or (tmdb_id = 53182 and tmdb_type = 'movie')
    or (lower(title) = 'sparta' and kind = 'tv')
    or (tmdb_id = 345104 and tmdb_type = 'tv')
    or (lower(title) = 'guardians of the galaxy' and kind = 'movie' and year like '2014%')
    or (tmdb_id = 118340 and tmdb_type = 'movie')
    or lower(title) = 'good morning, vietnam'
    or (tmdb_id = 801 and tmdb_type = 'movie')
    or lower(title) = 'mr. nobody'
    or (tmdb_id = 31011 and tmdb_type = 'movie')
    or lower(title) = 'children of men'
    or (tmdb_id = 9693 and tmdb_type = 'movie')
    or (lower(title) = 'ghost in the shell' and kind = 'movie' and year like '1995%')
    or (tmdb_id = 9323 and tmdb_type = 'movie')
    or (lower(title) = 'ghost in the shell' and kind = 'movie' and year like '2017%')
    or (tmdb_id = 315837 and tmdb_type = 'movie')
    or lower(title) = 'john wick: chapter 2'
    or (tmdb_id = 324552 and tmdb_type = 'movie')
    or (lower(title) = 'solaris' and kind = 'movie' and year like '1972%')
    or (tmdb_id = 593 and tmdb_type = 'movie')
    or (lower(title) = 'solaris' and kind = 'movie' and year like '2002%')
    or (tmdb_id = 2103 and tmdb_type = 'movie')
    or (lower(title) = 'blade runner 2099' and kind = 'tv')
    or (lower(title) = 'the batman' and kind = 'movie' and year like '2022%')
    or (tmdb_id = 414906 and tmdb_type = 'movie')
    or lower(title) = 'the batman: part ii'
    or (tmdb_id = 806704 and tmdb_type = 'movie')
    or lower(title) = 'man of tomorrow'
    or (tmdb_id = 1523140 and tmdb_type = 'movie')
    or lower(title) = 'avengers: doomsday'
    or lower(title) = 'spider-man: brand new day'
    or (lower(title) = 'andor' and kind = 'tv')
    or lower(title) = 'batman returns'
  );

insert into media_seed (id, note)
select 7, 'episode-11'
where not exists (select 1 from media_seed where id = 7);
