-- Verified covers for entries whose public dataset contains titles only.
WITH verified(id, source, image) AS (VALUES
  ('kym-d936608baaacc6b762c14b0c', 'subcultures/cats', '000/007/263/photo_cat2.jpg'),
  ('kym-d4f38ebf7585b4dedf085885', 'cats-watching-cats', '000/030/492/cats.jpg'),
  ('kym-6b2bd0cba363a35beab942fa', 'nyan-cat', '000/005/608/nyan-cat-01-625x450.jpg'),
  ('kym-26709b0d32663e135263e3a1', 'reaction-images', '000/002/684/reactionimage.jpg'),
  ('kym-3dde53407f7aed4bf14274cc', 'vince-mcmahon-reaction', '000/016/911/mcmahongif.PNG'),
  ('kym-f05c46f9f8194c1a92d0688e', 'kocoum-reaction-gifs', '000/018/361/kocoum.jpg'),
  ('kym-06a19a7b255f604b0f467406', 'pride-reaction', '000/023/197/pride.jpg'),
  ('kym-8621d98f0bbaaea999c17133', 'weird-twitter', '000/011/544/Screen_shot_2012-10-19_at_4.06.36_PM.png'),
  ('kym-efb37425bcbf3e1108940842', 'people/internet-historian', '000/023/747/thingy.png'),
  ('kym-880c6f85d202446d7d2f1120', 'internet-food', '000/012/590/images_(3).jpg'),
  ('kym-2e44774549efc86680283d94', 'boneless-pizza', '000/023/186/Boneless_Pizza_0-15_screenshot.png'),
  ('kym-b0ffb3e1ee77e364996aa50b', 'pizza-moon-pizza-time', '000/013/399/PIZZA_TIME.png'),
  ('kym-438659b9eeb43a659357e65f', 'gimme-pizza', '000/004/043/Gimmie_Pizza_banner.jpg'),
  ('kym-3212cbc320f1a81cd9960e88', 'pizza-john', '000/008/963/tumblr_lpryveRLac1qceqlm.jpg'),
  ('kym-c49969c80dc2289a5ef97094', 'subcultures/hamsters', '000/016/471/tumblr_nc0v5kMzSX1tkib1lo1_500.png'),
  ('kym-909587de441f494aebadcddb', 'hamster-butts', '000/015/644/hamuketsu.jpg'),
  ('kym-8931144fa00421390aaa3484', 'blatant-badger', '000/006/244/hi.jpeg'),
  ('kym-f8b0a788a9a0115160cdf36f', 'tiny-hamster', '000/018/390/Screen_Shot_2015-07-02_at_1.04.31_PM.png'),
  ('kym-d5a1379f0431a6af8ba5e604', 'heartless-honey-badger', '000/005/976/honeybadger1.jpg'),
  ('kym-c4e793c81ee40370d827d0cb', 'doge', '000/013/564/doge.jpg'),
  ('kym-2993b4018fd1db97138db824', 'the-next-doge', '000/020/998/300x300.jpg'),
  ('kym-3683699f949549e1177e9518', 'ironic-doge-memes', '000/028/075/nu_doge_thumb.png'),
  ('kym-4e6138191111c90de701428e', 'subcultures/club-penguin', '000/006/748/qAvpoRiOsPFflWJ-800x450-noPad.jpg'),
  ('kym-30bcb16782fce3bb6497384a', 'subcultures/club-penguin-armies', '000/015/869/download_(54).jpg'),
  ('kym-6ef9efb6f9d6338db0e22215', 'fake-club-penguin-bans', '000/005/127/urbannedcp.jpg'),
  ('kym-30a04fa547e32128c2069b36', 'sites/club-penguin-fanon-wiki', '000/010/161/Wiki.png'),
  ('kym-37b455a8e50d13b3b6b494a9', 'events/tipping-the-club-penguin-iceberg', '000/002/786/iceberg.png'),
  ('kym-aef2044f82531c20dd8ac6e8', 'programming-beaver', '000/009/147/prog_beaver.png'),
  ('kym-2778e7b4ac0cade22fd5ac03', 'im-not-a-program', '000/004/722/Garrett-Hedlund-Tron.jpg'),
  ('kym-8e3d2d56cdeb73a205015c05', 'subcultures/italian-spiderman', '000/010/435/images.jpg'),
  ('kym-f8bffcd1ba59ddb5bcffc914', '%CD%A1-%CD%9C%CA%96-%CD%A1-lenny-face', '000/011/764/LennyFace.jpg'),
  ('kym-0c9a4304ffd9a45905c6685a', 'intensifies', '000/013/951/3ce.png'),
  ('kym-39bc950813498392ba106b1b', 'actual-advice-mallard', '000/011/843/mallard.PNG'),
  ('kym-0c3f088b8a37eefd1574d6a4', 'sites/agario', '000/017/976/images.akamai.steamusercontent.com.png'),
  ('kym-2b000d01ddf76ca92f341b20', 'ah-i-see-youre-a-man-of-culture-as-well', '000/022/506/7c6.jpg'),
  ('kym-1d547c235690de30749550d2', 'awkward-moment-seal', '000/015/378/lttujcv.jpg'),
  ('kym-1d6851aeb256fa217bb11424', 'bad-luck-brian', '000/009/515/BadLuckBryan.jpg'),
  ('kym-d3069dca479398fad73df381', 'breadfish', '000/006/502/maxresdefault.jpg'),
  ('kym-409df14ffb144cc6db578c31', 'college-freshman', '000/006/474/asdfsdf.jpg'),
  ('kym-92657cda17360fc4d8156bc4', 'conspiracy-keanu', '000/007/630/conspiracykeanu.jpg'),
  ('kym-b0237ed450a34e830e92d1b9', 'distracted-boyfriend', '000/023/732/damngina.jpg'),
  ('kym-51d0d33e7593d0cefe8abfa3', 'events/endless-eight-kyon-kun-denwa', '000/003/035/endless_eight.jpg'),
  ('kym-a2b955071cf749ce9af00645', 'feeling-cute-might-delete-later', '000/023/575/squiddz.jpg'),
  ('kym-317398a530531aebdd85f992', 'first-world-problems', '000/006/236/1stWorld.jpg'),
  ('kym-a8abfc30f137a21033f50b7c', 'flipping-tables-%E2%95%AF%E2%96%A1%E2%95%AF%EF%B8%B5-%E2%94%BB%E2%94%81%E2%94%BB', '000/006/306/Flipping_Tables_Banner.jpg'),
  ('kym-866bcdf840cdf8b26d4d48e3', 'forever-alone', '000/003/619/ForeverAlone.jpg'),
  ('kym-35eace3fdb476307788c43e1', 'people/gabe-newell', '000/003/681/maxresdefault.jpg'),
  ('kym-21ceffad3e2cf920e99f1400', 'events/gamergate', '000/016/375/Gamergate.jpg'),
  ('kym-584414fcd611afb4d5a2b03a', 'gondola', '000/019/254/gondola.png'),
  ('kym-06825175368c66bcf0a3e80b', 'grape-kun', '000/022/854/Grape-kun_and_Hululu.png'),
  ('kym-7151144b166d0afe64df216f', 'grumpy-cat', '000/011/365/GRUMPYCAT.jpg'),
  ('kym-fdbd9233dc359208ea80f93b', 'he-protec-but-he-also-attac', '000/022/574/a7c.jpg'),
  ('kym-e1b5a0fb7aa38fcecd068307', 'john-is-kill', '000/015/261/johnnnn.jpg'),
  ('kym-0956c5beebae035b39b30df8', 'katy-t3h-pengu1n-of-d00m', '000/012/092/maxresdefault.jpg'),
  ('kym-a8a955517f0d1ef3d04ed058', 'lil-bub', '000/011/142/lilbub.PNG'),
  ('kym-2eb254320f66f901a263c6ff', 'events/lulzsec-hacks', '000/006/108/somehwat-mad-completely-mad-u-mad-madad1.jpg'),
  ('kym-7bf13806330334b3db67bdd3', 'me-gusta', '000/002/252/NoMeGusta.jpg'),
  ('kym-ac3c0f175b18c8ea021866c6', 'moon-moon', '000/012/917/MOONMOON.jpg'),
  ('kym-97cb15ce6a35d1bedd8c6619', 'subcultures/my-little-pony-friendship-is-magic', '000/005/014/MyLittlePony.jpg'),
  ('kym-622617dd734b57d12789b44a', 'navy-seal-copypasta', '000/010/587/Navy_Seal.jpg'),
  ('kym-a9ab07628adc36d8c83585e0', 'no-rage-face', '000/007/423/RageFace.jpg'),
  ('kym-a45821b35e0c97d4506e93c8', 'nyanyanyanyanyanyanya', '000/005/612/nyanyanyanyanya.jpg'),
  ('kym-4564a63919557be859592597', 'ok-symbol-%F0%9F%91%8C', '000/022/718/okgesture.PNG'),
  ('kym-e57ed8da97b5b787534041d5', 'pepe-the-frog', '000/017/618/pepefroggie.jpg'),
  ('kym-cbaec2154f5fa05466b1346b', 'portal-2-space-personality-core', '000/005/641/w4b82vI.jpg'),
  ('kym-08c90d934d51714cc8782439', 'robot-unicorn-attack-harmony-harmony', '000/002/098/-v-_background.png'),
  ('kym-513622fcbd7b19105196f437', 'rules-of-the-internet', '000/001/517/Rules_of_the_Internet_Banner.jpg'),
  ('kym-c19b9b7b4b7824254ea2e3eb', 'sheltering-suburban-mom', '000/005/836/Sheltered_Suburban_mom_banner.jpg'),
  ('kym-33615235d4cddd9ce37a5d69', 'slender-man', '000/001/676/slenderman.thumbnail.jpg'),
  ('kym-602aa7c2c84ab8a2e86c5bf5', 'smugleaf', '000/002/689/180px-494Tsutarja.png'),
  ('kym-7d900dde274bccf9b173f883', 'spoopy', '000/014/011/Spoopy_banner_image.jpg'),
  ('kym-a9f3d011fbfb058ed94f55a6', 'thats-racist', '000/002/135/thats_racist.jpg'),
  ('kym-22969e191d2560f3ce0770ba', 'theyre-taking-the-hobbits-to-isengard', '000/000/673/maxresdefault.jpg'),
  ('kym-07f4e02bbd67e34d8dc97616', 'this-is-fine', '000/018/012/this_is_fine.jpeg'),
  ('kym-355048b69304e1376e78d6a2', 'troll-science-troll-physics', '000/003/992/trollscience.jpg'),
  ('kym-04a53bfacf05d5eea44ae9e5', 'virgin-vs-chad', '000/023/200/cover8.jpg'),
  ('kym-98b6ebc0b76da0e983d3febb', 'wew-lad', '000/017/691/1387129468802.png'),
  ('kym-8b89b079c49f2b975c4a3df4', 'where-is-your-god-now', '000/001/851/Screenshot_4.jpg'),
  ('kym-f075dd91cfffd7f96e88cae2', 'yao-ming-face-bitch-please', '000/005/180/YaoMingMeme.jpg'),
  ('kym-76bae54201b3935ed642fc49', 'you-dont-say--3', '000/007/666/_57c8a1a431a592af806925e57258202f.png'),
  ('kym-06b83a8f09711280fec30dbf', 'sites/ytmnd', '000/001/443/c6c.jpg'),
  ('kym-1107fcc3c4d9c42c391cdbc0', 'zerg-rush', '000/000/927/zerg-rush-cover.jpg'),
  ('kym-9f8c847cea2f211946786544', 'events/2020-april-fools-day', '000/033/405/April_Fools_Day_2020_Banner_1.jpg'),
  ('kym-257c793c19212fe91f02abb6', '1700s-sea-shanties', '000/033/429/cover2.jpg'),
  ('kym-98676f41e8c6d66796d79f08', 'astronomia', '000/033/347/Tony_Igy_-_Astronomia_(Official_Video)_0-59_screenshot.png'),
  ('kym-506ea74b2807bf5ef6ceb945', 'waffle-house-index', '000/033/325/waffle.jpg'),
  ('kym-5827d8b677972a2621c128e8', 'zipper', '000/033/433/zipper-t-bunny-animal-crossing-ftr_1xmna2834w3ly1ec6wv69n3iwd.jpg')
)
UPDATE items
SET preview_image_url = 'https://i.kym-cdn.com/entries/icons/original/' || verified.image,
    evidence = json_insert(evidence, '$[#]', json_object(
      'kind', 'other', 'url', 'https://knowyourmeme.com/memes/' || verified.source,
      'detail', 'Entry and cover image at Know Your Meme.'
    ))
