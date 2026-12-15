-- New listings checked against the live Know Your Meme entries and source-hosted media.
WITH verified(entry_id, slug, title, year, tags, image) AS (VALUES
  (54, 'do-a-barrel-roll', 'Do a Barrel Roll', 1997, 'Star Fox 64 Peppy', 'entries/icons/original/000/000/054/Do_A_Barrel.jpg'),
  (260, 'the-game', 'THE GAME', 1977, 'you just lost the game', 'entries/icons/original/000/000/260/youjustlost.jpg'),
  (4795, 'i-like-trains', 'I Like Trains', 2010, 'asdfmovie', 'entries/icons/original/000/004/795/I-LIKE-TRAINS.jpg'),
  (27843, 'big-chungus', 'Big Chungus', 2018, 'Bugs Bunny Looney Tunes', 'entries/icons/original/000/027/843/chungcover.jpg'),
  (28232, 'staring-hamster', 'Staring Hamster', 2019, 'reaction image', 'entries/icons/original/000/028/232/hamster.jpg'),
  (30729, 'smudge-the-cat', 'Smudge the Cat', NULL, 'cat at dinner table confused cat', 'entries/icons/original/000/030/729/smudgeyyy.jpg'),
  (32436, 'club-penguin-is-kil', 'Club Penguin Is Kil', 2017, 'copypasta club penguin shutdown', 'entries/icons/original/000/032/436/Club_Penguin_is_kil_banner.jpg'),
  (34915, 'catjam-vibing-cat', 'CatJAM / Vibing Cat', 2020, 'grooving cat Twitch emote', 'photos/images/original/001/879/958/fb1.gif'),
  (35692, 'pop-cat', 'Pop Cat', 2020, 'Popcat Oatmeal lip sync', 'entries/icons/original/000/035/692/cover1.jpg'),
  (36317, 'hampter', 'Hampter', 2014, 'hamster', 'entries/icons/original/000/036/317/Screen_Shot_2021-01-18_at_1.13.24_PM.png'),
  (36940, 'cats-jamming-to-catjam', 'Cats Jamming to CatJAM', 2021, 'vibing cat Ievan Polkka', 'entries/icons/original/000/036/940/catjam-1.jpg'),
  (38417, 'oh-no-our-table-its-broken', 'Oh No! Our Table! It''s Broken!', 2016, 'AFV glass coffee table', 'entries/icons/original/000/038/417/tableheader.jpg'),
  (39248, 'subcultures/wordle', 'Wordle', 2021, 'Josh Wardle word puzzle', 'entries/icons/original/000/039/248/wordle-ad-free-josh-wardle.jpeg'),
  (41086, 'little-miss-memes--2', 'Little Miss Memes', 2021, 'Mr. Men book cover parodies', 'entries/icons/original/000/041/086/littlemissmemes.jpg'),
  (42079, 'chopper-crying', 'Chopper Crying', 2007, 'One Piece Tony Tony Chopper reaction', 'entries/icons/original/000/042/079/chopcrycover.jpg'),
  (43027, 'metal-pipe-falling-sound-effect', 'Metal Pipe Falling Sound Effect', 2020, 'metal pole sound', 'entries/icons/original/000/043/027/metalpipefalling.jpg'),
  (43456, 'en-passant-google-en-passant', 'En Passant / Google En Passant', 2018, 'chess holy hell', 'entries/icons/original/000/043/456/1.JPG'),
  (44353, 'orange-cat-behavior', 'Orange Cat Behavior', 2020, 'ginger cats share one brain cell', 'entries/icons/original/000/044/353/cover2.jpg'),
  (44867, 'i-am-a-surgeon-dr-han', 'I Am A Surgeon, Dr. Han!', 2023, 'The Good Doctor I am a sturgeon', 'entries/icons/original/000/044/867/surgeon.jpg'),
  (45575, 'black-cat-zoning-out', 'Black Cat Zoning Out', 2023, 'staring black cat', 'entries/icons/original/000/045/575/blackcatzoningout_meme.jpg'),
  (46138, 'cat-driving-a-car', 'Cat Driving a Car', 2023, 'Louie cat steering wheel', 'entries/icons/original/000/046/138/catdriving.jpg'),
  (46895, 'huh-cat', 'Huh? Cat', 2022, 'confused cat reaction', 'entries/icons/original/000/046/895/huh_cat.jpg'),
  (46919, 'cat-crunching-crunchy-cat', 'Cat Crunching / Crunchy Cat', 2022, 'cat chewing Luna', 'entries/icons/original/000/046/919/crunching_cat.jpg'),
  (47587, 'chipi-chipi-chapa-chapa-dubidubidu', 'Chipi Chipi Chapa Chapa / "Dubidubidu"', 2023, 'Christell dancing cat song', 'entries/icons/original/000/047/587/cover5.jpg'),
  (48019, 'spinning-chip', 'Spinning Chip', 2022, 'potato chip Funky Town', 'entries/icons/original/000/048/019/maxresdefault.jpg'),
  (48401, 'celeste-chapter-2-b-sides-last-screen', 'Celeste Chapter 2 B-Sides Last Screen', 2024, 'platforming Badeline diamonds', 'entries/icons/original/000/048/401/Screenshot_2024-02-13_at_11.02.30_AM.jpg'),
  (48516, 'sad-hamster-hamster-with-big-eyes', 'Sad Hamster / Hamster With Big Eyes', 2024, 'violin hamster woe is me', 'entries/icons/original/000/048/516/Screenshot_2024-02-20_at_10.43.43_AM.jpg'),
  (50925, 'very-demure-very-mindful', 'Very Demure, Very Mindful', 2024, 'Jools Lebron', 'entries/icons/original/000/050/925/demure.jpg'),
  (54839, 'the-game-is-called-x-because-of-the-name-of-the-characters', 'The Game Is Called X Because of the Name of the Characters', 2025, 'video game title acronym', 'entries/icons/original/000/054/839/characterscover.jpg')
), listings AS (
  SELECT *, 'https://knowyourmeme.com/memes/' || slug AS url FROM verified
)
INSERT INTO items (id, url, domain, title, year, source_kind, tags, preview_image_url, collection, status, evidence)
SELECT 'kym-entry-' || entry_id, url, 'knowyourmeme.com', title, year, 'wiki', tags,
       'https://i.kym-cdn.com/' || image, 'kym', 'published',
       json_array(json_object('kind', 'other', 'url', url, 'detail', 'Encyclopedia entry at Know Your Meme.'))
