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
  ('kym-8e3d2d56cdeb73a205015c05', 'subcultures/italian-spiderman', '000/010/435/images.jpg')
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
