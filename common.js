/* Chump Change shared: data, chrome, effects, account */
(() => {
  /* AFFILIATE LINKS: paste your referral URL between the quotes for any casino.
     Filled-in links replace the normal casino link everywhere on the site.
     Every outbound casino link opens in a new tab with rel="noopener sponsored". */
  const AFFILIATES = {
    /* "stake": 'https://stake.us/?c=Chump', // Stake.us: closed to new signups as of Dec 10, 2026 (see CLOSED_TO_NEW). Uncomment to restore. */
    "crowncoins": '', // Crown Coins
    "zula": 'https://www.zulacasino.com/signup/0b0b5410-6b88-4a01-bf59-7e5f019ef0ed', // Zula Casino
    "acebet": 'https://acebet.cc/welcome/r/chumpchange', // AceBet
    "sportzino": '', // Sportzino
    "luckylandcasino": '', // LuckyLand Casino
    "legendz": '', // Legendz
    "mcluck": '', // McLuck
    "playfame": '', // PlayFame
    "hellomillions": '', // HelloMillions
    "lonestar": 'https://www.lonestarcasino.com/refer/3600478', // LoneStar
    "spinblitz": '', // SpinBlitz
    "pulsz": '', // Pulsz
    "coinsbackcasino": '', // CoinsBack Casino
    "realprize": 'https://realprize.com/refer/3301416', // RealPrize
    "pulszbingo": '', // Pulsz Bingo
    "spinquest": 'https://spinquest.com?u=Chump', // SpinQuest
    "chumba": '', // Chumba Casino
    "shuffle": '', // Shuffle
    "myprize": 'https://myprize.us/invite/player7665969365033', // MyPrize
    "modo": 'https://modo.us?referralCode=FDRR9G', // Modo
    "rebet": '', // ReBet
    "dogghouse": 'https://snoopdogg.onelink.me/Iztv/U-CAS-5RS-YP', // Dogg House
    "rainbetus": '', // Rainbet.us
    "rolla": '', // Rolla
    "wowvegas": 'https://www.wowvegas.com/?raf=13106553', // WOW Vegas
    "novig": '', // Novig
    "casinio": '', // Casinio
    "mojogo": '', // Mojogo
    "jollysweeps": '', // JollySweeps
    "runeriches": '', // RuneRiches
    "spree": '', // Spree
    "megabonanza": '', // MegaBonanza
    "jackpota": '', // Jackpota
    "pickem": '', // PickEm
    "upup": '', // UpUp
    "baba": '', // Baba
    "jackpotdaily": '', // Jackpot Daily
    "stackr": '', // Stackr
    "dara": '', // Dara
    "fortunarush": '', // FortunaRush
    "vegasbuilder": '', // VegasBuilder
    "slothub": '', // SlotHub
    "crazycoins": '', // Crazy Coins
    "joya": '', // Joya
    "coinz": '', // Coinz
    "sweepstakescasino": '', // SweepstakesCasino
    "thrillcoins": 'https://thrillcoins.com/?ref=r_cnj247', // ThrillCoins
    "bangcoins": 'https://bangcoins.com/?ref=r_cassie247', // BangCoins
    "dimesweeps": '', // DimeSweeps
    "sweepsroyal": '', // SweepsRoyal
    "richsweeps": '', // RichSweeps
    "speedsweeps": 'https://speedsweeps.com/?ref=r_cassieholi', // SpeedSweeps
    "jackpotgo": '', // Jackpot Go
    "cidercasino": '', // Cider Casino
    "luckyrush": '', // LuckyRush
    "cardcrush": 'https://www.cardcrush.com/lp/raf?r=6117fcba%2F118448001', // Card Crush
    "zumbacards": '', // Zumba Cards
    "luckyhands": 'https://luckyhands.com/login?tab=sign-up&code=936ad265-0cf2-4576-b2be-6914487471a0', // LuckyHands
    "fortunewins": 'https://track.fortunecoins.fun/click?o=1&a=102659&c=16', // Fortune Wins (affiliate)
    "fortunepurple": '', // FortunePurple
    "courtside": '', // Courtside
    "chipnwin": '', // ChipNWin
    "clubs": '', // Clubs
    "yaycasino": 'https://www.yaycasino.com/signup/5a77d5d8-6992-4fbb-900e-9f195de2de12', // Yay Casino
    "newluck": 'https://luck.newluck.net/signup?ref=GCSRM96A', // NewLuck
    "farmspins": 'https://farmspins.com/?referral_code=e1b45772a6257783', // FarmSpins
  };
  /* Extra referral links for a casino that has a second invite code (shown as a small "Invite #2" link inside that casino's card). */
  const AFFILIATES_EXTRA = [
    { id: 'cardcrush', label: 'Card Crush (invite #2)', url: 'https://www.cardcrush.com/lp/raf?r=c48a0daa%2F114744153' },
    { id: 'fortunewins', label: 'Fortune Wins (invite #2)', url: 'https://fortunewins.com/signup/85d938ed-d83d-42fe-8c00-3fc2d6a6cabc' },
  ];
  /* FEATURED / SPONSORED SLOT
     To feature a different casino, change `id` to any id in the AFFILIATES map
     above (the same id used in the casinos array). Set `id` to '' to hide the
     spotlight. The button does not keep its own URL: it uses that casino's
     link, which is copied from AFFILIATES, so a new referral is one edit up
     there. This slot is labeled Featured / Sponsored and does NOT change rank
     order or the Chump Score. `unavailable` is the only state list on file for
     that id; other casinos stay "not verified yet". Rewrite lede, headline,
     sub, disclaimer, and unavailable for the offer. Do not invent amounts. */
  const CASINO_OF_THE_WEEK = {
    id: 'fortunewins',
    lede: 'Pockets empty? This week\'s stack showed up anyway.',
    headline: 'Up to 3M Gold Coins + 7,700 Fortune Coins + 20 free spins in your first week, no purchase needed',
    sub: 'Day 1: up to 700K GC + 5,700 FC. Redeem from 5,000 FC ($50).',
    disclaimer: '18+ (21+ where required). No purchase necessary. Not available in all states. Play for fun.',
    unavailable: ['CA', 'CT', 'DE', 'ID', 'IL', 'IN', 'LA', 'ME', 'MI', 'MT', 'NJ', 'NV', 'NY', 'OK', 'TN', 'WA'],
  };
  /* ADS (homepage row + compact row on the Casinos page). Exactly these 5 casinos, in this order.
     To change an ad, edit its entry. To add or swap one, add an entry whose `id` is in AFFILIATES.
     The button link is NEVER typed here: it always comes from AFFILIATES[id] (your referral link).
     kicker = small top label, headline = the offer, sub = one line under it, theme = color (fw | yay | sq).
     img/imgW/imgH/alt = optional banner picture (put the file in assets/ads/). Show it at its real size, never stretched.
     Offers: Fortune Wins = site data; Yay = Yay's own affiliate banner; SpinQuest = 2 SC from site data (100K GC per
     SpinQuest reviews); NewLuck = Cassie's own invite card (150,000 GC + 2 SC today, +1 SC tomorrow);
     Zula = zulacasino.com homepage (up to 120,000 GC + 10 SC; 20 free spins was NOT confirmed as a current Zula offer, so it is not claimed).
     Zula uses AFFILIATES.zula (Cassie's Priority Play signup link). If an offer changes, edit the text here. */
  const ADS = [
    { id: 'fortunewins', theme: 'fw', kicker: 'Priority Play · Fortune Wins', headline: 'Up to 7,700 FC + 3M GC + 20 free spins', sub: 'First week: up to 3M Gold Coins + 7,700 Fortune Coins + 20 free spins. No purchase needed.' },
    { id: 'yaycasino', theme: 'yay', kicker: 'Yay Casino', headline: 'Up to 120,000 GC + 12 SC + 20 free spins', sub: 'Free to join. No purchase necessary.',
      img: 'assets/ads/yay-banner-120x600.jpg', imgW: 120, imgH: 600, alt: 'Yay Casino: up to 120,000 GC plus 12 SC plus 20 free spins. Free to join, no purchase necessary.' },
    { id: 'spinquest', theme: 'sq', kicker: 'SpinQuest', headline: '2 free SC + 100K GC at signup', sub: 'Free coins just for joining. No purchase needed.' },
    { id: 'newluck', theme: 'nl', kicker: 'NewLuck', headline: 'Today: 150,000 GC + 2 SC', sub: 'Tomorrow: +1 SC. Free coins just for joining. No purchase necessary.',
      img: 'assets/ads/newluck-mascot.jpg', imgW: 110, imgH: 104, alt: 'NewLuck fox king mascot: join today for 150,000 GC plus 2 SC, and 1 more SC tomorrow.' },
    { id: 'zula', theme: 'zu', kicker: 'Priority Play · Zula Casino', headline: 'Up to 120,000 GC + 10 SC', sub: 'Free to join, plus a daily login bonus and free-spin promos. No purchase necessary.' },
  ];
  /* CLOSED TO NEW SIGNUPS: ids listed here are removed from every list, ad, spin, and count on the site.
     Stake.us stopped taking new people (Dec 10, 2026). To bring one back, delete its id here and restore its
     AFFILIATES line above. Its row stays in the casinos array below so nothing else needs rebuilding. */
  const CLOSED_TO_NEW = new Set(['stake']);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  /* Data from sweepsgrail.com (Nov 29, 2026). Offers change often, check each site. */
  const casinos = [
    {"id": "stake", "n": "Stake.us", "sc": 0, "w": "Daily bonuses, see site", "t": "S", "daily": "High", "speed": "Instant", "slow": 1, "promo": "Low", "cash": "$50", "gift": "-", "crypto": "$50", "vip": "Yes", "vipGC": true, "parent": "Sweepsteaks Limited", "loc": "Cyprus", "isNew": false, "url": "https://stake.us", "note": "Daily bonuses, see site."},
    {"id": "crowncoins", "n": "Crown Coins", "sc": 2.0, "w": "2 SC", "t": "S", "daily": "High", "speed": "Normal", "slow": 9, "promo": "High", "cash": "$50", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "Sunflower LTD", "loc": "USA - Delaware", "isNew": false, "url": "https://crowncoinscasino.com"},
    {"id": "zula", "note": "Instant free credit on phone & email verify.", "n": "Zula Casino", "sc": 10.0, "w": "10 SC", "t": "A", "daily": "High", "speed": "Normal", "slow": 14, "promo": "Med", "cash": "$50", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "Priority Play, SCPS LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://www.zulacasino.com"},
    {"id": "acebet", "n": "AceBet", "note": "Free SC on sign-up. Any purchase offer is optional, and you don't need it to play.", "sc": 10.0, "w": "10 SC", "t": "A", "daily": "Med", "speed": "Fast", "slow": 5, "promo": "Med", "cash": "$50", "gift": "-", "crypto": "$50", "vip": "Yes", "vipGC": true, "parent": "Trey Mark Services Ltd", "loc": "Cyprus", "isNew": true, "url": "https://acebet.cc"},
    {"id": "sportzino", "n": "Sportzino", "sc": 7.0, "w": "7 SC", "t": "A", "daily": "High", "speed": "Normal", "slow": 12, "promo": "Med", "cash": "$50", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "Priority Play, SSPS LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://sportzino.com", "note": "Sports picks & slots social sweepstakes."},
    {"id": "luckylandcasino", "n": "LuckyLand Casino", "sc": 5.0, "w": "5 SC", "t": "A", "daily": "Med", "speed": "Normal", "slow": 10, "promo": "Med", "cash": "$50", "gift": "$10", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "VGW, VGW LuckyLand, Inc", "loc": "Malta", "isNew": false, "url": "https://www.luckylandcasino.com"},
    {"id": "legendz", "n": "Legendz", "sc": 3.0, "w": "3 SC", "t": "A", "daily": "High", "speed": "Fast", "slow": 7, "promo": "Med", "cash": "$100", "gift": "$10", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Platinum Panther LTD/LLC", "loc": "Malta", "isNew": false, "url": "https://www.legendz.com"},
    {"id": "mcluck", "n": "McLuck", "sc": 2.5, "w": "2.5 SC", "t": "A", "daily": "Med", "speed": "Normal", "slow": 12, "promo": "High", "cash": "$75", "gift": "$10", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "B-Two Operations Limited (B2)", "loc": "Isle Of Man", "isNew": false, "url": "https://www.mcluck.com"},
    {"id": "playfame", "n": "PlayFame", "sc": 2.5, "w": "2.5 SC", "t": "A", "daily": "Med", "speed": "Normal", "slow": 12, "promo": "High", "cash": "$75", "gift": "$10", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "B-Two Operations Limited (B2)", "loc": "Estonia", "isNew": false, "url": "https://www.playfame.com"},
    {"id": "hellomillions", "n": "HelloMillions", "sc": 2.5, "w": "2.5 SC", "t": "A", "daily": "Med", "speed": "Normal", "slow": 15, "promo": "High", "cash": "$75", "gift": "$10", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "B-Two Operations Limited (B2)", "loc": "Isle Of Man", "isNew": false, "url": "https://www.hellomillions.com"},
    {"id": "lonestar", "n": "LoneStar", "sc": 2.5, "w": "2.5 SC", "t": "A", "daily": "High", "speed": "Normal", "slow": 36, "promo": "High", "cash": "$100", "gift": "$45", "crypto": "-", "vip": "No", "vipGC": false, "parent": "RealPlay Tech Inc.", "loc": "USA - Delaware", "isNew": false, "url": "https://lonestarcasino.com"},
    {"id": "spinblitz", "n": "SpinBlitz", "sc": 2.5, "w": "2.5 SC", "t": "A", "daily": "Med", "speed": "Normal", "slow": 10, "promo": "High", "cash": "$75", "gift": "$10", "crypto": "-", "vip": "No", "vipGC": false, "parent": "B-Two Operations Limited (B2)", "loc": "Isle Of Man", "isNew": false, "url": "https://www.spinblitz.com"},
    {"id": "pulsz", "n": "Pulsz", "sc": 2.0, "w": "2 SC", "t": "A", "daily": "Med", "speed": "Normal", "slow": 12, "promo": "High", "cash": "$100", "gift": "$10", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "Yellow Social (YSI)", "loc": "Gibraltar", "isNew": false, "url": "https://www.pulsz.com"},
    {"id": "coinsbackcasino", "n": "CoinsBack Casino", "sc": 2.0, "w": "2 SC", "t": "A", "daily": "None", "speed": "Normal", "slow": 14, "promo": "High", "cash": "$100", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "MW Services Limited", "loc": "Gibraltar", "isNew": true, "url": "https://www.coinsbackcasino.com"},
    {"id": "realprize", "n": "RealPrize", "sc": 2.0, "w": "2 SC", "t": "A", "daily": "High", "speed": "Normal", "slow": 40, "promo": "High", "cash": "$100", "gift": "$45", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "RealPlay Tech Inc.", "loc": "USA - Delaware", "isNew": false, "url": "https://realprize.com"},
    {"id": "pulszbingo", "n": "Pulsz Bingo", "sc": 2.0, "w": "2 SC", "t": "A", "daily": "Med", "speed": "Normal", "slow": 9, "promo": "High", "cash": "$100", "gift": "$25", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "Yellow Social (YSI)", "loc": "Gibraltar", "isNew": false, "url": "https://www.pulszbingo.com"},
    {"id": "spinquest", "n": "SpinQuest", "sc": 2.0, "w": "2 SC", "t": "A", "daily": "High", "speed": "Instant", "slow": 10, "promo": "Med", "cash": "-", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "Social Gaming Room LLC", "loc": "USA - California", "isNew": false, "url": "https://spinquest.com"},
    {"id": "chumba", "n": "Chumba Casino", "sc": 2.0, "w": "2 SC", "t": "A", "daily": "Med", "speed": "Normal", "slow": 16, "promo": "Med", "cash": "$100", "gift": "$10", "crypto": "-", "vip": "No", "vipGC": false, "parent": "VGW, VGW Holdings", "loc": "Malta", "isNew": false, "url": "https://www.chumbacasino.com"},
    {"id": "shuffle", "n": "Shuffle", "sc": 1.0, "w": "1 SC", "t": "A", "daily": "High", "speed": "Instant", "slow": 6, "promo": "Low", "cash": "-", "gift": "-", "crypto": "$100", "vip": "Yes", "vipGC": true, "parent": "Munyon Canyon Ltd.", "loc": "British Virgin Islands", "isNew": false, "url": "https://shuffle.us"},
    {"id": "myprize", "n": "MyPrize", "sc": 1.0, "w": "1 SC", "t": "A", "daily": "Med", "speed": "Instant", "slow": 7, "promo": "High", "cash": "$100", "gift": "-", "crypto": "$100", "vip": "Yes", "vipGC": true, "parent": "My Technology Inc.", "loc": "USA - Florida", "isNew": false, "url": "https://myprize.us"},
    {"id": "modo", "n": "Modo", "sc": 1.0, "w": "1 SC", "t": "A", "daily": "Low", "speed": "Fast", "slow": 4, "promo": "High", "cash": "$50", "gift": "$20", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "ARB Gaming LLC", "loc": "USA - Arizona", "isNew": false, "url": "https://modo.us"},
    {"id": "rebet", "n": "ReBet", "sc": 1.0, "w": "1 SC", "t": "A", "daily": "High", "speed": "Instant", "slow": 4, "promo": "High", "cash": "$20", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "ReBet Inc", "loc": "USA - Massachusetts", "isNew": false, "url": "https://rebet.app"},
    {"id": "dogghouse", "n": "Dogg House", "sc": 1.0, "w": "1 SC", "t": "A", "daily": "High", "speed": "Instant", "slow": 5, "promo": "High", "cash": "$20", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "Trivelta LLC", "loc": "USA - Massachusetts", "isNew": false, "url": "https://dogghousecasino.com"},
    {"id": "rainbetus", "n": "Rainbet.us", "sc": 0, "w": "1 RC", "t": "A", "daily": "High", "speed": "Fast", "slow": 7, "promo": "Med", "cash": "$50", "gift": "-", "crypto": "$15", "vip": "Yes", "vipGC": false, "parent": "Sweepstone Ltd", "loc": "Cyprus", "isNew": true, "url": "https://rainbet.us"},
    {"id": "rolla", "n": "Rolla", "sc": 10.0, "w": "10 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 18, "promo": "Med", "cash": "$100", "gift": "$50", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "MW Services Limited", "loc": "Gibraltar", "isNew": false, "url": "https://www.rolla.com"},
    {"id": "wowvegas", "n": "WOW Vegas", "sc": 5.0, "w": "5 SC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 17, "promo": "Med", "cash": "$50", "gift": "$20", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "MW Services Limited", "loc": "Gibraltar", "isNew": false, "url": "https://www.wowvegas.com"},
    {"id": "novig", "n": "Novig", "sc": 5.0, "w": "5 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 9, "promo": "High", "cash": "$20", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "Novig Technologies, Inc", "loc": "USA - New York", "isNew": false, "url": "https://novig.us"},
    {"id": "casinio", "n": "Casinio", "sc": 4.0, "w": "4 SC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 11, "promo": "Med", "cash": "$100", "gift": "$100", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Parea Gaming, Inc", "loc": "", "isNew": true, "url": "https://casinio.com"},
    {"id": "mojogo", "n": "Mojogo", "sc": 3.3, "w": "3.3 SC", "t": "B", "daily": "None", "speed": "Normal", "slow": 14, "promo": "Med", "cash": "$100", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "", "loc": "", "isNew": true, "url": "https://www.mojogo.com"},
    {"id": "jollysweeps", "n": "JollySweeps", "sc": 3.0, "w": "3 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 14, "promo": "Med", "cash": "$100", "gift": "$50", "crypto": "-", "vip": "No", "vipGC": false, "parent": "Platinum Panther Ltd", "loc": "Malta", "isNew": true, "url": "https://jollysweeps.com"},
    {"id": "runeriches", "n": "RuneRiches", "sc": 3.0, "w": "3 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 14, "promo": "Med", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Chariot Interactive LLC", "loc": "USA", "isNew": true, "url": "https://www.runeriches.com"},
    {"id": "spree", "n": "Spree", "sc": 2.5, "w": "2.5 SC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 10, "promo": "High", "cash": "$100", "gift": "$10", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Play Spree Ltd", "loc": "Isle Of Man", "isNew": false, "url": "https://spree.com"},
    {"id": "megabonanza", "n": "MegaBonanza", "sc": 2.5, "w": "2.5 SC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 12, "promo": "High", "cash": "$50", "gift": "$10", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "LuminaryPlay Operations Limited (B2)", "loc": "Estonia", "isNew": false, "url": "https://www.megabonanza.com"},
    {"id": "jackpota", "n": "Jackpota", "sc": 2.5, "w": "2.5 SC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 10, "promo": "High", "cash": "$75", "gift": "$10", "crypto": "-", "vip": "No", "vipGC": false, "parent": "Silver Social Operations Limited (B2)", "loc": "Estonia", "isNew": false, "url": "https://www.jackpota.com"},
    {"id": "pickem", "n": "PickEm", "sc": 2.0, "w": "2 SC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 13, "promo": "Med", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Joyloop, Inc.", "loc": "", "isNew": true, "url": "https://pickem.social"},
    {"id": "upup", "n": "UpUp", "sc": 2.0, "w": "2 SC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 8, "promo": "Med", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "Infinity Up Pty Ltd", "loc": "Austrailia", "isNew": true, "url": "https://upupcasino.com"},
    {"id": "baba", "n": "Baba", "sc": 2.0, "w": "2 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 35, "promo": "Low", "cash": "$100", "gift": "$50", "crypto": "-", "vip": "No", "vipGC": false, "parent": "Baba Entertainment LTD", "loc": "USA - Florida", "isNew": false, "url": "https://www.babacasino.com"},
    {"id": "jackpotdaily", "n": "Jackpot Daily", "sc": 2.0, "w": "2 SC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 17, "promo": "High", "cash": "$100", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "", "loc": "", "isNew": false, "url": "https://www.jackpotdaily.com"},
    {"id": "stackr", "n": "Stackr", "sc": 2.0, "w": "2 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 18, "promo": "Med", "cash": "$100", "gift": "-", "crypto": "$100", "vip": "Yes", "vipGC": false, "parent": "Stackr Social LLC", "loc": "USA - Arizona", "isNew": false, "url": "https://www.stackrcasino.com"},
    {"id": "dara", "n": "Dara", "sc": 2.0, "w": "2 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 25, "promo": "Med", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "International Games System Co., Ltd.", "loc": "Taiwan", "isNew": false, "url": "https://daracasino.com"},
    {"id": "fortunarush", "n": "FortunaRush", "sc": 1.2, "w": "1.2 SC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 22, "promo": "High", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "FortunaRush Entertainment LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://www.fortunarush.com"},
    {"id": "vegasbuilder", "n": "VegasBuilder", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 11, "promo": "High", "cash": "$100", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "", "loc": "", "isNew": true, "url": "https://vegasbuilder.com"},
    {"id": "slothub", "n": "SlotHub", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 9, "promo": "High", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "", "loc": "", "isNew": true, "url": "https://slothub.us"},
    {"id": "crazycoins", "n": "Crazy Coins", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 21, "promo": "Med", "cash": "$75", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "CrazyCoins Holding LLC", "loc": "USA", "isNew": true, "url": "https://crazycoinscasino.com"},
    {"id": "joya", "n": "Joya", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 12, "promo": "High", "cash": "$100", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "", "loc": "", "isNew": true, "url": "https://joya.us"},
    {"id": "coinz", "n": "Coinz", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 10, "promo": "High", "cash": "$100", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "", "loc": "", "isNew": true, "url": "https://coinz.us"},
    {"id": "sweepstakescasino", "n": "SweepstakesCasino", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "Low", "speed": "Fast", "slow": 8, "promo": "Med", "cash": "$50", "gift": "-", "crypto": "$50", "vip": "Yes", "vipGC": false, "parent": "WW Funcrafters JWA LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://sweepstakescasino.com"},
    {"id": "thrillcoins", "n": "ThrillCoins", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "Low", "speed": "Fast", "slow": 12, "promo": "High", "cash": "$50", "gift": "-", "crypto": "$50", "vip": "Yes", "vipGC": false, "parent": "WW Funcrafters JWA LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://thrillcoins.com"},
    {"id": "bangcoins", "n": "BangCoins", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "None", "speed": "Instant", "slow": 7, "promo": "High", "cash": "$50", "gift": "-", "crypto": "$50", "vip": "Yes", "vipGC": false, "parent": "WW Funcrafters JWA LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://bangcoins.com"},
    {"id": "dimesweeps", "n": "DimeSweeps", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "None", "speed": "Instant", "slow": 10, "promo": "High", "cash": "$50", "gift": "-", "crypto": "$50", "vip": "Yes", "vipGC": false, "parent": "WW Funcrafters JWA LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://dimesweeps.com"},
    {"id": "sweepsroyal", "n": "SweepsRoyal", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "None", "speed": "Fast", "slow": 12, "promo": "High", "cash": "$50", "gift": "-", "crypto": "$50", "vip": "Yes", "vipGC": false, "parent": "WW Funcrafters JWA LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://sweepsroyal.com"},
    {"id": "richsweeps", "n": "RichSweeps", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "None", "speed": "Fast", "slow": 12, "promo": "High", "cash": "$50", "gift": "-", "crypto": "$50", "vip": "Yes", "vipGC": false, "parent": "WW Funcrafters JWA LLC Betsperts Inc.", "loc": "USA - Illinois", "isNew": false, "url": "https://richsweeps.com"},
    {"id": "speedsweeps", "n": "SpeedSweeps", "sc": 1.0, "w": "1 SC", "t": "B", "daily": "None", "speed": "Fast", "slow": 7, "promo": "High", "cash": "$50", "gift": "-", "crypto": "$50", "vip": "Yes", "vipGC": false, "parent": "WW Funcrafters JWA LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://speedsweeps.com"},
    {"id": "jackpotgo", "n": "Jackpot Go", "sc": 0.6, "w": "0.6 SC", "t": "B", "daily": "High", "speed": "Fast", "slow": 11, "promo": "High", "cash": "$2", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "Jackpot Go Casino Entertainment Ltd.", "loc": "UK", "isNew": false, "url": "https://jackpotgo.com"},
    {"id": "cidercasino", "n": "Cider Casino", "sc": 0.3, "w": "0.3 SC", "t": "B", "daily": "Med", "speed": "Fast", "slow": 12, "promo": "High", "cash": "$5", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "Mirror Studio Limited", "loc": "Hong Kong", "isNew": false, "url": "https://cidercasino.com"},
    {"id": "luckyrush", "n": "LuckyRush", "sc": 0.2, "w": "0.2 SC", "t": "B", "daily": "Low", "speed": "Normal", "slow": 12, "promo": "High", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "High Rollers of St. Lucie, Inc", "loc": "USA - Florida", "isNew": false, "url": "https://luckyrush.io"},
    {"id": "cardcrush", "n": "Card Crush", "sc": 0, "w": "2 MC", "t": "B", "daily": "Med", "speed": "Normal", "slow": 12, "promo": "High", "cash": "$75", "gift": "$10", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Vision NL Limited", "loc": "Isle Of Man", "isNew": true, "url": "https://www.cardcrush.com"},
    {"id": "zumbacards", "n": "Zumba Cards", "sc": 0, "w": "5 Cards", "t": "B", "daily": "Low", "speed": "Normal", "slow": 23, "promo": "Low", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "", "loc": "", "isNew": true, "url": "https://zumbacards.com"},
    {"id": "luckyhands", "n": "LuckyHands", "sc": 0, "w": "See site", "t": "B", "daily": "Med", "speed": "Instant", "slow": 9, "promo": "Med", "cash": "$50", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Lucky Hands LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://luckyhands.com"},
    {"id": "fortunewins", "n": "Fortune Wins", "sc": 0, "w": "Up to 7,700 FC", "t": "B", "daily": "High", "speed": "Normal", "slow": 16, "promo": "Med", "cash": "$50", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Priority Play, Social Gaming LLC", "loc": "USA - Delaware", "isNew": false, "url": "https://fortunewins.com", "note": "First week: up to 3M Gold Coins + 7,700 Fortune Coins + 20 free spins, no purchase needed. Day 1: up to 700K GC + 5,700 FC. Redeem from 5,000 FC ($50)."},
    {"id": "fortunepurple", "n": "FortunePurple", "sc": 0, "w": "See site", "t": "B", "daily": "Low", "speed": "Normal", "slow": 15, "promo": "Med", "cash": "$50", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": true, "parent": "Pearl Studio LTD", "loc": "Hong Kong", "isNew": true, "url": "https://fortunepurple.com"},
    {"id": "courtside", "n": "Courtside", "sc": 0, "w": "1,000 Courtside Coins on signup", "t": "B", "daily": "None", "speed": "Fast", "slow": 5, "promo": "Med", "cash": "$50", "gift": "-", "crypto": "-", "vip": "No", "vipGC": false, "parent": "Courtside Games Inc", "loc": "USA - New York", "isNew": true, "url": "https://www.courtside.app"},
    {"id": "chipnwin", "n": "ChipNWin", "sc": 0, "w": "30 Crystals", "t": "B", "daily": "Low", "speed": "Normal", "slow": 16, "promo": "Med", "cash": "$100", "gift": "$50", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Games United B.V.", "loc": "USA - Delaware", "isNew": false, "url": "https://chipnwin.com"},
    {"id": "clubs", "n": "Clubs", "sc": 0, "w": "10 Spins", "t": "B", "daily": "Med", "speed": "Normal", "slow": 16, "promo": "Med", "cash": "$100", "gift": "$50", "crypto": "-", "vip": "No", "vipGC": false, "parent": "KHK Games, Inc", "loc": "USA - Pennsylvania", "isNew": false, "url": "https://clubs.poker"},
    {"id": "yaycasino", "n": "Yay Casino", "sc": 0, "w": "Up to 12 SC + 120K GC", "t": "B", "daily": "Med", "speed": "Normal", "slow": null, "promo": "Med", "cash": "-", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "", "loc": "", "isNew": true, "url": "https://www.yaycasino.com", "note": "Welcome pack plus a daily login bonus. 50 SC minimum to redeem."},
    {"id": "newluck", "n": "NewLuck", "sc": 0, "w": "3 SC + 150K GC", "t": "B", "daily": "Low", "speed": "Normal", "slow": null, "promo": "Med", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Eventures Limited", "loc": "British Virgin Islands", "isNew": true, "url": "https://luck.newluck.net", "note": "New site. Free SC unlock through email, ID check and tasks."},
    {"id": "farmspins", "n": "FarmSpins", "sc": 0, "w": "250 BS + 25 SC for $9.99", "t": "B", "daily": "Med", "speed": "Normal", "slow": null, "promo": "Med", "cash": "$100", "gift": "-", "crypto": "-", "vip": "Yes", "vipGC": false, "parent": "Genex Interactive LLC", "loc": "USA - Wyoming", "isNew": true, "url": "https://farmspins.com", "note": "Welcome pack is a $9.99 purchase. Daily bonus up to 2 SC. $100 minimum to redeem."},
  ];
  /* Fallback if data/casinos-meta.json has not loaded. The daily job writes that
     file from the first day each id appears in git, so new casinos do not need a hand-kept date. */
  const ORIGINAL_ADDED = '2026-11-29';
  let linkHealth = null;
  let siteInfo = null;
  /* Numbers below were copied from that casino's own public page on 2026-12-05.
     source is kept for editors and is not printed on the card. No other casino
     had a minimum or speed I could confirm, so those cards omit this line. */
  const VERIFIED_REDEEM = {
    wowvegas: {
      cash: '50 SC cash',
      gift: '20 SC gift card',
      source: 'https://help.wowvegas.com/en/articles/10676686-how-do-i-redeem',
    },
    mcluck: {
      cash: '75 SC cash',
      gift: '10 SC gift card',
      speed: 'Gift cards typically within 48 hours. Cash typically 3–5 business days.',
      source: 'https://blog.mcluck.com/faq/minimum-redemption-amount/',
    },
    modo: {
      cash: '50 played-through SC cash',
      gift: '20 played-through SC gift card',
      speed: 'Instant in minutes for a fee, or typically within 24 hours.',
      source: 'https://modo.us/promo-rules.pdf',
      speedSource: 'https://support.modo.us/en_us/how-long-does-it-take-to-redeem-sc-HJqtAiElzg',
    },
  };
  for (let i = casinos.length - 1; i >= 0; i--) if (CLOSED_TO_NEW.has(casinos[i].id)) casinos.splice(i, 1);
  casinos.forEach(c => {
    c.officialUrl = c.url;
    const a = (AFFILIATES[c.id] || '').trim();
    if (a) c.url = a;
    c.aff = !!a;
    c.affDown = false;
    c.linkDown = false;
    c.dateAdded = ORIGINAL_ADDED;
    if (VERIFIED_REDEEM[c.id]) c.redeem = VERIFIED_REDEEM[c.id];
  });
  /* `listed` is the hand-written directory order. Featured placement and
     affiliate status do not move a casino up the ranking. Pages may sort again. */
  const listed = new Map(casinos.map((c, i) => [c.id, i]));
  const affFirst = (cmp = () => 0) => (a, b) => cmp(a, b) || (listed.get(a.id) - listed.get(b.id));
  const weekCfg = CASINO_OF_THE_WEEK || {};
  casinos.forEach(c => {
    if (weekCfg.id && c.id === weekCfg.id && Array.isArray(weekCfg.unavailable)) {
      c.unavailable = weekCfg.unavailable.map(s => String(s).trim()).filter(Boolean);
    }
  });
  /* noopener + sponsored, then any extra tokens already on the link (nofollow, noreferrer). */
  const relTokens = extra => {
    const set = new Set(String(extra || '').split(/\s+/).filter(Boolean));
    set.add('noopener');
    set.add('sponsored');
    const rest = [...set].filter(t => t !== 'noopener' && t !== 'sponsored');
    return ['noopener', 'sponsored', ...rest].join(' ');
  };
  const rel = (c, extra) => relTokens(extra || (c && c.rel));
  function urlDead(url) {
    const links = linkHealth && linkHealth.links;
    if (!links || !url) return false;
    const row = links[url];
    return !!(row && row.status === 'dead');
  }
  function tagLink(href, opts = {}) {
    const className = opts.className || '';
    const dead = !!(opts.dead || urlDead(href));
    const style = opts.style ? ` style="${esc(opts.style)}"` : '';
    if (dead) return { open: `<span class="${className} is-down"${style} aria-disabled="true">`, close: '</span>' };
    return { open: `<a class="${className}" href="${esc(href)}" target="_blank" rel="${relTokens(opts.rel || 'noopener sponsored')}"${style}>`, close: '</a>' };
  }
  function launchHTML(c) {
    if (c.linkDown) return '<span class="go is-down" aria-disabled="true">Link down</span>';
    return `<a class="go" href="${esc(c.url)}" target="_blank" rel="${rel(c)}">Launch Casino ↗</a>`;
  }
  const SPEED = { Instant: 0, Fast: 1, Normal: 2, Slow: 3 };
  const fmt = n => {
    const x = Math.round((Number(n) || 0) * 10) / 10;
    return Number.isInteger(x) ? String(x) : x.toFixed(1);
  };
  const sumSc = list => Math.round(list.reduce((s, c) => s + (offerKind(c) === 'free' ? (Number(c.sc) || 0) : 0), 0) * 10) / 10;
  /* A welcome is a purchase only when the on-file text says so. Do not treat a
     redeem minimum in a note ("$50") as a price. */
  function offerKind(c) {
    const w = String(c.w || '').trim();
    const note = String(c.note || '');
    const welcomePriced = /\$\s*\d/.test(w);
    const notePurchase = /purchase/i.test(note) && /\$\s*\d/.test(note) && !/no purchase/i.test(note);
    if (welcomePriced || notePurchase) return 'purchase';
    if (Number(c.sc) > 0) return 'free';
    if (w && !/^(see site|[-—])$/i.test(w)) return 'other';
    return 'unknown';
  }
  function offerAmount(c) {
    const kind = offerKind(c);
    if (kind === 'free') return `${fmt(c.sc)} SC`;
    if (kind === 'purchase' || kind === 'other') return String(c.w || '').trim();
    return '';
  }
  function offerLabel(c) {
    const kind = offerKind(c);
    if (kind === 'purchase') return 'Purchase offer';
    if (kind === 'free') return 'Free no-deposit';
    if (kind === 'other') return 'Signup bonus';
    return 'Not verified yet';
  }
  /* Never append the word "signup" here. Some welcomes already say "on signup". */
  function offerPhrase(c) {
    const kind = offerKind(c);
    const amt = offerAmount(c);
    if (kind === 'free') return `${amt} free no-deposit`;
    if (kind === 'purchase') return `${amt} (purchase offer)`;
    if (kind === 'other') return amt;
    return 'Signup bonus not verified yet';
  }
  const bonus = c => offerAmount(c);
  const shortName = n => n.replace(/ Casino$/, '');
  /* Home "top 3" and the casinos podium: the directory order (referral links first). */
  const featured = n => casinos.slice(0, n);
  /* Broke Mode starter stack: largest free no-deposit SC only. Purchase offers and non-SC welcomes are not converted or included. */
  const topDrops = (n = 4) => [...casinos].filter(c => offerKind(c) === 'free').sort((a, b) => b.sc - a.sc || (listed.get(a.id) - listed.get(b.id))).slice(0, n);
  function figures() {
    const drops = topDrops(4);
    return {
      count: casinos.length,
      total: sumSc(casinos),
      top4: sumSc(drops),
      top4List: drops,
      max: casinos.reduce((m, c) => Math.max(m, Number(c.sc) || 0), 0),
      tierSA: casinos.filter(c => c.t === 'S' || c.t === 'A').length,
      fast: casinos.filter(c => c.speed === 'Instant' || c.speed === 'Fast').length,
    };
  }
  function statNumber(key) {
    const f = figures();
    if (key === 'total') return f.total;
    if (key === 'n') return f.count;
    if (key === 'top4') return f.top4;
    if (key === 'max') return f.max;
    if (key === 'tierSA') return f.tierSA;
    if (key === 'fast') return f.fast;
    const n = parseFloat(key);
    return Number.isFinite(n) ? n : 0;
  }

  /* States where sweepstakes casinos are banned or restricted (verify regularly). */
  const RESTRICTED = ['CA', 'NY', 'CT', 'MT', 'NJ', 'NV', 'WA', 'ID', 'MI'];
  const WATCH = ['LA', 'WV', 'TN', 'MD', 'AZ', 'MN', 'KY', 'MS', 'DE', 'RI', 'VT', 'PA'];
  const STATES = 'AL,AK,AZ,AR,CA,CO,CT,DE,DC,FL,GA,HI,ID,IL,IN,IA,KS,KY,LA,ME,MD,MA,MI,MN,MS,MO,MT,NE,NV,NH,NJ,NM,NY,NC,ND,OH,OK,OR,PA,RI,SC,SD,TN,TX,UT,VT,VA,WA,WV,WI,WY'.split(',');
  /* Public contact address. Signup itself goes to Brevo. */
  const CONTACT_EMAIL = 'cassie@chumpchange.win';
  const listAnd = arr => arr.length < 2 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`;

  /* ---------- storage ---------- */
  const mem = {};
  const store = window.CC_STORE || {
    get(k, d) { return k in mem ? JSON.parse(mem[k]) : d; },
    set(k, v) { mem[k] = JSON.stringify(v); },
    del(k) { delete mem[k]; },
  };
  const user = () => store.get('cc_user', null);

  /* Dates are America/Chicago calendar days. UTC midnight is still the previous
     evening in Central, so getFullYear/getDate and date-only UTC parsing are wrong. */
  const TZ = 'America/Chicago';
  function dayISO(d = new Date()) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }
  function prevDayISO(iso) {
    const [y, m, d] = String(iso).split('-').map(Number);
    const utc = new Date(Date.UTC(y, m - 1, d, 18, 0, 0));
    utc.setUTCDate(utc.getUTCDate() - 1);
    return dayISO(utc);
  }
  function formatISO(iso, opts = { month: 'short', day: 'numeric' }) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const utc = new Date(Date.UTC(y, m - 1, d, 18, 0, 0));
    return new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...opts }).format(utc);
  }
  function chicagoLabel(opts = { weekday: 'long', month: 'short', day: 'numeric' }) {
    return new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...opts }).format(new Date());
  }

  /* ---------- claimed today (Central midnight reset, shared with Broke Mode) ---------- */
  function tracker() {
    const today = dayISO();
    let st = store.get('cc_tracker', null);
    if (!st || typeof st !== 'object') st = { day: today, done: [], streak: 0, last: null };
    if (!Array.isArray(st.done)) st.done = [];
    if (st.day !== today) {
      const y = prevDayISO(today);
      if (st.last !== y && st.last !== today) st.streak = 0;
      st = { ...st, day: today, done: [] };
      store.set('cc_tracker', st);
    }
    return st;
  }
  function isClaimed(id) { return tracker().done.includes(id); }
  function setClaimed(id, on) {
    const st = tracker();
    const has = st.done.includes(id);
    if (on && !has) st.done = [...st.done, id];
    if (!on && has) st.done = st.done.filter(x => x !== id);
    const today = dayISO();
    if (on && st.last !== today) { st.streak = (st.streak || 0) + 1; st.last = today; }
    store.set('cc_tracker', st);
    paintClaims();
    return st;
  }
  function resetToday() {
    const st = tracker();
    st.done = [];
    store.set('cc_tracker', st);
    paintClaims();
    return st;
  }
  function claimStats() {
    const st = tracker();
    const done = new Set(st.done);
    const claimedSc = sumSc(casinos.filter(c => done.has(c.id)));
    const total = sumSc(casinos);
    const left = Math.round((total - claimedSc) * 10) / 10;
    return { n: st.done.length, all: casinos.length, claimedSc, total, left, st };
  }
  function redeemLine(c) {
    const r = c.redeem;
    if (!r) return '';
    const bits = [r.cash, r.gift, r.speed].filter(Boolean);
    if (!bits.length) return '';
    return `<p class="redeem-v">Redeem: ${bits.join(' · ')}</p>`;
  }

  /* Second invite code for a casino, from AFFILIATES_EXTRA. */
  function extraInviteHTML(c) {
    return AFFILIATES_EXTRA.filter(x => x.id === c.id && (x.url || '').trim()).map(x => {
      const t = tagLink(x.url.trim(), { className: 'invite-2' });
      return `${t.open}🤝 ${esc(x.label || c.n + ' invite #2')} ↗${t.close}`;
    }).join('');
  }

  /* ---------- card ---------- */
  const hue = c => (casinos.indexOf(c) * 47 + 280) % 360;
  const mono = n => { const w = n.replace(/\.us|Casino|Slots/g, '').trim().split(/\s+/); return w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : w[0][0].toUpperCase() + w[0][1].toLowerCase(); };
  /* Chump Score uses only fields already on the casino record. Affiliate status
     is not an input. Non-SC welcomes are not converted into Sweeps Coins. */
  const TIER_PTS = { S: 25, A: 16, B: 8 };
  const DAILY_PTS = { High: 20, Med: 12, Low: 6, None: 0 };
  const SPEED_PTS = { Instant: 15, Fast: 10, Normal: 6, Slow: 2 };
  const PROMO_PTS = { High: 10, Med: 6, Low: 3 };
  function maxFreeSc() {
    return casinos.reduce((m, c) => offerKind(c) === 'free' ? Math.max(m, Number(c.sc) || 0) : m, 0);
  }
  function scoreParts(c) {
    const tierPts = TIER_PTS[c.t] || 0;
    const dailyPts = DAILY_PTS[c.daily] || 0;
    const max = maxFreeSc();
    const signupPts = offerKind(c) === 'free' && max > 0 ? Math.round(20 * (Number(c.sc) || 0) / max) : 0;
    const speedPts = SPEED_PTS[c.speed] || 0;
    const promoPts = PROMO_PTS[c.promo] || 0;
    const verifiedPts = c.redeem ? 10 : 0;
    const slowPts = typeof c.slow === 'number' && !Number.isNaN(c.slow) ? -Math.min(10, Math.round(c.slow / 5)) : 0;
    const total = Math.max(0, Math.min(100, tierPts + dailyPts + signupPts + speedPts + promoPts + verifiedPts + slowPts));
    return { tierPts, dailyPts, signupPts, speedPts, promoPts, verifiedPts, slowPts, total };
  }
  function byScore(a, b) {
    return scoreParts(b).total - scoreParts(a).total || (listed.get(a.id) - listed.get(b.id));
  }
  function tierCopy() {
    const s = casinos.filter(c => c.t === 'S');
    if (!s.length) return 'No Tier S casino is on the list right now. The next group is Tier A.';
    if (s.length === 1) return `${s[0].n} is the only Tier S casino on the list right now. Start there if it is open where you are, then look at Tier A.`;
    return `Tier S on the list right now: ${listAnd(s.map(c => c.n))}. Start with those, then look at Tier A.`;
  }
  const missing = v => v == null || String(v).trim() === '' || v === '-' || v === '—';
  function field(label, value) {
    const text = missing(value) ? '' : String(value);
    return `<div><dt>${label}</dt><dd>${text ? esc(text) : '<span class="unverified">Not verified yet</span>'}</dd></div>`;
  }
  function redeemMinText(c) {
    const bits = [];
    if (!missing(c.cash)) bits.push(`Cash ${c.cash}`);
    if (!missing(c.gift)) bits.push(`Gift card ${c.gift}`);
    if (!missing(c.crypto)) bits.push(`Crypto ${c.crypto}`);
    return bits.join(' · ');
  }
  function cashoutText(c) {
    const r = c.redeem;
    if (!r) return '';
    return [r.cash, r.gift, r.speed].filter(Boolean).join(' · ');
  }
  function dailyText(c) {
    if (missing(c.daily)) return '';
    if (c.daily === 'None') return 'No daily freebie on file';
    return `${c.daily} rating · exact amount not verified yet`;
  }
  function stateText(c) {
    if (Array.isArray(c.unavailable) && c.unavailable.length) {
      return `Unavailable in ${c.unavailable.join(', ')}. Full state list not verified yet.`;
    }
    return '';
  }
  function affText(c) {
    if (c.aff) return 'Chump invite link (sponsored)';
    if (c.affDown) return 'Invite link down · official site shown';
    return 'No affiliate link on file';
  }
  function card(c, i, opts = {}) {
    const kind = offerKind(c);
    const amt = offerAmount(c);
    const parts = scoreParts(c);
    const note = c.note ? `<p class="note">${esc(c.note)}</p>` : '';
    const intel = [
      !missing(c.speed) ? `<div><dt>Redeem speed label</dt><dd>${esc(c.speed)}${c.slow == null ? '' : ` <small>(${c.slow}% report slow)</small>`}</dd></div>` : '',
      !missing(c.promo) ? `<div><dt>Promo value</dt><dd>${esc(c.promo)}</dd></div>` : '',
      !missing(c.vip) ? `<div><dt>VIP program</dt><dd>${esc(c.vip)}${c.vipGC ? ' <small>(levels up with GC)</small>' : ''}</dd></div>` : '',
      !missing(c.parent) ? `<div class="wide"><dt>Parent company</dt><dd>${esc(c.parent)}</dd></div>` : '',
      !missing(c.loc) ? `<div class="wide"><dt>Based in</dt><dd>${esc(c.loc)}</dd></div>` : '',
    ].filter(Boolean).join('');
    const official = c.officialUrl || '';
    const showOfficial = official && official !== c.url;
    const officialLink = official
      ? (showOfficial
        ? `<a class="official" href="${esc(official)}" target="_blank" rel="noopener">Official site ↗</a>`
        : '')
      : '<span class="unverified">Official site not verified yet</span>';
    return `<article class="card listing${c.t === 'S' ? ' tier-s' : ''}${c.linkDown ? ' link-down' : ''}" style="--d:${Math.min(i, 8) * 60}ms">
      ${opts.rank ? `<span class="rank">${i + 1}</span>` : ''}
      ${c.isNew ? '<span class="sticker new">NEW</span>' : ''}
      <div class="card-head"><div class="ch-l"><span class="mono" style="--h:${hue(c)}" aria-hidden="true">${mono(c.n)}</span><div><h4>${esc(c.n)}</h4><a class="score-pill" href="scores.html">Chump Score ${parts.total}</a></div></div><span class="tier ${String(c.t || '').toLowerCase()}">TIER ${esc(c.t || '')}</span></div>
      <div class="reward"><span class="amt${kind === 'free' ? '' : ' alt'}">${amt ? esc(amt) : '<span class="unverified">Not verified yet</span>'}</span><span class="lbl offer-${kind}">${esc(offerLabel(c))}</span></div>
      ${note}
      <dl class="facts">
        ${field('Signup bonus', amt)}
        ${field('Daily bonus', dailyText(c))}
        ${field('Affiliate status', affText(c))}
        ${field('Redemption minimum', redeemMinText(c))}
        ${field('Verified cashout', cashoutText(c))}
        ${field('State eligibility', stateText(c))}
      </dl>
      ${intel ? `<details class="intel"><summary>More on file</summary><dl>${intel}</dl></details>` : ''}
      <label class="claim"><input type="checkbox" data-claim="${esc(c.id)}" ${isClaimed(c.id) ? 'checked' : ''}><span>Claimed today</span></label>
      ${launchHTML(c)}
      ${officialLink}
      ${extraInviteHTML(c)}
    </article>`;
  }

  /* ---------- reveal ---------- */
  /* Content stays visible without waiting on scroll. `.in` only kicks off the extra flourishes. */
  function reveal() {
    $$('.card:not(.in), .rv:not(.in)').forEach(el => el.classList.add('in'));
    $$('.flip:not(.on)').forEach(el => el.classList.add('on'));
  }

  /* ---------- stats ---------- */
  /* Show the real number immediately. A pop plays on top; the digits never sit at 0 or count through a fake value. */
  function countUp(el, to) {
    if (!el) return;
    el.textContent = fmt(to == null ? figures().total : to);
    if (!reduce) el.classList.add('num-pop');
  }
  function countOnView() {
    $$('[data-count]').forEach(el => countUp(el, statNumber(el.dataset.count)));
  }
  function paintFigures() {
    const f = figures();
    $$('[data-n]').forEach(el => { el.textContent = f.count; });
    $$('[data-total]').forEach(el => { el.textContent = fmt(f.total); });
    $$('[data-count]').forEach(el => { el.textContent = fmt(statNumber(el.dataset.count)); });
    $$('[data-restricted]').forEach(el => { el.textContent = listAnd(RESTRICTED); });
    $$('[data-watch]').forEach(el => { el.textContent = listAnd(WATCH); });
    $$('[data-email]').forEach(el => {
      el.textContent = CONTACT_EMAIL;
      if (el.tagName === 'A') el.href = `mailto:${CONTACT_EMAIL}`;
    });
    const topFree = [...casinos].filter(c => offerKind(c) === 'free').sort((a, b) => b.sc - a.sc).slice(0, 2);
    const b1 = $('#badge1'), b2 = $('#badge2'), b3 = $('#badge3');
    if (b1 && topFree[0] && bonus(topFree[0])) b1.innerHTML = `${esc(bonus(topFree[0]))}<small>${esc(shortName(topFree[0].n))}</small>`;
    else if (b1) b1.hidden = true;
    if (b2 && topFree[1] && bonus(topFree[1])) b2.innerHTML = `${esc(bonus(topFree[1]))}<small>${esc(shortName(topFree[1].n))}</small>`;
    else if (b2) b2.hidden = true;
    const tierS = casinos.filter(c => c.t === 'S');
    if (b3) b3.textContent = tierS.length ? `Tier S · ${tierS.length}` : 'No Tier S';
    $$('[data-tier-copy]').forEach(el => { el.textContent = tierCopy(); });
  }

  function paintTicker() {
    const el = document.getElementById('ticker');
    if (!el) return;
    const bits = casinos.filter(c => offerKind(c) !== 'unknown').slice(0, 8).map(c => {
      const kind = offerKind(c);
      const tag = kind === 'free' ? 'free no-deposit' : kind === 'purchase' ? 'purchase offer' : 'signup bonus';
      return `<span>${esc(c.n)} <b>${esc(bonus(c))}</b> ${tag}</span>`;
    }).join('');
    el.innerHTML = bits + bits;
  }
  /* ---------- shared chrome ---------- */
  function chrome() {
    const page = document.body.dataset.page;
    const nav = [
      ['home', 'index.html', 'Home'],
      ['casinos', 'casinos.html', 'Casino Directory'],
      ['drops', 'drops.html', 'Daily Free Drops'],
      ['learn', 'learn.html', 'Rookie School'],
      ['broke', 'broke.html', 'Broke Mode'],
      ['scores', 'scores.html', 'Chump Scores'],
      ['alerts', page === 'home' ? '#join' : 'index.html#join', 'Bonus Alerts'],
    ];
    document.body.insertAdjacentHTML('afterbegin', `
      <canvas id="rain" aria-hidden="true"></canvas>
      <div class="glow g1" aria-hidden="true"></div><div class="glow g2" aria-hidden="true"></div>
      <header class="site-head">
        <a class="cb-home" href="index.html" aria-label="Chump Change home">
          <span class="cb-chimp"><img src="assets/${page === 'broke' ? 'chimp-head-broke.jpg' : 'chimp-head.jpg'}" alt="" width="240" height="240"></span>
          <span class="cb-word"><span class="w1">CHUMP</span><span class="w2">CHANGE</span></span>
        </a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-menu">Menu</button>
        <nav class="site-menu" id="site-menu" aria-label="Main">
          ${nav.map(([k, href, label]) => `<a href="${href}" class="${k === page ? 'active' : ''}" ${k === page ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
        </nav>
      </header>
      <div class="ticker" aria-label="Bonus types on file"><div class="ticker-track" id="ticker"></div></div>`);
    paintTicker();
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('site-menu');
    if (toggle && menu) {
      toggle.addEventListener('click', () => {
        const open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.textContent = open ? 'Close' : 'Menu';
      });
      menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = 'Menu';
      }));
    }
    document.body.insertAdjacentHTML('beforeend', `
      <footer class="fine-print">
        <div class="wrap">
          <div class="fp-top">
            <div class="fp-brand"><span class="w1">CHUMP</span><span class="w2">CHANGE</span><p>Turn chump change into dollar bills.</p></div>
            <nav class="fp-links" aria-label="Footer">
              <a href="index.html">Home</a><a href="casinos.html">Casino Directory</a><a href="drops.html">Daily Free Drops</a><a href="learn.html">Rookie School</a><a href="broke.html">Broke Mode</a><a href="scores.html">Chump Scores</a><a href="profile.html">My Chump Wallet</a><a href="${page === 'home' ? '#join' : 'index.html#join'}">Bonus Alerts</a><a href="privacy.html">Privacy</a>
            </nav>
            <div class="fp-badges"><span>18+ / 21+</span><span>No purchase necessary</span><span>Play responsibly</span></div>
          </div>
          <div class="fp-cols">
            <section><h4>About Chump Change</h4><p>Chump Change is an independent directory of free social sweepstakes casino offers. We are not a casino, we do not offer gambling, and we never handle your money or coins. Play for fun with free virtual coins.</p></section>
            <section><h4>No purchase necessary</h4><p>Sweepstakes casinos offer a free way to enter, including mail-in requests. Some welcome packs on this directory are purchases. Those are labeled Purchase offer, never free. A purchase will not increase your chances of winning. Void where prohibited.</p></section>
            <section><h4>Affiliate disclosure</h4><p>Many of the casino links on this site are affiliate/referral links (they're marked as sponsored, and cards with one say &ldquo;Chump invite link&rdquo;). If you sign up through them, we may earn a commission or referral reward from the casino at no cost to you. This never changes the bonus you get. Affiliate status does not change the Chump Score. The score is the formula on the Chump Scores page, using only fields already on file.</p></section>
            <section><h4>Eligibility &amp; locations</h4><p>You must be 18+ (21+ where required) and located in an eligible state. Sweepstakes casinos are banned or restricted in several states, including ${listAnd(RESTRICTED)}, and rules change often. Always check each casino's terms and sweepstakes rules before registering.</p></section>
            <section><h4>Offers &amp; accuracy</h4><p>Bonus amounts, ratings and tiers are for information only and can change at any time without notice. The casino's own terms always apply. Sweeps Coin redemptions require identity verification and minimums set by each casino. Gold Coins have no cash value.</p></section>
            <section><h4>Play responsibly</h4><p>Sweepstakes games are entertainment, not a way to make money. Set limits, never spend money you need, and never chase losses. If gambling stops being fun, call or text <b>1-800-GAMBLER</b> or visit ncpgambling.org for free, confidential help.</p></section>
          </div>
          <div class="tg-promo tg-foot">
          <a class="tg-btn" href="https://t.me/chumpchange_win" target="_blank" rel="noopener">
            <span class="tg-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" focusable="false"><path fill="#fff" d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg></span>
            <span class="tg-txt"><b>Join our Telegram</b><small>Free coins drop daily on Telegram 💸</small></span>
          </a>
          </div>
          <div class="sound-dock" id="soundDock"><span class="sound-label">Sound</span></div>
          <p class="fp-updated" id="fpUpdated"></p>
          <p class="fp-contact">Contact: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> · Cassie Holifield</p>
          <p class="fp-legal">© <span id="yr"></span> Chump Change · chumpchange.win · All casino names and trademarks belong to their respective owners and are used for identification only. Chump Change is not affiliated with or endorsed by any casino listed unless stated.</p>
        </div>
      </footer>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>
      <canvas id="fx" aria-hidden="true"></canvas>`);
    document.dispatchEvent(new Event('cc-chrome'));

    const yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();
    // logo letters
    $$('[data-letters]').forEach((el, w) => {
      const txt = el.textContent; el.textContent = '';
      [...txt].forEach((ch, i) => {
        const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch;
        s.style.animationDelay = (parseInt(el.dataset.letters || 0, 10) + i) * 55 + 'ms';
        el.appendChild(s);
      });
    });
    setTimeout(() => $$('.logo').forEach(l => l.classList.add('lit')), 1400);

    // personalize
    const u = user();
    $$('[data-username]').forEach(el => { el.textContent = u ? u.name : (el.dataset.username || 'homie'); });
    $$('[data-if-user]').forEach(el => { el.hidden = !u; });
    $$('[data-if-guest]').forEach(el => { el.hidden = !!u; });
  }

  /* ---------- toast ---------- */
  let tt;
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2000);
  }

  /* ---------- FX ---------- */
  let fx, fc, parts = [], fxRun = false;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const colors = ['#ffc93a', '#b6ff2e', '#6fe6ff', '#ff3bdc', '#ffffff'];
  function sizeFx() { fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; fc.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function burst(x, y, n = 24, confetti = false) {
    if (reduce || !fc) return;
    for (let i = 0; i < n; i++) {
      const a = confetti ? (-Math.PI / 2 + (Math.random() - 0.5) * 2.2) : Math.random() * Math.PI * 2;
      const sp = confetti ? 8 + Math.random() * 9 : 3 + Math.random() * 6;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (confetti ? 0 : 2), s: confetti ? 6 + Math.random() * 6 : 5 + Math.random() * 5,
        c: colors[(Math.random() * colors.length) | 0], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 1, coin: !confetti && Math.random() < 0.6 });
    }
    if (!fxRun) { fxRun = true; requestAnimationFrame(fxLoop); }
  }
  function party() { burst(innerWidth * 0.25, innerHeight * 0.7, 70, true); burst(innerWidth * 0.75, innerHeight * 0.7, 70, true); burst(innerWidth / 2, innerHeight / 2, 40); }
  function fxLoop() {
    fc.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 0.008;
      fc.save(); fc.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)); fc.translate(p.x, p.y); fc.rotate(p.rot);
      if (p.coin) {
        fc.scale(Math.abs(Math.cos(p.rot * 2)) + 0.2, 1);
        fc.fillStyle = '#ffc93a'; fc.beginPath(); fc.arc(0, 0, p.s, 0, 7); fc.fill();
        fc.fillStyle = '#b7791f'; fc.font = `bold ${p.s * 1.3}px Outfit,sans-serif`; fc.textAlign = 'center'; fc.textBaseline = 'middle'; fc.fillText('$', 0, 1);
      } else { fc.fillStyle = p.c; fc.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      fc.restore();
    }
    if (parts.length) requestAnimationFrame(fxLoop); else { fxRun = false; fc.clearRect(0, 0, innerWidth, innerHeight); }
  }

  /* ---------- money rain ---------- */
  function startRain() {
    if (reduce) return;
    const rain = $('#rain'), rc = rain.getContext('2d');
    let drops = [], t = 0, on = true;
    const newDrop = init => {
      const bill = Math.random() < 0.45;
      return { x: Math.random() * innerWidth, y: init ? Math.random() * innerHeight : -40, v: 0.5 + Math.random() * 1.2, sway: Math.random() * 6, sp: 0.01 + Math.random() * 0.02,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.03, s: bill ? 16 + Math.random() * 10 : 7 + Math.random() * 6, bill, flip: Math.random() * 6 };
    };
    const size = () => { rain.width = innerWidth * dpr; rain.height = innerHeight * dpr; rc.setTransform(dpr, 0, 0, dpr, 0, 0); drops = Array.from({ length: Math.round(Math.min(34, innerWidth / 32)) }, () => newDrop(true)); };
    const bill = d => {
      const w = d.s * 2.2, h = d.s; rc.scale(1, Math.cos(d.flip));
      rc.fillStyle = '#3fae49'; rc.fillRect(-w / 2, -h / 2, w, h);
      rc.strokeStyle = '#1f6d2a'; rc.lineWidth = 1.5; rc.strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
      rc.fillStyle = '#c9f5cf'; rc.beginPath(); rc.arc(0, 0, h * 0.3, 0, 7); rc.fill();
      rc.fillStyle = '#1f6d2a'; rc.font = `bold ${h * 0.5}px Outfit,sans-serif`; rc.textAlign = 'center'; rc.textBaseline = 'middle'; rc.fillText('$', 0, 1);
    };
    const coin = d => {
      rc.scale(Math.abs(Math.cos(d.flip)) * 0.9 + 0.1, 1);
      rc.fillStyle = '#ffc93a'; rc.beginPath(); rc.arc(0, 0, d.s, 0, 7); rc.fill();
      rc.strokeStyle = '#d08a12'; rc.lineWidth = 2; rc.beginPath(); rc.arc(0, 0, d.s * 0.72, 0, 7); rc.stroke();
    };
    const loop = () => {
      if (!on) return; t++;
      rc.clearRect(0, 0, innerWidth, innerHeight);
      drops.forEach((d, i) => {
        d.y += d.v; d.rot += d.vr; d.flip += 0.03;
        rc.save(); rc.translate(d.x + Math.sin(t * d.sp + d.sway) * 22, d.y); rc.rotate(d.rot); d.bill ? bill(d) : coin(d); rc.restore();
        if (d.y > innerHeight + 40) drops[i] = newDrop(false);
      });
      requestAnimationFrame(loop);
    };
    size(); loop();
    document.addEventListener('visibilitychange', () => { on = !document.hidden; if (on) loop(); });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(size, 150); });
  }

  /* ---------- tilt ---------- */
  function tilt() {
    if (reduce || !matchMedia('(hover:hover)').matches) return;
    $$('.tilt').forEach(art => {
      art.addEventListener('pointermove', e => {
        const r = art.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        art.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) scale(1.02)`;
      });
      art.addEventListener('pointerleave', () => { art.style.transform = ''; });
    });
  }

  /* ---------- slot machine ---------- */
  function slot(root) {
    if (!root) return;
    const SYMS = ['🍒', '💎', '7️⃣', '🐵', '💰', '⭐', '🍋', '🔔'], H = 96, LOOPS = 4;
    const strips = [...root.querySelectorAll('.strip')], pos = [0, 0, 0];
    strips.forEach((s, i) => {
      let html = ''; for (let k = 0; k < LOOPS * 2; k++) SYMS.forEach(sym => { html += `<div class="sym">${sym}</div>`; });
      s.innerHTML = html; pos[i] = (i * 3) % SYMS.length; s.style.transform = `translateY(${-pos[i] * H}px)`;
    });
    const btn = root.querySelector('.spin-btn'), lever = root.querySelector('.lever'), res = root.querySelector('.slot-result');
    let spinning = false;
    /* Lands on a random live Chump referral. Dead links are skipped. */
    const pick = () => {
      const liveAff = casinos.filter(c => c.aff && !c.linkDown);
      const live = casinos.filter(c => !c.linkDown);
      const list = liveAff.length ? liveAff : (live.length ? live : casinos);
      return list[(Math.random() * list.length) | 0];
    };
    function spin() {
      if (spinning) return; spinning = true;
      btn.disabled = true; btn.textContent = 'SPINNING…';
      lever.classList.add('pull'); setTimeout(() => lever.classList.remove('pull'), 400);
      res.classList.remove('show'); res.innerHTML = '';
      const c = pick(), jackpot = c.t === 'S' || Math.random() < 0.35;
      const target = jackpot ? SYMS.indexOf(c.t === 'S' ? '💰' : '🐵') : null;
      const finals = [0, 1, 2].map(() => (target !== null ? target : (Math.random() * SYMS.length) | 0));
      if (target === null && finals[0] === finals[1] && finals[1] === finals[2]) finals[2] = (finals[2] + 1) % SYMS.length;
      const done = strips.map((s, i) => {
        const dur = reduce ? 10 : 1400 + i * 450;
        s.style.transition = 'none'; s.style.transform = `translateY(${-(pos[i] % SYMS.length) * H}px)`; s.offsetHeight;
        s.style.transition = `transform ${dur}ms cubic-bezier(.12,.7,.18,1.04)`;
        s.style.transform = `translateY(${-((LOOPS + 1) * SYMS.length + finals[i]) * H}px)`;
        pos[i] = finals[i];
        return new Promise(r => setTimeout(r, dur + 30));
      });
      Promise.all(done).then(() => {
        spinning = false; btn.disabled = false; btn.textContent = 'SPIN AGAIN';
        const go = c.linkDown
          ? '<span class="go is-down" aria-disabled="true">Link down</span>'
          : `<a class="go" href="${esc(c.url)}" target="_blank" rel="${rel(c)}">Claim at ${esc(c.n)} ↗</a>`;
        res.innerHTML = `<div class="win"><div class="w-t">${jackpot ? 'JACKPOT! ' : 'YOUR PICK: '}${esc(c.n)}</div>
          <div class="w-s">${esc(offerPhrase(c))} · Tier ${esc(c.t)} · ${esc(c.speed)} redeem</div>
          ${go}</div>`;
        res.classList.add('show');
        const r = root.querySelector('.reels').getBoundingClientRect();
        if (jackpot) { burst(r.left + r.width / 2, r.top + r.height / 2, 90, true); burst(r.left + r.width / 2, r.top, 40); } else burst(r.left + r.width / 2, r.top + r.height / 2, 30);
      });
    }
    btn.addEventListener('click', spin); lever.addEventListener('click', spin);
  }

  /* ---------- outbound links, claims UI, deals, welcome back ---------- */
  function ourHost(host) {
    const h = String(host || '').replace(/^www\./, '').toLowerCase();
    const here = String(location.hostname || '').replace(/^www\./, '').toLowerCase();
    return h === 'chumpchange.win' || (here && h === here);
  }
  function casinoFromURL(href) {
    let url;
    try { url = new URL(href, location.href); } catch (e) { return null; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (ourHost(url.hostname)) return null;
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    return casinos.find(c => {
      try { return new URL(c.url).hostname.replace(/^www\./, '').toLowerCase() === host; } catch (e) { return false; }
    }) || null;
  }
  function dressAnchor(a) {
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(href)) return;
    let url;
    try { url = new URL(a.href, location.href); } catch (e) { return; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (ourHost(url.hostname)) return;
    a.target = '_blank';
    const casino = casinoFromURL(a.href);
    const set = new Set((a.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    set.add('noopener');
    if (casino) set.add('sponsored');
    const rest = [...set].filter(t => t !== 'noopener' && t !== 'sponsored');
    const parts = ['noopener'];
    if (set.has('sponsored')) parts.push('sponsored');
    a.setAttribute('rel', [...parts, ...rest].join(' '));
  }
  function dressRoot(root) {
    if (!root) return;
    if (root.matches && root.matches('a[href]')) dressAnchor(root);
    root.querySelectorAll('a[href]').forEach(dressAnchor);
  }
  function rememberCasinoClick(c) {
    if (!c) return;
    store.set('cc_out', { id: c.id, at: Date.now() });
  }
  function daysSince(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || '').slice(0, 10))) return Infinity;
    const then = Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z');
    const now = Date.parse(dayISO() + 'T00:00:00Z');
    if (Number.isNaN(then) || Number.isNaN(now)) return Infinity;
    return Math.round((now - then) / 86400000);
  }
  function paintBroke(st) {
    const doneCount = document.getElementById('doneCount');
    const streak = document.getElementById('streak');
    const fg = document.getElementById('ringFg');
    if (doneCount) doneCount.textContent = st.done.length;
    if (streak) streak.textContent = st.streak || 0;
    if (fg && casinos.length) {
      const C = 2 * Math.PI * 52;
      fg.style.strokeDasharray = C;
      fg.style.strokeDashoffset = String(C * (1 - st.done.length / casinos.length));
    }
    document.querySelectorAll('.tr-row').forEach(row => {
      const on = st.done.includes(row.dataset.id);
      row.classList.toggle('done', on);
      const b = row.querySelector('.tr-check');
      if (b) b.setAttribute('aria-pressed', String(on));
    });
  }
  function paintHustle() {
    const root = document.getElementById('hustle');
    if (!root) return;
    const s = claimStats();
    const pct = s.all ? Math.round((s.n / s.all) * 100) : 0;
    root.innerHTML = `<section class="hustle" aria-label="Free SC today">
      <p class="hustle-lead">You could claim <b>${fmt(s.total)}</b> free SC today</p>
      <p class="hustle-sub"><b>${fmt(s.claimedSc)}</b> claimed · <b>${fmt(s.left)}</b> still up for grabs</p>
      <div class="hustle-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${s.all}" aria-valuenow="${s.n}" aria-label="${s.n} of ${s.all} claimed today"><i style="width:${pct}%"></i></div>
      <p class="hustle-of"><b>${s.n}</b> of <b>${s.all}</b> claimed today</p>
    </section>`;
  }
  function paintClaims() {
    const st = tracker();
    document.querySelectorAll('input[data-claim]').forEach(box => { box.checked = st.done.includes(box.dataset.claim); });
    paintHustle();
    paintBroke(st);
    paintDropProgress();
  }
  function paintNewWeek() {
    const root = document.getElementById('newweek');
    if (!root) return;
    const fresh = casinos.filter(c => c.dateAdded && daysSince(c.dateAdded) >= 0 && daysSince(c.dateAdded) < 7)
      .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded) || (Number(b.aff) - Number(a.aff)) || (listed.get(a.id) - listed.get(b.id)));
    if (!fresh.length) { root.innerHTML = ''; return; }
    root.innerHTML = `<section class="newweek" aria-label="New this week">
      <div class="sec-head"><h3>New this week</h3><span class="count-pill"><b>${fresh.length}</b> added</span></div>
      <div class="newweek-row">${fresh.map(c => {
        const when = formatISO(c.dateAdded, { month: 'short', day: 'numeric' });
        const t = tagLink(c.url, { className: 'nw', dead: c.linkDown });
        const phrase = offerPhrase(c);
        return `${t.open}
          <b>${esc(c.n)}</b>${phrase ? `<span class="nw-sc">${esc(phrase)}</span>` : ''}<small>${c.linkDown ? 'Link down' : 'Added ' + when}</small>
        ${t.close}`;
      }).join('')}</div>
    </section>`;
    dressRoot(root);
  }
  /* Homepage spotlight. The button href is c.url, already replaced by AFFILIATES[id]. */
  function paintCasinoOfTheWeek() {
    const root = document.getElementById('cotw');
    if (!root) return;
    const cfg = CASINO_OF_THE_WEEK || {};
    const id = String(cfg.id || '').trim();
    const c = id && casinos.find(x => x.id === id);
    if (!c) { root.innerHTML = ''; return; }
    const states = Array.isArray(cfg.unavailable) ? cfg.unavailable.map(s => String(s).trim()).filter(Boolean) : [];
    const t = tagLink(c.url, { className: 'cta cta-main cotw-cta', dead: c.linkDown });
    const label = c.linkDown ? 'Link down' : `Claim ${esc(c.n)} <span>→</span>`;
    const where = states.length ? `<p class="cotw-where"><b>Not available in</b> ${esc(states.join(', '))}.</p>` : '';
    root.innerHTML = `<aside class="cotw featured-slot" aria-label="Featured sponsored offer">
      <div class="cotw-main">
        <div class="cotw-copy">
          <p class="ad-flag">Advertisement</p>
          <p class="cotw-flag">Featured · Sponsored</p>
          ${cfg.lede ? `<p class="cotw-lede">${esc(cfg.lede)}</p>` : ''}
          <h2 class="cotw-name">${esc(c.n)}</h2>
          <p class="cotw-bonus">${esc(cfg.headline || c.w || '')}</p>
          ${cfg.sub ? `<p class="cotw-sub">${esc(cfg.sub)}</p>` : ''}
        </div>
        ${t.open}${label}${t.close}
      </div>
      ${cfg.disclaimer ? `<p class="cotw-fine">${esc(cfg.disclaimer)}</p>` : ''}
      <p class="cotw-ranknote">Paid placement. Not part of the Chump Score ranking.</p>
      ${where}
    </aside>`;
    dressRoot(root);
  }
  /* ---------- ads ---------- */
  function paintAds() {
    ['ads', 'ads-compact'].forEach(rootId => {
      const root = document.getElementById(rootId);
      if (!root) return;
      const compact = rootId === 'ads-compact';
      const items = ADS.map(a => ({ a, c: casinos.find(x => x.id === a.id) })).filter(x => x.c);
      root.innerHTML = `<section class="ads${compact ? ' ads-compact' : ''}" aria-label="Sponsored casino offers">
        <p class="ads-label">Sponsored · my invite links</p>
        <div class="ads-row">${items.map(({ a, c }) => {
          const t = tagLink(c.url, { className: 'cta cta-main ad-cta', dead: c.linkDown });
          const label = c.linkDown ? 'Link down' : `Join ${esc(shortName(c.n))} free <span>→</span>`;
          const img = !compact && a.img ? `<img class="ad-img" src="${esc(a.img)}" width="${a.imgW}" height="${a.imgH}" alt="${esc(a.alt || c.n)}" loading="lazy" decoding="async">` : '';
          return `<article class="ad ad-${esc(a.theme)}${img ? ' has-img' : ''}">
            ${img}
            <div class="ad-body">
              <p class="ad-kicker">${esc(a.kicker)}</p>
              <h3 class="ad-head">${esc(a.headline)}</h3>
              ${compact ? '' : `<p class="ad-sub">${esc(a.sub)}</p>`}
              ${t.open}${label}${t.close}
              <p class="ad-fine">18+ (21+ where required). No purchase necessary. Not available in all states. Sponsored.</p>
            </div>
          </article>`;
        }).join('')}</div>
      </section>`;
      dressRoot(root);
    });
  }

  /* ---------- today's daily bonuses (homepage) ----------
     data/daily.json only has each casino's daily-freebie RATING (High/Med/Low) and its signup bonus. It does not have
     daily login amounts, so none are shown. The list changes every day: 3 "featured today" picks and the order inside
     each rating tier are shuffled with the calendar date as the seed. Casinos with no daily data are skipped. */
  const DAILY_MAX = 12;
  const DAILY_RANK = { High: 0, Med: 1, Low: 2 };
  function seededRand(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffleSeeded(list, seed) {
    const r = seededRand(seed), a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* Pure, so it can be tested: returns [{c, featured}] for a given day string. */
  function pickDaily(list, dayKey) {
    const ok = list.filter(c => DAILY_RANK[c.daily] !== undefined && !c.linkDown);
    const tier = n => shuffleSeeded(ok.filter(c => DAILY_RANK[c.daily] === n), dayKey + ':t' + n);
    const ordered = n => tier(n);
    const high = ordered(0), med = ordered(1), low = ordered(2);
    /* Three high-daily names rotate by the Central date. Affiliate status does not pick them. */
    const featured = shuffleSeeded(high, dayKey + ':feat').slice(0, 3);
    const rest = [...high, ...med, ...low].filter(c => !featured.includes(c));
    return [...featured.map(c => ({ c, featured: true })), ...rest.map(c => ({ c, featured: false }))].slice(0, DAILY_MAX);
  }
  async function paintDailyList() {
    const root = document.getElementById('daily-list');
    const daily = await fetchJSON('data/daily.json');
    if (daily && daily.casinos) casinos.forEach(c => { const d = daily.casinos[c.id]; if (d && d.daily) c.daily = d.daily; });
    casinos.sort(byScore);
    if (!root) { paintTicker(); document.dispatchEvent(new Event('cc-data')); return; }
    const picks = pickDaily(casinos.filter(c => !(daily && daily.casinos) || (daily.casinos[c.id] && daily.casinos[c.id].daily)), dayISO());
    const today = chicagoLabel({ weekday: 'long', month: 'short', day: 'numeric' });
    const upd = daily && /^\d{4}-\d{2}-\d{2}$/.test(daily.updated || '') ? formatISO(daily.updated, { month: 'short', day: 'numeric' }) : '';
    if (!picks.length) { root.innerHTML = ''; document.dispatchEvent(new Event('cc-data')); return; }
    root.innerHTML = `<section class="dl-sec" aria-label="Today's verified bonuses">
      <div class="sec-head"><h3>Today's verified bonuses</h3><a class="link" href="drops.html">Daily Drop →</a></div>
      <p class="dl-sub"><b>${esc(today)}</b> Central${upd ? ` · Ratings refreshed ${esc(upd)}` : ''}. The verified part is the daily freebie rating. Exact coin amounts are not in that file.</p>
      <ol class="dl-list">${picks.map(({ c }, i) => {
        const t = tagLink(c.url, { className: 'dl-row', dead: c.linkDown });
        const lvl = String(c.daily || '').toLowerCase();
        const phrase = offerPhrase(c);
        return `${t.open}
          <span class="dl-n">${i + 1}</span>
          <span class="dl-main"><b>${esc(c.n)}</b>${c.aff ? '<em class="dl-inv">Sponsored</em>' : ''}${phrase ? `<small>${esc(phrase)}</small>` : '<small>Signup bonus not verified yet</small>'}</span>
          <span class="dl-lvl dl-${lvl}">${esc(c.daily)} daily rating</span>
          <span class="dl-go">Go ›</span>
        ${t.close}`;
      }).join('')}</ol>
      <p class="aff-note">A purchase offer is never labeled free. 18+ (21+ where required). No purchase necessary where a free path exists. Not available in all states.</p>
      <a class="link dl-all" href="casinos.html">See the full directory →</a>
    </section>`;
    dressRoot(root);
    paintFigures();
    paintTicker();
    document.dispatchEvent(new Event('cc-data'));
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  /* data/deals.json is an array of
     {casino, title, details, link, expires, added, source}.
     The daily job deletes a row after its expires date. It never adds deals.
     link is replaced with that casino's AFFILIATES url when one is filled in.
     Expired rows are skipped. source is for editors and is not shown. */
  function dealUrl(d) {
    const name = String(d.casino || '').trim().toLowerCase();
    const c = casinos.find(x => x.id === d.casino || x.n.toLowerCase() === name);
    const href = (c && c.aff && c.url) ? c.url : (d.link || (c && c.url) || '');
    try {
      const u = new URL(href, location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      if (ourHost(u.hostname)) return '';
      if (urlDead(u.href)) return '';
      return u.href;
    } catch (e) { return ''; }
  }
  function dealExpired(expires) {
    if (!expires) return false;
    if (/^\d{4}-\d{2}-\d{2}$/.test(expires)) return expires < dayISO();
    const t = Date.parse(expires);
    return Number.isNaN(t) || t < Date.now();
  }
  function endsIn(expires) {
    if (!expires) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(expires)) {
      const n = -daysSince(expires);
      if (n <= 0) return 'Ends today';
      return n === 1 ? 'Ends in 1 day' : `Ends in ${n} days`;
    }
    const n = Math.ceil((Date.parse(expires) - Date.now()) / 86400000);
    if (n <= 0) return 'Ends today';
    return n === 1 ? 'Ends in 1 day' : `Ends in ${n} days`;
  }
  async function paintDeals() {
    const root = document.getElementById('deals');
    if (!root) return;
    let deals = [];
    try {
      const res = await fetch('data/deals.json', { cache: 'no-cache' });
      if (res.ok) deals = await res.json();
    } catch (e) { deals = []; }
    if (!Array.isArray(deals)) deals = [];
    const live = deals.filter(d => d && d.title && dealUrl(d) && !dealExpired(d.expires));
    const head = `<div class="sec-head"><h3>Free Spins &amp; Deals</h3></div>`;
    if (!live.length) {
      root.innerHTML = `<section class="deals" aria-label="Free spins and deals">${head}<p class="deals-empty">Fresh deals drop daily — check back</p></section>`;
      return;
    }
    root.innerHTML = `<section class="deals" aria-label="Free spins and deals">${head}${live.map(d => {
      const tags = [];
      if (d.added && daysSince(d.added) >= 0 && daysSince(d.added) < 3) tags.push('<span class="deal-tag new">New</span>');
      const end = endsIn(d.expires);
      if (end) tags.push(`<span class="deal-tag">${end}</span>`);
      const href = dealUrl(d);
      return `<article class="deal">
        ${tags.length ? `<div class="deal-tags">${tags.join('')}</div>` : ''}
        <h3>${esc(d.title)}</h3>
        <p class="deal-who">${esc(d.casino || '')}</p>
        ${d.details ? `<p>${esc(d.details)}</p>` : ''}
        <a class="go" href="${esc(href)}" target="_blank" rel="noopener sponsored">Claim ↗</a>
      </article>`;
    }).join('')}</section>`;
    dressRoot(root);
  }
  function nextCasino(skipId) {
    const done = new Set(tracker().done);
    const open = casinos.filter(c => !done.has(c.id) && !c.linkDown);
    const rest = open.filter(c => c.id !== skipId);
    const pool = rest.length ? rest : open;
    if (!pool.length) return null;
    return pool.find(c => c.aff) || pool[0];
  }
  function placeBanner(el) {
    document.body.style.paddingTop = (68 + el.offsetHeight) + 'px';
  }
  function maybeBanner() {
    const out = store.get('cc_out', null);
    const el = document.getElementById('wb');
    if (!el || !out || !out.at) return;
    if ((store.get('cc_out_dismiss', 0) || 0) >= out.at) return;
    const next = nextCasino(out.id);
    const msg = el.querySelector('.wb-msg');
    const who = el.querySelector('.wb-who');
    const go = el.querySelector('.wb-go');
    if (!next) {
      const done = new Set(tracker().done);
      const unfinished = casinos.filter(c => !done.has(c.id));
      msg.textContent = unfinished.length && unfinished.every(c => c.linkDown)
        ? 'Back already? Those links are down right now. The list resets at midnight.'
        : 'Back already? You cleared today’s board. It resets at midnight.';
      who.textContent = '';
      go.hidden = true;
    } else {
      msg.textContent = 'Back already? Grab your next free coins here.';
      who.textContent = `${next.n} · ${bonus(next)} free`;
      go.hidden = false;
      go.href = next.url;
      go.target = '_blank';
      go.rel = rel(next);
      go.textContent = `Claim at ${next.n} ↗`;
    }
    el.hidden = false;
    placeBanner(el);
  }
  function initReturn() {
    if (document.getElementById('wb')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="wb" id="wb" hidden>
      <div class="wb-copy"><p class="wb-msg">Back already? Grab your next free coins here.</p><p class="wb-who"></p></div>
      <a class="wb-go" target="_blank" rel="noopener sponsored">Claim ↗</a>
      <button type="button" class="wb-x" aria-label="Dismiss">✕</button>
    </div>`);
    const el = document.getElementById('wb');
    el.querySelector('.wb-x').addEventListener('click', () => {
      const out = store.get('cc_out', null);
      if (out) store.set('cc_out_dismiss', out.at);
      el.hidden = true;
      document.body.style.paddingTop = '';
    });
    let away = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) away = true;
      else if (away) { away = false; paintClaims(); maybeBanner(); }
    });
    window.addEventListener('blur', () => { away = true; });
    window.addEventListener('focus', () => { if (away) { away = false; maybeBanner(); } });
    const out = store.get('cc_out', null);
    if (out && out.at < performance.timeOrigin) maybeBanner();
    setInterval(() => {
      const before = (store.get('cc_tracker', {}) || {}).day;
      const st = tracker();
      if (st.day !== before) paintClaims();
    }, 30000);
  }

  function fetchJSON(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    return fetch(url, { cache: 'no-cache', signal: ctrl.signal })
      .then(res => (res.ok ? res.json() : null))
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }
  function applyMeta(meta) {
    if (!meta || typeof meta !== 'object') return;
    const original = /^\d{4}-\d{2}-\d{2}$/.test(meta.original) ? meta.original : ORIGINAL_ADDED;
    const added = meta.added && typeof meta.added === 'object' ? meta.added : {};
    casinos.forEach(c => {
      const d = added[c.id];
      c.dateAdded = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : original;
    });
  }
  function applyHealth(health) {
    linkHealth = health;
    casinos.forEach(c => {
      const aff = (AFFILIATES[c.id] || '').trim();
      const official = c.officialUrl || '';
      const affDead = !!(aff && urlDead(aff));
      const officialDead = !!(official && urlDead(official));
      c.affDown = affDead;
      if (aff && !affDead) {
        c.url = aff;
        c.aff = true;
        c.linkDown = false;
      } else if (official && !officialDead) {
        c.url = official;
        c.aff = false;
        c.linkDown = false;
      } else {
        c.url = aff || official;
        c.aff = false;
        c.linkDown = true;
      }
    });
    casinos.sort(byScore);
  }
  function paintUpdated() {
    const iso = siteInfo && siteInfo.updated;
    const line = document.getElementById('updatedText');
    const foot = document.getElementById('fpUpdated');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return;
    const when = formatISO(iso, { month: 'short', day: 'numeric', year: 'numeric' });
    const today = iso === dayISO();
    if (line) line.innerHTML = `${today ? 'Updated today' : 'Last updated'} · <time datetime="${iso}">${when}</time> Central`;
    if (foot) foot.innerHTML = `Bonuses checked <time datetime="${iso}">${when}</time> Central`;
  }
  function dailyCasinos() {
    return casinos.filter(c => c.daily === 'High' || c.daily === 'Med' || c.daily === 'Low');
  }
  function paintDropProgress() {
    const el = document.getElementById('dropProgress');
    if (!el) return;
    const list = dailyCasinos();
    const done = list.filter(c => isClaimed(c.id)).length;
    el.textContent = `${done} of ${list.length} daily boxes checked`;
  }
  function dropRows(list) {
    return list.map(c => {
      const go = tagLink(c.url, { className: 'go slim', dead: c.linkDown });
      const phrase = offerPhrase(c);
      return `<li class="drop-row">
        <label class="claim"><input type="checkbox" data-claim="${esc(c.id)}" ${isClaimed(c.id) ? 'checked' : ''}><span>${esc(c.n)}</span></label>
        <span class="drop-meta">${esc(c.daily)} daily rating${phrase ? ` · ${esc(phrase)}` : ''}</span>
        ${go.open}${c.linkDown ? 'Link down' : 'Open'} ${go.close}
      </li>`;
    }).join('');
  }
  function paintDropPage() {
    const full = document.getElementById('dropPage');
    const preview = document.getElementById('dropPreview');
    const list = dailyCasinos();
    const head = `<p class="section-lead">Check off casinos that have a daily freebie rating on file. The rating is High, Med, or Low. The exact coin amount is not verified here. This is the same checklist Broke Mode saves on this device, and it resets at midnight Central. We never ask for a casino login.</p>
      <p class="drop-count" id="dropProgress"></p>`;
    if (full) {
      full.innerHTML = `<section class="panel" aria-label="Daily Drop tracker">${head}
        <ul class="drop-list">${dropRows(list)}</ul>
        <button class="link" type="button" id="dropReset">Reset today</button>
      </section>`;
      const reset = document.getElementById('dropReset');
      if (reset) reset.addEventListener('click', () => { resetToday(); toast('Today’s checklist is cleared'); });
      dressRoot(full);
    }
    if (preview) {
      preview.innerHTML = `<section class="panel" aria-label="Daily Drop tracker">
        <div class="sec-head"><h2>Daily Drop tracker</h2><a class="link" href="drops.html">Open the full list →</a></div>
        <p class="section-lead">A short list for today. Ratings only, not coin amounts. Saved on this device.</p>
        <ul class="drop-list">${dropRows(list.slice(0, 6))}</ul>
      </section>`;
      dressRoot(preview);
    }
    paintDropProgress();
  }
  function paintCategories() {
    const root = document.getElementById('categories');
    if (!root) return;
    const free = [...casinos].filter(c => offerKind(c) === 'free').sort((a, b) => b.sc - a.sc).slice(0, 3);
    const daily = [...casinos].filter(c => c.daily === 'High').slice(0, 3);
    const fast = [...casinos].filter(c => c.speed === 'Instant' || c.speed === 'Fast').sort((a, b) => SPEED[a.speed] - SPEED[b.speed] || ((a.slow ?? 999) - (b.slow ?? 999))).slice(0, 3);
    const row = (c, extra) => {
      const t = tagLink(c.url, { className: 'cat-row', dead: c.linkDown });
      return `${t.open}<b>${esc(c.n)}</b><small>${esc(extra)}</small>${t.close}`;
    };
    root.innerHTML = `<section class="panel" aria-label="Best offers by category">
      <div class="sec-head"><h2>Best offers by category</h2></div>
      <p class="section-lead" data-tier-copy></p>
      <div class="cat-grid">
        <article><h3>Biggest free no-deposit</h3><p>Sweeps Coins on signup, with no price in the welcome on file.</p>${free.map(c => row(c, offerPhrase(c))).join('') || '<p class="unverified">None on file.</p>'}<a class="link" href="casinos.html?sort=free">Sort the directory →</a></article>
        <article><h3>Highest daily rating</h3><p>High daily freebie rating. Not a coin amount.</p>${daily.map(c => row(c, `${c.daily} daily rating`)).join('') || '<p class="unverified">None on file.</p>'}<a class="link" href="casinos.html?sort=daily">Sort the directory →</a></article>
        <article><h3>Fastest redeem label</h3><p>The speed word on file. Cashout times stay unverified unless a verified line exists.</p>${fast.map(c => row(c, `${c.speed} redeem label`)).join('') || '<p class="unverified">None on file.</p>'}<a class="link" href="casinos.html?sort=speed">Sort the directory →</a></article>
      </div>
    </section>`;
    dressRoot(root);
    paintFigures();
  }
  function paintStateFinder() {
    const root = document.getElementById('stateFinder');
    if (!root) return;
    root.innerHTML = `<section class="panel" aria-label="Find casinos for your state">
      <div class="sec-head"><h2>Find casinos available in your state</h2></div>
      <p class="section-lead">We do not have a full state list for most casinos. A casino is hidden here only when the list on file names your state. Everyone else stays up as not verified yet.</p>
      <label class="state-label">Your state
        <select id="homeState"><option value="">Choose your state</option>${STATES.map(s => `<option value="${s}">${s}${RESTRICTED.includes(s) ? ' — restricted' : WATCH.includes(s) ? ' — check rules' : ''}</option>`).join('')}</select>
      </label>
      <div id="homeStateOut" class="state-out" aria-live="polite"></div>
    </section>`;
    const sel = document.getElementById('homeState');
    const out = document.getElementById('homeStateOut');
    const saved = user();
    if (saved && saved.state && STATES.includes(saved.state)) sel.value = saved.state;
    const draw = () => {
      const code = sel.value;
      if (!code) { out.innerHTML = '<p>Pick a state to filter the on-file unavailable lists.</p>'; return; }
      let note = `${code} is not on our restricted list. That is not a promise that a casino accepts players there.`;
      if (RESTRICTED.includes(code)) note = `${code} is on our restricted list. Sweepstakes casinos are banned or limited there, and Bonus Alerts will not sign that state up. Per-casino rules can be stricter.`;
      else if (WATCH.includes(code)) note = `${code} is on our watch list. Some casinos have new limits. Check each site before you join.`;
      const rows = casinos.filter(c => !(Array.isArray(c.unavailable) && c.unavailable.includes(code)));
      out.innerHTML = `<p>${esc(note)}</p><p><b>${rows.length}</b> casinos are not on an unavailable list we have for ${esc(code)}.</p><ul class="state-results">${rows.slice(0, 8).map(c => `<li><b>${esc(c.n)}</b><small>${esc(stateText(c) || 'State eligibility not verified yet')}</small></li>`).join('')}</ul>${rows.length > 8 ? `<a class="link" href="casinos.html">See the whole directory →</a>` : ''}`;
    };
    sel.addEventListener('change', draw);
    draw();
  }
  function paintLatest() {
    const root = document.getElementById('latestNotes');
    if (!root) return;
    const rows = [...casinos].filter(c => c.dateAdded).sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded)) || (listed.get(a.id) - listed.get(b.id))).slice(0, 4);
    root.innerHTML = `<section class="panel" aria-label="Latest casino reviews">
      <div class="sec-head"><h2>Latest casino reviews</h2></div>
      <p class="section-lead">Chump Change does not invent reviews, star ratings, or cashout times. These are the newest names on the list. A blank note means we have not written one.</p>
      <div class="note-grid">${rows.map(c => `<article class="note-card">
        <h3>${esc(c.n)}</h3>
        <p class="note-date">Added ${esc(formatISO(c.dateAdded, { month: 'short', day: 'numeric', year: 'numeric' }) || 'date not on file')}</p>
        <p>${c.note ? esc(c.note) : '<span class="unverified">No written review on file.</span>'}</p>
        <a class="link" href="scores.html">Chump Score ${scoreParts(c).total} →</a>
      </article>`).join('')}</div>
    </section>`;
  }
  function paintScores() {
    const root = document.getElementById('scorePage');
    if (!root) return;
    const rows = [...casinos].sort(byScore);
    const max = maxFreeSc();
    root.innerHTML = `<section class="panel" aria-label="Chump Score methodology">
      <h2>How a Chump Score is built</h2>
      <p class="section-lead">Each score is 0 to 100 and uses only fields already stored for that casino. Affiliate links do not add or remove points. A featured placement does not add points. We do not convert Fortune Coins, Crystals, cards, or other currencies into Sweeps Coins. A welcome with a price on file does not get signup points.</p>
      <ul class="method">
        <li>Tier on file: S = 25, A = 16, B = 8. Any other tier = 0.</li>
        <li>Daily freebie rating: High = 20, Med = 12, Low = 6, None = 0.</li>
        <li>Free no-deposit Sweeps Coins: up to 20, scaled against the largest free SC on the list right now (${fmt(max)} SC). Other welcomes = 0.</li>
        <li>Redeem speed label: Instant = 15, Fast = 10, Normal = 6, Slow = 2.</li>
        <li>Promo value: High = 10, Med = 6, Low = 3.</li>
        <li>Verified cashout record: 10 if one is on file, otherwise 0. An unverified minimum does not count as verified.</li>
        <li>Slow-report percent: minus 1 point for each 5 percent, capped at minus 10. If that percent is missing, the score does not change.</li>
      </ul>
      <p class="section-lead">The total is capped at 0 and 100. Empty directory fields stay “Not verified yet.” They are not guessed in order to raise a score.</p>
    </section>
    <section class="panel" aria-label="Chump Scores">
      <div class="sec-head"><h2>Scores from the current list</h2></div>
      <ol class="score-list">${rows.map(c => {
        const p = scoreParts(c);
        return `<li class="score-row">
          <div class="score-top"><b>${esc(c.n)}</b><span class="score-num">${p.total}</span></div>
          <p class="score-bits">Tier ${p.tierPts} · Daily ${p.dailyPts} · Free SC ${p.signupPts} · Speed ${p.speedPts} · Promo ${p.promoPts} · Verified cashout ${p.verifiedPts} · Slow reports ${p.slowPts}</p>
          <p class="score-bits">${esc(offerPhrase(c))}${c.aff ? ' · Sponsored link on file' : ''}</p>
        </li>`;
      }).join('')}</ol>
    </section>`;
  }
  function readWallet() {
    const rows = store.get('cc_wallet', []);
    return Array.isArray(rows) ? rows.filter(r => r && r.id && casinos.some(c => c.id === r.id)) : [];
  }
  function paintWallet() {
    const root = document.getElementById('wallet');
    if (!root) return;
    const rows = readWallet();
    root.innerHTML = `<section class="panel wallet" aria-label="My Chump Wallet">
      <div class="sec-head"><h2>My Chump Wallet</h2></div>
      <p class="section-lead">This note pad stays in this browser (localStorage). Type your own balance if you want a reminder. We never ask for a casino username, password, or email. These numbers are yours. They are not verified.</p>
      <form class="wallet-form" id="walletForm">
        <label>Casino
          <select name="id" required><option value="">Choose a casino</option>${casinos.map(c => `<option value="${esc(c.id)}">${esc(c.n)}</option>`).join('')}</select>
        </label>
        <label>Your balance note
          <input name="balance" maxlength="40" placeholder="e.g. 12 SC" autocomplete="off">
        </label>
        <label>Reminder
          <input name="note" maxlength="80" placeholder="Optional note to yourself" autocomplete="off">
        </label>
        <button class="cta cta-main" type="submit">Save on this device</button>
      </form>
      <ul class="wallet-list" id="walletList">${rows.map(r => {
        const c = casinos.find(x => x.id === r.id);
        return `<li><b>${esc(c ? c.n : r.id)}</b><span>${r.balance ? esc(r.balance) : '<span class="unverified">No balance typed</span>'}</span><small>${r.note ? esc(r.note) : ''}</small><button type="button" class="link" data-wallet-del="${esc(r.id)}">Remove</button></li>`;
      }).join('') || '<li class="unverified">Nothing saved on this device yet.</li>'}</ul>
    </section>`;
    const form = document.getElementById('walletForm');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const id = form.querySelector('[name="id"]').value;
      if (!casinos.some(c => c.id === id)) return;
      const balance = form.querySelector('[name="balance"]').value.trim().slice(0, 40);
      const note = form.querySelector('[name="note"]').value.trim().slice(0, 80);
      const next = readWallet().filter(r => r.id !== id);
      next.push({ id, balance, note });
      store.set('cc_wallet', next);
      paintWallet();
      toast('Saved on this device');
    });
    root.querySelectorAll('[data-wallet-del]').forEach(btn => btn.addEventListener('click', () => {
      store.set('cc_wallet', readWallet().filter(r => r.id !== btn.dataset.walletDel));
      paintWallet();
    }));
  }
  const ready = Promise.all([
    fetchJSON('data/casinos-meta.json'),
    fetchJSON('data/link-health.json'),
    fetchJSON('data/site.json'),
  ]).then(([meta, health, site]) => {
    siteInfo = site && typeof site === 'object' ? site : null;
    applyMeta(meta);
    if (health && health.links && typeof health.links === 'object') applyHealth(health);
  }).catch(() => {});

  /* ---------- boot ---------- */
  async function boot() {
    await ready;
    casinos.sort(byScore);
    chrome();
    paintUpdated();
    dressRoot(document);
    paintHustle();
    paintNewWeek();
    paintDeals();
    paintCasinoOfTheWeek();
    paintAds();
    await paintDailyList();
    paintCategories();
    paintStateFinder();
    paintDropPage();
    paintScores();
    paintWallet();
    paintLatest();
    paintFigures();
    initReturn();
    document.addEventListener('change', e => {
      const box = e.target.closest && e.target.closest('input[data-claim]');
      if (!box) return;
      setClaimed(box.dataset.claim, box.checked);
    });
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      dressAnchor(a);
      const casino = casinoFromURL(a.href);
      if (casino) rememberCasinoClick(casino);
    }, true);
    fx = $('#fx'); fc = fx.getContext('2d'); sizeFx();
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(sizeFx, 150); });
    startRain(); tilt(); reveal(); countOnView();
    document.addEventListener('click', e => {
      const a = e.target.closest('.go, .big, .broke, .spin-btn, .cta');
      if (a) burst(e.clientX, e.clientY, a.classList.contains('go') ? 26 : 14);
    });
  }

  paintFigures();
  window.CC = {
    rel, relTokens, AFFILIATES, AFFILIATES_EXTRA, affFirst, bonus, offerKind, offerPhrase, offerLabel, SPEED, hue, mono, CLOSED_TO_NEW, casinos,
    ready, urlDead, tagLink, ADS, pickDaily, byScore, scoreParts,
    dayISO, formatISO, chicagoLabel,
    tracker, setClaimed, resetToday, isClaimed, paintClaims,
    get count() { return figures().count; },
    get total() { return figures().total; },
    figures, featured, topDrops, statNumber, sumSc, fmt, shortName, listAnd, CONTACT_EMAIL,
    card, reveal, countUp, paintFigures, toast, burst, party, slot, store, user, RESTRICTED, WATCH, STATES, reduce, $, $$,
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