FROM verified
WHERE items.id = verified.id AND collection = 'kym' AND status = 'published'
  AND json_array_length(labels) = 0 AND preview_image_url IS NULL;

-- Screenshots and original artwork for games and archived sites.
WITH verified(id, source, image, detail) AS (VALUES
  ('flashpoint-0123d4c6-6b49-4f9a-91e1-75aee8861ae4', 'https://flashpointarchive.org/view?id=0123d4c6-6b49-4f9a-91e1-75aee8861ae4', 'https://infinity.unstable.life/images/Screenshots/01/23/0123d4c6-6b49-4f9a-91e1-75aee8861ae4.png?type=jpg', 'Gameplay screenshot from Flashpoint Archive.'),
  ('flashpoint-9b04fc8f-0dfc-b067-76d3-6aaaa055af14', 'https://flashpointarchive.org/view?id=9b04fc8f-0dfc-b067-76d3-6aaaa055af14', 'https://infinity.unstable.life/images/Screenshots/9b/04/9b04fc8f-0dfc-b067-76d3-6aaaa055af14.png?type=jpg', 'Gameplay screenshot from Flashpoint Archive.'),
  ('flashpoint-b81940c5-9734-43af-9ee4-537d204b97f7', 'https://flashpointarchive.org/view?id=b81940c5-9734-43af-9ee4-537d204b97f7', 'https://infinity.unstable.life/images/Screenshots/b8/19/b81940c5-9734-43af-9ee4-537d204b97f7.png?type=jpg', 'Screenshot from Flashpoint Archive.'),
  ('flashpoint-6e3b88cc-439b-4140-a838-c3fe7fe35c41', 'https://flashmuseum.net/game/amorphous-e5w/', 'https://flashmuseum.net/wp-content/uploads/images/game-screenshot/a/amorphous-screenshot-e5w.webp', 'Flash Museum screenshot of Amorphous+ by Innocuous Games.'),
  ('jaup-2389', 'https://bluef00t.neocities.org/', 'https://bluef00t.neocities.org/imgs/frontpage/comic_puff.jpg', 'Original artwork from the Comics section of the homepage.'),
  ('jaup-2476', 'https://batstonight.neocities.org/', 'https://batstonight.neocities.org/uploads/index.png', 'Original illustration on the Bats Tonight homepage.'),
  ('jaup-2513', 'https://dshifter.place/', 'https://dshifter.place/site-art/OmegaPopout.png', 'Artwork on the creator’s current homepage.'),
  ('vistar-95', 'https://commtechlab.msu.edu/sites/dlc-me/zoo/microbes/agrobacterium.html', 'https://commtechlab.msu.edu/sites/dlc-me/zoo/microbes/media/agrobacter.jpg', 'Agrobacterium image by Shirley Owens at Michigan State University’s Comm Tech Lab.')
)
UPDATE items
SET preview_image_url = verified.image,
    evidence = json_insert(evidence, '$[#]', json_object('kind', 'other', 'url', verified.source, 'detail', verified.detail))
FROM verified
WHERE items.id = verified.id AND collection IN ('flashpoint', 'jaup', 'vistar') AND status = 'published'
  AND preview_image_url IS NULL AND NOT EXISTS (
    SELECT 1 FROM json_each(items.labels) WHERE value IN ('adult', 'shock')
  );