FROM listings WHERE NOT EXISTS (
  SELECT 1 FROM items WHERE collection = 'kym' AND lower(items.title) = lower(listings.title)
) ON CONFLICT DO NOTHING;

-- Entries added to Flashpoint after the date of the downloadable database.
WITH verified(uuid, title, year, kind, tags) AS (VALUES
  ('07bfecca-e8e1-479a-a28d-2cc770fa08f1', 'Create Your Own Spot Story!', 2016, 'project', 'scene creator Spot the Dog Penguin Books'),
  ('1e724da8-3869-4e0a-869a-e9881e5e5453', 'Ball Man', 2008, 'flash', 'Newgrounds Puffs and Penguin Productions'),
  ('2e155a4d-618f-4674-b33e-0377de81b344', 'QQ Beta 2 "Penguin Icon" Banner Ad', NULL, 'flash', 'QQ banner advertisement animation'),
  ('67a7bec4-83fc-4994-b66e-ca85e06cead3', 'Penguin Bomber', NULL, 'flash', 'Daily Reckless action dodge'),
  ('75eaae8c-2d57-4098-a771-e44091e424ca', 'Hole-y Golf', 2024, 'project', 'HTML5 Game Maker''s Toolkit Game Jam stealth'),
  ('8ef174ef-b4a5-4412-93a6-a6dd38a2ce41', 'Hamster Lost in Food', NULL, 'flash', 'Newgrounds Net Freedom Games matching puzzle')
), listings AS (
  SELECT *, 'https://flashpointarchive.org/view?id=' || uuid AS url FROM verified
)
INSERT INTO items (id, url, domain, title, year, source_kind, tags, preview_image_url, collection, status, evidence)
SELECT 'flashpoint-' || uuid, url, 'flashpointarchive.org', title, year, kind, tags,
       'https://infinity.unstable.life/images/Screenshots/' || substr(uuid, 1, 2) || '/' || substr(uuid, 3, 2) || '/' || uuid || '.png?type=jpg',
       'flashpoint', 'published', json_array(json_object('kind', 'other', 'url', url,
                                                         'detail', 'Entry and screenshot at Flashpoint Archive.'))
FROM listings WHERE true ON CONFLICT DO NOTHING;
