// Data-only craft profiles for the complete public built-in drink catalogue.
// Gear is the production recipe manifest's tier requirements, translated to
// shop IDs. The coverage test compares every requirement to DRINK_RECIPES.
// No timers, storage, dependencies, or inventory mutation in this module.
const DrinkCraftProfiles = (() => {
  'use strict';
  const profiles = Object.create(null);
  const tierGear = {
    espresso:[['espresso_machine'],['espresso_machine']],
    americano:[['espresso_machine'],['espresso_machine']],
    flatWhite:[['espresso_machine'],['espresso_machine','steam_wand']],
    hotChocolate:[['steam_wand'],['steam_wand']],
    matchaLatte:[['frother'],['steam_wand','frother']],
    eggCoffee:[['espresso_machine'],['espresso_machine','frother']],
    brownSugarBoba:[['boba_cooker','frother'],['boba_cooker','frother','syrup_shelf','ice_bucket','steam_wand']],
    caramelMacchiato:[['espresso_machine'],['espresso_machine','syrup_shelf','steam_wand']],
    caPhedaSuaDa:[['espresso_machine'],['espresso_machine','crushed_ice','pour_over']],
    lavenderHoneyLatte:[['espresso_machine'],['espresso_machine','syrup_shelf','steam_wand']],
    dalgonaCoffee:[['frother'],['frother','ice_bucket']],
    icedMatcha:[['oat_dispenser'],['ice_bucket','oat_dispenser']],
    roseGoldLatte:[['espresso_machine','petal_press'],['espresso_machine','petal_press','gold_flake']],
    midnightEspresso:[['espresso_machine'],['espresso_machine','ice_bucket']],
    cherryBlossomLatte:[['espresso_machine','petal_press'],['espresso_machine','petal_press','steam_wand']],
    galaxyColdBrew:[['cold_brew_tower'],['ice_bucket','cold_brew_tower']],
    baristasSecretBrew:[['steam_wand'],['siphon','steam_wand']],
    goldenHourLatte:[['espresso_machine','syrup_shelf'],['espresso_machine','gold_flake','syrup_shelf']],
    auroraBrew:[['cold_brew_tower'],['siphon','cold_brew_tower']],
    theVoid:[['espresso_machine'],['espresso_machine','gold_flake','pour_over']],
    latte:[['espresso_machine'],['espresso_machine','steam_wand']],
    cappuccino:[['espresso_machine'],['espresso_machine','steam_wand']],
    mocha:[['espresso_machine'],['espresso_machine','steam_wand','syrup_shelf']],
    macchiato:[['espresso_machine'],['espresso_machine','steam_wand']],
    irishCoffee:[['pour_over'],['pour_over','frother']],
    viennaCoffee:[['pour_over'],['pour_over','frother']],
    affogato:[['espresso_machine'],['espresso_machine','ice_bucket']]
  };
  const S = (action, fill, ingredient, title, description, accent, color, tool) => ({
    action, fill, ingredient, title, description, accent, color, ...(tool ? {tool}: {})
  });
  const V = (patches, ingredients) => ({patches,ingredients});
  function materialize(stages, patches, colors, allowedTools) {
    return Object.freeze(stages.map((base,index) => {
      // A replacement stage is a complete action, not a merge of old tools.
      const stage = patches?.[index] || base;
      if(stage.tool && !allowedTools.includes(stage.tool)) throw Error('Craft stage uses unavailable equipment: '+stage.tool);
      const {color,...rest} = stage;
      return Object.freeze({...rest,id:'stage-'+(index+1),color:color||colors.base});
    }));
  }
  function add(id,name,rarity,family,vessel,palette,ingredients,accents,signatureMoment,recipeKey,base,signature,mastercraft) {
    const [baseColor,accentColor,foamColor] = palette;
    const colors=Object.freeze({base:baseColor,accent:accentColor,foam:foamColor});
    const [sigGear=[],masterGear=[]]=tierGear[recipeKey]||[];
    const gear=Object.freeze({signature:Object.freeze([...sigGear]),mastercraft:Object.freeze([...masterGear])});
    const stages=materialize(base,null,colors,[]);
    const variants={};
    if(signature && sigGear.length) variants.signature=Object.freeze({
      stages:materialize(stages,signature.patches,colors,sigGear),
      ingredients:Object.freeze([...(signature.ingredients||ingredients)])
    });
    if(mastercraft && masterGear.length) variants.mastercraft=Object.freeze({
      stages:materialize(variants.signature?.stages||stages,mastercraft.patches,colors,masterGear),
      ingredients:Object.freeze([...(mastercraft.ingredients||signature?.ingredients||ingredients)])
    });
    profiles[id]=Object.freeze({id,name,rarity,family,vessel,colors,recipeKey,
      ingredients:Object.freeze(ingredients),accents:Object.freeze(accents),
      signatureMoment,stages,gear,variants:Object.freeze(variants)});
  }

  // Seven complimentary recipes. Only Coffee and Matcha already have a tier
  // mapping in the production DrinkModule; other starters stay house-only.
  add('☕ Coffee','Coffee','base','coffee','cup',['#3d1f0a','#99613c','#e8d5b0'],
    ['hand-brewed coffee','hot water'],['coffee grounds','steam curl','coffee ring'],
    'A long hand-poured coffee stream builds a dark mug and a softly rippling coffee ring.',
    'espresso',[
      S('warm',0,'hot water','Warm the mug','A little hot water warms the ceramic, then is tipped away.','steam curl','#ddd1bc'),
      S('grind',0,'coffee grounds','Prepare the coffee','The grounds gather in a simple hand-brew pot.','coffee grounds','#644025'),
      S('brew',0,'coffee concentrate','Hand-brew the coffee','Coffee darkens in the pot before it reaches the mug.','coffee bloom','#3d1f0a'),
      S('pour',.92,'rich coffee','Pour the long brew','A steady dark stream fills the mug, ripples widening from its centre.','coffee ring','#3d1f0a'),
      S('serve',1,'fresh coffee','Coffee is ready','The rings settle and a warm steam curl rises.','steam curl','#3d1f0a')
    ],V({
      1:S('brew',0,'espresso','Extract a fragrant shot','A fresh espresso shot gathers beneath the machine.','crema ring','#48230e','espresso_machine'),
      2:S('pour',.45,'espresso concentrate','Pour the coffee base','A ribbon of concentrated coffee lands in the warmed mug.','coffee ring','#47220b'),
      3:S('mix',.94,'hot water','Lengthen the coffee','Hot water blends the dark concentrate into a long smooth brew.','coffee spiral','#7a5032'),
      4:S('serve',1,'long coffee','Serve the signature coffee','The soft coffee ring settles along the mug.','crema ring','#5a341b')
    },['espresso','hot water']),V({
      1:S('brew',0,'light-roast espresso','Pull a sweet light roast','A controlled extraction collects a deeper golden crema.','crema ring','#7b4622','espresso_machine'),
      3:S('mix',.96,'hot water','Unfold the coffee bloom','The amber coffee fans out in a gentle swirl without losing its dark body.','coffee bloom','#91643e'),
      4:S('serve',1,'light-roast coffee','Present the master coffee','The golden coffee ring catches the light and settles.','golden crema','#684022')
    },['light-roast espresso','hot water']));

  add('🍵 Matcha','Matcha','base','tea','bowl',['#4a7c4e','#7eaa6b','#c4dfa8'],
    ['matcha powder','warm water','oat milk'],['green powder','whisk circles','green bubbles'],
    'An opaque green tea bowl grows tiny hand-whisked bubbles around a bright spiral.',
    'matchaLatte',[
      S('warm',0,'warm water','Warm the matcha bowl','Rinse a ceramic bowl with warm water and tip it away.','water ripple','#d9d9ba'),
      S('mix',.12,'matcha powder','Whisk a green paste','Whisk the vivid powder into a little water; green rings loosen the paste.','green powder','#406c37'),
      S('pour',.63,'warm water','Dilute the tea','Warm water spreads the forest green through the bowl.','green cloud','#6e985c'),
      S('foam',.94,'oat milk','Whisk the creamy cap','A small splash of oat milk and hand whisking raise fine green bubbles.','green bubbles','#a9cb8e'),
      S('serve',1,'matcha','Settle the matcha','The whisk circles relax into a quiet jade surface.','green spiral','#4a7c4e')
    ],V({
      2:S('foam',.38,'matcha','Aerate the green tea','The frother builds a ring of fresh fine bubbles in the bowl.','green bubbles','#87b56b','frother'),
      3:S('pour',.94,'oat milk','Fold in creamy oat milk','A pale oat stream creates ribbons in the whisked tea.','green spiral','#dce3b0'),
      4:S('serve',1,'matcha','Present the whipped matcha','A soft, irregular frothy rim surrounds the jade centre.','green bubbles','#8cba77')
    },['matcha powder','warm water','oat milk']),V({
      1:S('mix',.13,'ceremonial matcha','Sift and whisk the tea','Fine green powder dissolves into an even, bright jade paste.','green powder','#408045'),
      2:S('foam',.40,'matcha','Whisk a finer green froth','The powered whisk creates delicate green foam.','green bubbles','#9dcc8a','frother'),
      3:S('foam',.94,'oat milk','Steam a silky oat cap','Silky warm oat milk forms smooth microfoam at the edge of the bowl.','milk spiral','#e5edcb','steam_wand'),
      4:S('art',1,'matcha','Draw a little jade leaf','A green leaf pattern settles atop the froth.','green leaf','#b9d79d')
    },['ceremonial matcha','warm water','oat milk']));

  add('🧋 Milk Tea','Milk Tea','base','tea','tall',['#c4a882','#8a5a37','#f0e6d0'],
    ['black tea','milk','tapioca pearls','sugar'],['amber tea','tapioca pearls','milk spiral'],
    'Prepared round pearls settle first, then a cloudy amber-and-cream tea swirl.' ,null,[
      S('steep',0,'black tea leaves','Steep the tea','Black tea leaves open in a small pot, turning the water amber.','tea leaves','#9b5c28'),
      S('pearls',.11,'cooked tapioca pearls','Spoon in pearls','Ordinary prepared pearls tumble and settle at the bottom of the glass.','tapioca pearls','#372318'),
      S('pour',.61,'black tea','Pour the amber tea','Sweet black tea surrounds the dark pearls.','amber tea','#9b673d'),
      S('layer',.94,'milk','Add the milk','A white ribbon threads through the amber tea in a slow cloudy swirl.','milk spiral','#eee2cc'),
      S('serve',1,'milk tea','Serve the creamy tea','A thin cream line settles above the pearls.','tapioca pearls','#c4a882')
    ]);

  add('🍊 Orange Juice','Orange Juice','base','juice','glass',['#e8820a','#f1b13a','#ffd580'],
    ['fresh oranges','ice'],['orange half','orange pulp','ice cubes','orange slice'],
    'Two orange halves are pressed before sunny juice falls over clear ice.',null,[
      S('press',0,'fresh orange halves','Press the oranges','Juice beads gather as the orange halves twist against an ordinary hand juicer.','orange half','#f6a62b'),
      S('ice',.08,'ice cubes','Chill the glass','Clear ice drops gently into the empty glass.','ice cubes','#e7f5f2'),
      S('pour',.80,'pressed orange juice','Pour the citrus','A vivid stream of juice splashes around the ice.','orange pulp','#ed8d19'),
      S('garnish',.95,'orange slice','Add a citrus wheel','An orange wheel catches at the rim while bubbles of fresh pulp settle.','orange slice','#ffba40'),
      S('serve',1,'orange juice','Serve the sunshine','The orange slice and ice frame a bright, pulpy finish.','orange slice','#e8820a')
    ]);

  add('🫖 Chamomile Tea','Chamomile Tea','base','tea','cup',['#c8a840','#daba55','#f5e8a0'],
    ['chamomile flowers','hot water','honey'],['chamomile flowers','honey ribbon','flower blossom'],
    'Pale daisy-like blossoms open in amber water before a fine thread of honey melts.',null,[
      S('warm',0,'hot water','Warm the teacup','Warm water rinses the tea cup, leaving a delicate curl of steam.','steam curl','#f2e6bd'),
      S('steep',0,'chamomile flowers','Steep the flowers','Tiny pale blooms open in the hot golden infusion.','chamomile flowers','#dfc36d'),
      S('pour',.82,'chamomile infusion','Strain the golden tea','A clear honey-yellow stream leaves the blossoms behind.','tea blossom','#c8a840'),
      S('mix',.95,'honey','Melt a little honey','A narrow amber thread winds through the tea and dissolves.','honey ribbon','#dca544'),
      S('serve',1,'chamomile tea','Serve the fragrant tea','A single edible chamomile blossom rests near the surface.','flower blossom','#dfc060')
    ]);

  add('🥤 Smoothie','Smoothie','base','smoothie','tall',['#b050a0','#e29fc4','#f3d9e9'],
    ['mixed berries','yogurt','ice'],['berry pieces','berry vortex','yogurt ribbon','berry garnish'],
    'A berry vortex becomes thick lavender-pink purée, with white yogurt marbling.',null,[
      S('ice',0,'ice cubes','Chill the fruit mix','Ice and frozen berries wait in a simple blending jug, not the serving cup.','ice cubes','#e5e5f2'),
      S('blend',0,'mixed berries and yogurt','Blend the fruit','A thick purple-pink vortex folds fruit into creamy yogurt.','berry vortex','#ae4d97'),
      S('pour',.78,'berry purée','Pour the thick smoothie','A slow, opaque ribbon folds into itself as the tall glass fills.','berry swirl','#be64ab'),
      S('garnish',.95,'yogurt and berries','Marble the topping','A white yogurt ribbon curls through the thick surface; a berry lands beside it.','yogurt ribbon','#e7c7df'),
      S('serve',1,'berry smoothie','Serve the berry blend','The thick swirl holds its shape under a little berry garnish.','berry garnish','#b050a0')
    ]);

  add('🍋 Lemonade','Lemonade','base','juice','tall',['#d4d820','#a4c34a','#f8f8a0'],
    ['fresh lemons','sugar syrup','water','ice'],['lemon half','syrup swirl','ice cubes','lemon wheel'],
    'Pale lemon juice spirals through clear syrup and ice, ending with a floating lemon wheel.',null,[
      S('press',0,'lemon halves','Squeeze the lemons','Two bright citrus halves release pale juice.','lemon half','#e5df43'),
      S('mix',.20,'lemon juice and syrup','Sweeten the lemon','A clear sugar ribbon dissolves in the concentrated juice.','syrup swirl','#e1e48e'),
      S('ice',.36,'ice cubes','Add ice','Clear cubes splash through the soft yellow base.','ice cubes','#e5f4e9'),
      S('pour',.95,'cold water','Lengthen the lemonade','A sparkling clear stream brightens the pale yellow glass.','lemon ripple','#d9e594'),
      S('garnish',1,'lemon wheel','Serve with a lemon wheel','A thin lemon wheel turns upright along the glass rim.','lemon wheel','#d4d820')
    ]);

  // Grounded coffee-shop classics.
  add('espresso','Espresso','common','coffee','cup',['#1e0e07','#a96b2b','#d3a464'],
    ['ground coffee','hot water'],['coffee grounds','espresso crema','small demitasse'],
    'A short, densely dark demitasse shot finishes in a compact amber crema ring.','espresso',[
      S('warm',0,'hot water','Warm the demitasse','A little hot water warms the small cup and is tipped away.','steam curl'),
      S('grind',0,'fine ground coffee','Prepare fine coffee','Grounds gather into a small hand-brew basket.','coffee grounds','#644025'),
      S('brew',0,'coffee concentrate','Brew the dark concentrate','A dense coffee concentrate gathers before pouring.','coffee bloom','#30150c'),
      S('pour',.92,'coffee concentrate','Pour a short coffee','A narrow dark stream fills the compact demitasse.','espresso crema','#231007'),
      S('serve',1,'espresso-style coffee','Serve the short coffee','A small amber ring settles around the dark centre.','crema ring','#9a632d')
    ],V({
      1:S('grind',0,'fresh fine-ground coffee','Tamp the espresso basket','The fine grounds are levelled in the espresso basket.','coffee grounds','#684128'),
      2:S('brew',.82,'single-origin espresso','Pull a single shot','A syrupy espresso stream emerges from the machine into the small cup.','espresso crema','#32190d','espresso_machine'),
      3:S('art',.96,'golden crema','Let the crema settle','The dark coffee develops a delicate amber ring.','crema ring','#c4934f'),
      4:S('serve',1,'espresso','Serve the signature espresso','A thin golden crema ring frames the shot.','crema ring','#4d2813')
    },['single-origin espresso']),V({
      2:S('brew',.78,'dark ristretto','Pull a short ristretto','A short, rich extraction forms a dark shot with a thick tawny crema.','espresso crema','#261309','espresso_machine'),
      3:S('art',.96,'coffee oils and crema','Build striped crema','Dark and tawny bands of coffee oils open over the concentrated shot.','tiger striped crema','#b16a29'),
      4:S('serve',1,'ristretto','Serve with tiger crema','A fine tiger-striped crema remains over the short shot.','tiger striped crema','#3d1c0b')
    },['ristretto','natural crema']));

  add('americano','Americano','common','coffee','glass',['#3b281c','#89603a','#d8bb96'],
    ['hot water','dark coffee concentrate'],['clear water layer','dark coffee cloud','delicate ring'],
    'A clear hot-water layer changes from pale to dark as concentrated coffee blooms into it.','americano',[
      S('warm',0,'warm water','Warm the glass','Warm rinse water warms the clear serving glass.','steam curl','#e4d7bb'),
      S('pour',.52,'hot water','Add hot water first','A transparent water layer rises to the middle of the glass.','clear water layer','#dacbb0'),
      S('brew',.52,'coffee concentrate','Brew strong coffee','A separate small pot develops the dark coffee concentrate.','coffee grounds','#56301b'),
      S('layer',.95,'coffee concentrate','Add the dark concentrate','A dark coffee cloud unfurls through the clear hot water.','coffee cloud','#694427'),
      S('serve',1,'americano-style coffee','Serve the smooth brew','The cloud dissolves into a clean long coffee with little foam.','delicate ring','#3b281c')
    ],V({
      2:S('brew',.52,'double espresso','Pull a double espresso','The machine extracts a concentrated shot separate from the filled water glass.','espresso crema','#45230f','espresso_machine'),
      3:S('layer',.95,'double espresso','Pour espresso over water','Dark espresso spreads downward through the water in soft tendrils.','coffee cloud','#573626')
    },['hot water','double espresso']),V({
      2:S('grind',.52,'light-roast beans','Grind the fragrant light roast','Fine grounds gather while the hot water waits.','coffee grounds','#8d592d'),
      3:S('brew',.95,'light-roast espresso','Extract espresso directly over water','The espresso machine pulls an amber shot directly into the hot-water layer, sending ripples down through it.','coffee bloom','#805332','espresso_machine'),
      4:S('serve',1,'light-roast americano','Serve the long light roast','A clear amber-brown body remains with almost no foam.','clear coffee ring','#59402d')
    },['hot water','light-roast espresso']));

  add('flat_white','Flat White','common','coffee','cup',['#b08060','#8b5033','#fff6e7'],
    ['strong coffee','warm milk'],['short coffee base','close milk ribbon','flat white dot'],
    'A close-to-surface milk pour flattens into a shallow, ivory microfoam dot rather than a tall crown.','flatWhite',[
      S('warm',0,'hot water','Warm the flat-white cup','Warm the small wide cup before building a strong base.','steam curl'),
      S('pour',.40,'strong coffee','Pour the strong coffee','Dark coffee settles into the shallow cup.','coffee ring','#70402a'),
      S('pour',.76,'warm milk','Pour warm milk close','A narrow, pale ribbon folds into the strong coffee.','milk ribbon','#f6e6d0'),
      S('mix',.96,'coffee and milk','Blend to a flat surface','The pale ribbon fades into warm tan without a tall foam cap.','flat milk dot','#c49677'),
      S('serve',1,'flat white','Serve the flat white','A shallow white dot sits low over the coffee.','flat white dot','#f7ecdb')
    ],V({
      1:S('brew',.40,'double espresso','Pull the double espresso','The machine extracts a bold short espresso into the cup.','espresso crema','#6e3923','espresso_machine'),
      4:S('art',1,'warm milk','Leave a low ivory dot','A thin dot of soft milk foam marks the blended coffee.','flat white dot','#f9f0e5')
    },['double espresso','warm milk']),V({
      1:S('brew',.40,'double ristretto','Pull a short ristretto','A syrupy double shot stays low in the cup.','espresso crema','#58311d','espresso_machine'),
      2:S('foam',.40,'whole milk','Steam silky milk','A separate pitcher of warm milk spins beneath the wand; the coffee level stays still.','silky microfoam','#f7e8d4','steam_wand'),
      3:S('pour',.96,'steamed milk','Pour close to the surface','The silky stream blends and presents a shallow white cap.','flat milk dot','#e2c3a7'),
      4:S('art',1,'microfoam','Finish with a simple milk dot','A minimal ivory disc confirms the flat-white texture.','flat white dot','#fff6e7')
    },['double ristretto','steamed whole milk','microfoam']));

  add('hot_choc','Hot Chocolate','common','coffee','cup',['#542714','#a1633b','#fff1dd'],
    ['cocoa','hot water','whole milk'],['cocoa powder','chocolate ribbon','cream cap'],
    'Cocoa loosens into a glossy chocolate spiral, then a pale cream cap floats on top.','hotChocolate',[
      S('mix',.12,'sweet cocoa','Mix a cocoa paste','A dark spoonful of cocoa dissolves into a little hot water.','cocoa powder','#6b3e22'),
      S('pour',.44,'hot water','Loosen the cocoa','Hot water spreads a glossy chocolate swirl through the cup.','chocolate swirl','#8b4c2a'),
      S('mix',.76,'warm milk','Add warm milk','Creamy milk smooths the earthy cocoa into a rich brown body.','milk ripple','#d6b898'),
      S('foam',.95,'hand-whipped cream','Spoon a soft cream cap','A pale cap floats gently above the cocoa.','cream dollop','#f8eedb'),
      S('garnish',1,'cocoa dust','Dust with cocoa','Fine cocoa speckles the pale cream.','cocoa dust','#805033')
    ],V({
      0:S('mix',.12,'dark chocolate chips','Melt the chocolate','Chocolate pieces melt into a little warm milk until glossy.','chocolate pieces','#55311e'),
      1:S('foam',.12,'chocolate milk','Steam the chocolate milk','Chocolate milk warms in a separate pitcher beneath the wand.','silky chocolate swirl','#875136','steam_wand'),
      2:S('pour',.76,'steamed chocolate milk','Pour the rich chocolate','A glossy brown stream fills the warmed mug.','chocolate ribbon','#6c3720'),
      4:S('garnish',1,'cocoa dust','Finish with delicate cocoa foam','Fine dark cocoa dots crown the smooth foam.','cocoa dust','#9c5932')
    },['dark chocolate','whole milk','cocoa']),V({
      0:S('mix',.15,'dark cocoa and cream','Mix the dark cocoa','Cream folds into deeply coloured cocoa in a glossy paste.','dark chocolate swirl','#432316'),
      1:S('foam',.15,'chocolate cream','Steam until silky','A rich chocolate mixture warms and rotates smoothly in the separate pitcher.','silky chocolate swirl','#785138','steam_wand'),
      2:S('pour',.80,'steamed dark chocolate','Pour the glossy chocolate','A thick chocolate ribbon fills the mug.','chocolate ribbon','#5b2b17'),
      3:S('foam',.96,'cream','Build a delicate cap','A smooth pale cap rests gently over the dense chocolate.','cream dollop','#fff3e2'),
      4:S('garnish',1,'chocolate drizzle','Drizzle a fine chocolate spiral','A tiny dark spiral curls over the cream.','chocolate drizzle','#66351f')
    },['dark cocoa','whole milk','cream','chocolate drizzle']));

  // Milk, foam, pearls and layered espresso: each recipe has its own action
  // sequence; tier tools appear only in the matching earned preparation.
  add('matcha_latte','Matcha Latte','uncommon','tea','glass',['#57884c','#a6c58b','#d9ead0'],
    ['matcha powder','warm water','milk'],['matcha powder','milk ribbon','green cloud','green rosette'],
    'A two-tone glass joins concentrated matcha to a pale milk ribbon, unlike the starter tea bowl.','matchaLatte',[
      S('mix',0,'matcha powder','Sift the matcha','Fine jade powder collects in a small bowl.','matcha powder','#528240'),
      S('mix',.22,'warm water and matcha','Whisk a bright green base','Warm water opens the sifted matcha into a smooth concentrate.','green cloud','#4e803d'),
      S('foam',.22,'warm milk','Hand-froth the milk','A simple whisk forms soft foam in a separate pitcher.','milk bubbles','#eee5d1'),
      S('layer',.81,'warm milk','Pour the creamy ribbon','Pale milk threads down through the green base.','milk ribbon','#d8e5c7'),
      S('mix',.96,'matcha and milk','Mingle green and cream','A slow green cloud softens the layered boundary.','green swirl','#93b483'),
      S('serve',1,'matcha latte','Serve the creamy matcha','A soft jade surface settles under a thin green cap.','green leaf','#a8ca9f')
    ],V({
      2:S('foam',.22,'milk','Froth the separate milk','Milk whirls in a separate pitcher into fine, pillowy foam.','milk foam','#eee9da','frother'),
      4:S('foam',.96,'matcha milk foam','Float the milk cap','A pale, softly rippled foam cap gathers over the blended matcha.','green foam','#d9ead0'),
      5:S('serve',1,'matcha latte','Serve the frothed matcha','The airy cap sits above the green and cream layers.','green cloud','#a6c58b')
    },['matcha powder','warm water','frothed milk']),V({
      1:S('foam',.22,'ceremonial matcha','Whisk a jewel-green concentrate','A powered whisk aerates the sifted ceremonial tea in its bowl.','green bubbles','#5c9c47','frother'),
      2:S('foam',.22,'milk','Steam silky milk','A separate pitcher develops smooth microfoam under the steam wand.','milk spiral','#f1ecdb','steam_wand'),
      3:S('layer',.82,'steamed milk','Pour the silky ribbon','The pale stream drifts through the emerald matcha.','milk ribbon','#d7e7bc'),
      4:S('art',.98,'matcha microfoam','Draw a green rosette','Fine pale leaves fan over the jade surface.','green rosette','#dfefd3'),
      5:S('serve',1,'matcha latte','Present the jade rosette','The miniature leaf pattern stays at the top of the glass.','green rosette','#b8d9a7')
    },['ceremonial matcha','warm water','steamed milk','microfoam']));

  add('egg_coffee','Egg Coffee','uncommon','coffee','glass',['#341b0d','#d5a54a','#f3d270'],
    ['black coffee','sweet egg cream','condensed milk'],['black coffee layer','egg cream cloud','golden egg cap'],
    'A golden egg-cream cloud is whisked separately and spooned over dense black coffee.','eggCoffee',[
      S('warm',0,'hot water','Warm the Hanoi coffee glass','Rinse the small glass so the coffee and cream will stay warm.','steam curl'),
      S('brew',0,'strong coffee','Brew rich black coffee','The dark coffee concentrates in a simple hand-brew pot.','coffee bloom','#4b2915'),
      S('pour',.58,'black coffee','Pour the dark base','A deep black layer fills the glass to just above halfway.','black coffee layer','#351c0e'),
      S('foam',.58,'egg cream and condensed milk','Whisk the sweet egg cream','A separate bowl of sweet golden cream thickens and turns airy.','egg cream cloud','#f0cf6b'),
      S('layer',.96,'golden egg cream','Spoon cream over coffee','A thick golden cloud settles above the dark layer without sinking.','golden egg cap','#f3d270'),
      S('serve',1,'egg coffee','Serve the two-layer coffee','The airy golden cap stays distinct from the black coffee.','golden egg cap','#edc965')
    ],V({
      1:S('brew',0,'bold espresso','Pull a bold espresso','A concentrated dark shot is collected from the espresso machine.','crema ring','#56311b','espresso_machine'),
      2:S('pour',.58,'espresso','Pour the espresso base','Dark espresso forms the base below the cream.','black coffee layer','#3f220f')
    },['bold espresso','egg cream','condensed milk']),V({
      1:S('brew',0,'Robusta espresso','Pull a rich Robusta shot','The machine extracts a deep, concentrated coffee.','dark espresso crema','#4a2913','espresso_machine'),
      3:S('foam',.58,'egg cream, honey and condensed milk','Whip a billowing egg cloud','The frother whips the golden egg cream into fine airy folds in a separate bowl.','egg cream cloud','#f8d981','frother'),
      4:S('layer',.98,'golden egg cream','Crown and shape the egg cap','A generous golden cloud settles softly over the espresso.','golden whipped cream','#f2d179'),
      5:S('serve',1,'egg coffee','Serve the cloud-topped coffee','The cream holds gentle peaks over the espresso.','golden whipped cream','#f6d781')
    },['Robusta espresso','egg cream','condensed milk','honey']));

  add('boba','Brown Sugar Boba','uncommon','tea','tall',['#b88450','#66351b','#f0e0c0'],
    ['cooked tapioca pearls','brown sugar syrup','black tea','milk'],['brown sugar stripes','boba pearls','cream swirl'],
    'A brown-sugar stripe trails down the glass before dark pearls and layered milk tea pile around it.','brownSugarBoba',[
      S('pour',.08,'brown sugar syrup','Coat the glass','A thick brown ribbon traces the inside wall of the empty glass.','brown sugar stripes','#693916'),
      S('pearls',.22,'prepared boba pearls','Spoon in the pearls','Dark round pearls tumble into the syrup and settle in a pile.','boba pearls','#25150b'),
      S('steep',.22,'black tea','Prepare the tea','Tea colours the separate infusion pot amber.','black tea leaves','#a46c31'),
      S('pour',.69,'sweet black tea','Pour the tea over pearls','Amber tea flows around the glossy pearls and syrup stripes.','brown sugar stripe','#ac7646'),
      S('layer',.95,'milk','Add the creamy layer','A pale milk ribbon pushes through the brown sugar in soft streaks.','cream swirl','#f0e0c0'),
      S('serve',1,'brown sugar milk tea','Serve the layered boba','The caramel stripes remain against the glass above the dark pearl bed.','brown sugar stripes','#ba895b')
    ],V({
      1:S('pearls',.22,'warm tapioca pearls','Cook and scoop the pearls','Fresh cooked pearls slip neatly from the pearl cooker into the syrup.','boba pearls','#27160a','boba_cooker'),
      4:S('foam',.96,'milk tea foam','Froth the creamy topping','The frother aerates a creamy pitcher before the topping joins the tea.','milk foam','#f0e0c0','frother'),
      5:S('serve',1,'brown sugar boba','Serve the creamy pearl tea','A thin cap sits above the caramel stripes and dark round pearls.','boba pearls','#c89a65')
    },['brown sugar syrup','cooked tapioca pearls','black tea','frothed milk']),V({
      0:S('pour',.09,'caramelized brown sugar syrup','Paint the brown-sugar stripes','A measured syrup pour leaves thick amber lines down the glass.','brown sugar stripes','#592e10','syrup_shelf'),
      1:S('pearls',.24,'warm tapioca pearls','Cook and pile warm pearls','Glossy pearls collect against the caramelized syrup.','boba pearls','#27140a','boba_cooker'),
      2:S('ice',.36,'fresh ice','Add clear ice over the pearls','Ice drops into the glass without disturbing the dark pearl bed.','ice cubes','#def1ed','ice_bucket'),
      3:S('pour',.79,'steamed silky milk tea','Pour silky milk tea','Smooth milk tea streams around the ice and caramel stripes.','brown sugar bloom','#d6b78d','steam_wand'),
      4:S('foam',.98,'milk foam','Create the fine milk cap','A whipped cloud accompanies the creamy tea.','milk foam','#f3e5cf','frother'),
      5:S('serve',1,'brown sugar boba','Present the caramel bloom','Brown sugar blooms through the milky glass, keeping the pearl pile visible.','brown sugar stripes','#c4905e')
    },['caramelized brown sugar syrup','cooked boba pearls','ice','silky milk tea','milk foam']));

  add('caramel_mac','Caramel Macchiato','uncommon','coffee','glass',['#6c4026','#c18a48','#f4e8d6'],
    ['caramel syrup','warm milk','coffee concentrate','cream'],['amber caramel base','vanilla milk layer','coffee cascade','caramel lattice'],
    'Caramel syrup stays at the base while a dark coffee cascade drips through pale vanilla milk.','caramelMacchiato',[
      S('pour',.10,'caramel syrup','Set the caramel base','A little thick amber syrup coats the bottom of the clear glass.','amber caramel base','#a96628'),
      S('pour',.53,'warm milk','Add warm milk','A soft ivory layer sits directly over the caramel.','vanilla milk layer','#f1e4d0'),
      S('brew',.53,'coffee concentrate','Prepare the coffee','A dark concentrate collects separately before pouring.','coffee grounds','#4d2615'),
      S('layer',.88,'coffee concentrate','Pour coffee over the milk','Dark coffee falls into the milk in slow vertical tendrils.','coffee cascade','#66361c'),
      S('garnish',.98,'caramel drizzle','Drizzle the caramel','A fine amber lattice crosses the soft cream at the top.','caramel lattice','#ba7833'),
      S('serve',1,'caramel coffee','Serve the caramel drink','The layered cream and brown coffee remain visible through the glass.','caramel layer','#98704d')
    ],V({
      2:S('brew',.53,'espresso','Pull the espresso','The machine extracts a separate rich espresso for layering over milk.','espresso crema','#59321f','espresso_machine'),
      3:S('layer',.88,'espresso','Layer espresso into milk','Espresso trickles in distinct caramel-brown ribbons through the warm milk.','coffee cascade','#6a3e21'),
      4:S('foam',.98,'soft cream','Float the soft cream cap','A small cloud sits over the coffee and milk boundary.','cream cap','#f3e9da')
    },['caramel syrup','warm milk','espresso','cream cap']),V({
      0:S('pour',.11,'vanilla bean syrup','Measure the vanilla syrup','A measured golden vanilla ribbon coats the glass.','vanilla syrup','#cd9c53','syrup_shelf'),
      1:S('foam',.11,'whole milk','Steam silky milk','The separate milk pitcher spirals beneath the wand; only syrup is in the glass.','silky microfoam','#f4ebdc','steam_wand'),
      2:S('layer',.57,'steamed milk','Pour silky milk over vanilla','Pale milk sits above the vanilla syrup; the glass gains height.','vanilla milk layer','#f4e6d5'),
      3:S('brew',.88,'espresso','Pull espresso over the milk','The machine draws a dark shot which cascades across the pale milk.','coffee cascade','#61351b','espresso_machine'),
      4:S('art',.98,'caramel drizzle','Draw the caramel lattice','Fine amber lines cross the silky foam in a neat lattice.','caramel lattice','#b87931'),
      5:S('serve',1,'caramel macchiato','Present the layered macchiato','A delicate amber lattice sits over the vanilla-milk and espresso layers.','caramel lattice','#b28154')
    },['vanilla bean syrup','steamed milk','espresso','caramel drizzle']));

  // Latte retains its existing dedicated six-stage renderer. This profile is
  // included for catalogue completeness and shared ingredient/gear checks.
  add('latte','Latte','uncommon','coffee','cup',['#8a5c38','#c8a070','#fff6e9'],
    ['hand-brewed coffee','warm milk','hand-frothed foam'],['coffee crema','milk blend','latte heart'],
    'Existing LatteCraft sequence: separate coffee extraction, milk preparation, a near-surface pour, and tier-specific art.','latte',[
      S('warm',0,'hot water','Warm the cup','A warm glass preserves the temperature of the coffee.','steam curl'),
      S('brew',.40,'hand-brewed coffee','Hand-brew the coffee','Concentrated coffee is hand-brewed, then poured into the glass.','coffee ring','#8a5c38'),
      S('foam',.40,'warm milk','Froth milk by hand','Whisk warm milk in the separate pitcher.','milk bubbles','#fff6e9'),
      S('pour',.85,'warm frothed milk','Combine coffee and milk','A tilted pitcher folds warm milk into the coffee.','milk blend','#c8a070'),
      S('art',.98,'hand-frothed foam','Draw the heart','A close-to-surface pour shapes a soft heart.','latte heart','#f9efe0'),
      S('serve',1,'latte','Finish and serve','The hand-poured heart rests over the blended coffee.','latte heart','#c8a070')
    ],V({
      1:S('brew',.40,'double espresso','Pull the espresso','A double espresso drips through the portafilter.','espresso crema','#8a5c38','espresso_machine'),
      4:S('art',.98,'hand-frothed foam','Draw the tulip','The milk pour forms a small tiered tulip at the surface.','latte tulip','#fff6e9'),
      5:S('serve',1,'latte','Finish and serve','The hand-poured tulip settles over the blended espresso.','latte tulip','#c8a070')
    },['espresso','warm milk','hand-frothed foam']),V({
      2:S('foam',.40,'silky milk','Steam the milk','A steam wand develops fine microfoam in the separate steel pitcher.','silky microfoam','#fff6e9','steam_wand'),
      3:S('pour',.85,'steamed milk','Combine espresso and milk','Tilt the pitcher to pour the silky milk into espresso.','milk blend','#c8a070'),
      4:S('art',.98,'microfoam','Draw the rosetta','A near-surface pour builds the hand-poured rosetta.','latte rosetta','#fff6e9'),
      5:S('serve',1,'latte','Finish and serve','The rosetta settles into the finished latte.','latte rosetta','#c8a070')
    },['espresso','steamed milk','microfoam']));

  add('cappuccino','Cappuccino','uncommon','coffee','cup',['#57301c','#a6734d','#fff7ea'],
    ['strong coffee','warm milk','thick milk foam'],['coffee layer','foam pillow','cocoa speckles'],
    'A tall pillowy foam dome grows distinctly higher than flat-white or latte foam.','cappuccino',[
      S('warm',0,'hot water','Warm the cappuccino cup','Rinse the wide-mouthed cup for the foamy preparation.','steam curl'),
      S('pour',.35,'strong coffee','Pour the coffee base','A short dark coffee settles low at the bottom.','coffee ring','#57301c'),
      S('foam',.35,'warm milk','Hand-whisk thick foam','Milk is whisked in a separate jug into airy soft foam.','milk bubbles','#f7ebd6'),
      S('pour',.64,'warm milk','Pour the warm milk','Creamy milk builds a middle layer without filling the cup.','milk ribbon','#d8b28e'),
      S('foam',.96,'milk foam','Build the fluffy dome','A generous white pillow of foam rises above the coffee.','foam pillow','#fff7ea'),
      S('serve',1,'cappuccino','Serve the foam crown','A tall foam dome remains distinct above the tan coffee.','foam dome','#fff4e9')
    ],V({
      1:S('brew',.35,'espresso','Pull the espresso base','The machine extracts a bold shot into the cappuccino cup.','espresso crema','#4a2414','espresso_machine'),
      4:S('foam',.96,'hand-whipped milk foam','Crown with generous milk foam','Airy hand-whipped milk sits in a generous pillow over the espresso.','foam pillow','#fff7ea')
    },['espresso','warm milk','hand-frothed foam']),V({
      1:S('brew',.35,'bold espresso','Extract a bold espresso','A concentrated shot forms the bottom third.','espresso crema','#492715','espresso_machine'),
      2:S('foam',.35,'whole milk','Steam milk into airy foam','A steam wand spins whole milk into airy froth in a separate pitcher.','foam bubbles','#fef1df','steam_wand'),
      4:S('foam',.96,'thick foam','Shape a plush white dome','A generous fluffy layer forms on top, almost overflowing the cup.','foam dome','#fff7ea'),
      5:S('garnish',1,'cocoa','Dust the foam dome','Fine cocoa speckles the high white foam pillow.','cocoa speckles','#9b603e')
    },['espresso','steamed whole milk','thick foam','cocoa']));

  add('macchiato','Macchiato','uncommon','coffee','cup',['#20100a','#7e4725','#f4dfbd'],
    ['dark coffee','a spoonful of milk foam'],['espresso ring','single foam dollop','small ivory mark'],
    'A single small ivory milk-foam mark lands on the centre of a short dark coffee, leaving the rim bare.','macchiato',[
      S('warm',0,'hot water','Warm the small cup','A warm demitasse is prepared for a short coffee.','steam curl'),
      S('brew',0,'strong coffee','Prepare a dark concentrate','Dark coffee gathers in a simple pot.','coffee grounds','#452611'),
      S('pour',.86,'dark coffee','Pour the short coffee','A concentrated dark coffee fills the small cup.','espresso ring','#382014'),
      S('foam',.97,'a spoonful of milk foam','Mark with a little foam','One small milk-foam dollop lands at the centre, leaving the rim dark.','single foam dollop','#f4dfbd'),
      S('serve',1,'macchiato','Serve the coffee mark','The little ivory spot stays distinct against the dark surface.','small ivory mark','#f4dfbd')
    ],V({
      1:S('brew',.86,'double espresso','Pull a short double espresso','The machine draws a short, dark double shot.','espresso crema','#462817','espresso_machine'),
      2:S('art',.93,'coffee crema','Let the crema settle','The rim of crema settles before the small foam mark.','crema ring','#bc8851')
    },['double espresso','a spoonful of milk foam']),V({
      1:S('brew',.86,'single-origin ristretto','Pull a dense ristretto','A short concentrated extraction leaves a rich, dark centre.','espresso crema','#3e2112','espresso_machine'),
      2:S('foam',.86,'warm milk','Steam a spoonful of microfoam','The wand creates a small amount of silky dense microfoam in the separate pitcher.','silky microfoam','#f4e5cb','steam_wand'),
      3:S('art',.98,'microfoam','Place one ivory mark','A small dense microfoam circle marks the espresso.','single foam dollop','#fff1dc'),
      4:S('serve',1,'macchiato','Serve the marked ristretto','The single small mark stays visible against deep crema.','small ivory mark','#fff1dc')
    },['single-origin ristretto','silky microfoam']));

  // Cold, rare, and infused preparations: distinct external prep, sequential
  // layers, and physical finishes rather than a single recoloured liquid pour.
  add('ca_phe_sua_da','Vietnamese Coffee','rare','coffee','glass',['#4a2412','#cfaa63','#fce8b3'],
    ['dark-roast drip coffee','condensed milk','ice'],['condensed milk pool','phin drops','clear ice','coffee milk ribbons'],
    'A slow Vietnamese drip falls into a pale condensed-milk pool, then ice and dark coffee create long cream ribbons.','caPhedaSuaDa',[
      S('pour',.17,'condensed milk','Spoon condensed milk','A dense pale pool spreads across the base of the serving glass.','condensed milk pool','#efdbac'),
      S('grind',.17,'dark-roast coffee','Prepare the coffee filter','Dark ground coffee settles into a small manual drip filter.','coffee grounds','#4a2b17'),
      S('brew',.44,'dark Robusta coffee','Watch the slow coffee drip','Concentrated dark drops land slowly above the sweet milk.','phin drops','#3b1d0a'),
      S('ice',.57,'ice cubes','Add clear ice','Ice drops through the dark upper layer, keeping the pale base visible.','ice cubes','#dbeee7'),
      S('layer',.87,'filtered coffee','Finish the coffee layer','Coffee pours over the ice and presses up against the condensed milk.','coffee cascade','#502a15'),
      S('mix',.97,'coffee and condensed milk','Stir the creamy ribbons','Pale condensed milk threads upward in long sweet coffee swirls.','coffee milk ribbons','#b99150'),
      S('serve',1,'Vietnamese iced coffee','Serve cà phê sữa đá','The clear ice and lingering cream ribbons sit in the chilled glass.','ice and cream ribbons','#704321')
    ],V({
      1:S('grind',.17,'fine Robusta coffee','Prepare the espresso basket','Fresh dark grounds gather in a basket for the machine.','coffee grounds','#441f0c'),
      2:S('brew',.44,'Robusta espresso','Pull the espresso over milk','Dark espresso extracts over the condensed-milk pool.','espresso crema','#371709','espresso_machine'),
      4:S('layer',.87,'espresso and ice','Pour the dark espresso layer','Coffee settles around the ice above its pale base.','coffee cascade','#623318')
    },['Robusta espresso','condensed milk','ice']),V({
      2:S('brew',.44,'short Robusta espresso','Pull a rich coffee base','A short machine-extracted coffee base lands above the condensed milk.','espresso crema','#391a08','espresso_machine'),
      3:S('ice',.57,'crushed ice','Add snow-fine crushed ice','Fresh crushed crystals collect over the coffee base.','crushed ice','#ecf6ed','crushed_ice'),
      4:S('brew',.87,'slow-filtered dark coffee','Drip dark coffee through the filter','A precise manual filter pours slow dark drops over the crushed ice.','phin drops','#532810','pour_over'),
      5:S('mix',.98,'coffee and condensed milk','Swirl the sweet milk through coffee','Pale layers rise between the crushed crystals in fine cream ribbons.','coffee milk ribbons','#c2a266'),
      6:S('serve',1,'cà phê sữa đá','Present the chilled ripple','Crushed ice glitters above a dark coffee and condensed-milk gradient.','crushed ice and cream ribbons','#956539')
    },['Robusta espresso','slow-filtered coffee','condensed milk','crushed ice']));

  add('lavender_latte','Lavender Honey Latte','rare','coffee','cup',['#654475','#b294d4','#eee2f4'],
    ['lavender syrup','honey','strong coffee','warm milk'],['lavender sprig','amber honey thread','lilac milk','lavender blossoms'],
    'An amber honey thread dissolves beneath a lilac milk pour, capped with individual lavender buds.','lavenderHoneyLatte',[
      S('steep',0,'culinary lavender','Prepare lavender infusion','Small lavender buds steep in a separate infusion vessel.','lavender sprig','#ad87c4'),
      S('pour',.13,'lavender syrup and honey','Add floral sweetness','A translucent floral syrup and amber honey ribbon coat the cup.','honey ribbon','#c99539'),
      S('brew',.13,'strong coffee','Brew the coffee','Coffee develops separately while the lavender sweetness waits.','coffee bloom','#684128'),
      S('layer',.58,'coffee','Pour coffee over honey','Dark coffee dissolves the amber honey into the floral base.','honey swirl','#77504b'),
      S('pour',.89,'warm milk','Pour lilac milk','Pale milk folds into the lavender and coffee as a lavender-tinted spiral.','lilac milk','#bfa7d5'),
      S('garnish',.97,'culinary lavender buds','Scatter tiny blossoms','Small purple buds rest on the soft hand-frothed surface.','lavender blossoms','#9d76c3'),
      S('serve',1,'lavender honey latte','Serve the floral latte','The pale lilac cap holds its honey-warm glow beneath the blossoms.','lavender blossoms','#d4cae9')
    ],V({
      2:S('brew',.13,'double espresso','Pull a double espresso','A fresh double shot extracts separately through the machine.','espresso crema','#56321f','espresso_machine'),
      3:S('layer',.58,'double espresso','Layer espresso over honey','Amber honey loosens under the concentrated coffee.','honey swirl','#735044')
    },['lavender syrup','amber honey','double espresso','warm milk','lavender buds']),V({
      1:S('pour',.13,'lavender and wildflower honey syrup','Measure the floral syrup','The syrup shelf provides a precise ribbon of lavender sweetness and honey.','honey ribbon','#d5a254','syrup_shelf'),
      2:S('brew',.13,'espresso','Pull a fragrant espresso','A clean espresso shot collects while the syrup shines at the bottom.','espresso crema','#56321f','espresso_machine'),
      4:S('foam',.58,'whole milk','Steam silky lavender milk','A separate pitcher spins velvety milk under the wand.','lilac microfoam','#e7d8f0','steam_wand'),
      5:S('layer',.97,'steamed lavender milk','Pour the lilac ribbon','The silky lavender milk curls into the coffee in a soft spiral.','lilac milk spiral','#d5bdea'),
      6:S('garnish',1,'culinary lavender blossoms','Scatter a few purple blossoms','Tiny lavender flowers rest along one edge of the silky lilac foam.','lavender blossoms','#b393d0')
    },['lavender syrup','wildflower honey','espresso','steamed milk','lavender blossoms']));

  add('dalgona','Dalgona Coffee','rare','coffee','tall',['#f8f4ee','#b16d39','#d4922a'],
    ['instant coffee','sugar','warm water','cold milk','ice'],['cold milk layer','coffee whisk spiral','caramel peaks'],
    'Whip coffee into a dense caramel cloud in a separate bowl, then sculpt a contrasting peak above white chilled milk.','dalgonaCoffee',[
      S('ice',.13,'ice cubes','Chill the tall glass','Clear ice falls into the empty glass.','ice cubes','#e1f0ee'),
      S('pour',.65,'cold milk','Pour the chilled milk','White milk pools between the ice cubes, leaving space for the topping.','cold milk layer','#f8f4ee'),
      S('mix',.65,'instant coffee, sugar and warm water','Mix the coffee paste','A small separate bowl holds a thick brown paste.','coffee paste','#98602f'),
      S('foam',.65,'sweet coffee paste','Hand-whip the coffee','Circular whisking gradually changes the paste into an airy caramel cream.','coffee whisk spiral','#c38a52'),
      S('layer',.91,'whipped coffee','Spoon the coffee cloud','Thick caramel coffee sits above the chilled ivory milk.','caramel peaks','#c88d52'),
      S('art',.98,'whipped coffee','Shape a soft peak','A spoon shapes a gently pointed peak in the airy topping.','caramel peaks','#d4922a'),
      S('serve',1,'dalgona coffee','Serve the two-tone dalgona','The caramel crown remains above the bright milk layer.','coffee cloud','#c88743')
    ],V({
      3:S('foam',.65,'sweet coffee paste','Froth into airy coffee','A frother folds tiny bubbles into the separate brown coffee paste.','coffee whisk spiral','#c99152','frother'),
      5:S('art',.98,'whipped coffee','Swirl the coffee cloud','Smooth whipped coffee is sculpted into a broad caramel curl.','caramel swirl','#d4922a')
    },['instant coffee','sugar','hot water','chilled milk','whipped coffee']),V({
      0:S('ice',.13,'clear ice cubes','Fill with crystal ice','Clear cubes tumble from the ice bucket into the glass.','ice cubes','#edf7f4','ice_bucket'),
      3:S('foam',.65,'glossy whipped coffee','Whip coffee into glossy cream','The frother turns the dense brown paste into a smooth caramel cloud.','coffee whisk spiral','#d39a61','frother'),
      4:S('layer',.93,'glossy coffee cream','Place the glossy cream','The cream folds into a luxurious cap over the ice and white milk.','caramel peaks','#c78a53'),
      5:S('art',.99,'whipped coffee','Sculpt two soft peaks','Two small caramel peaks hold their shape at the top.','caramel peaks','#e0a45e'),
      6:S('serve',1,'dalgona coffee','Present the sculpted dalgona','The glossy coffee peaks contrast with the ice and bright milk.','caramel peaks','#cc915b')
    },['instant coffee','sugar','hot water','cold milk','clear ice','glossy whipped coffee']));

  add('iced_matcha','Iced Matcha','rare','tea','tall',['#4f8a46','#b4d39c','#f5f0e8'],
    ['matcha powder','cool water','oat milk','ice'],['clear ice','white oat base','jade matcha clouds'],
    'A concentrated emerald matcha stream drifts downward through white oat milk between large ice cubes.','icedMatcha',[
      S('mix',0,'matcha powder and cool water','Whisk a green concentrate','Fine matcha disperses in a separate bowl of cool water.','green powder','#4e843e'),
      S('ice',.17,'ice cubes','Fill with ice','Clear cubes tumble into the tall glass.','ice cubes','#edf6ee'),
      S('pour',.59,'chilled oat milk','Pour cold oat milk','A pale oat milk base climbs around the large clear cubes.','white oat base','#f5f0e8'),
      S('mix',.59,'whisked matcha','Smooth the green tea','The separate jade concentrate is whisked until no dry powder remains.','green whisk spiral','#5a974e'),
      S('layer',.94,'jade matcha','Pour the jade cloud','Vivid green matcha cascades down through the ivory milk and ice.','jade matcha clouds','#5b9748'),
      S('serve',1,'iced matcha','Serve the green layers','Soft jade clouds hover among the pale milk and clear ice.','jade matcha clouds','#7fab68')
    ],V({
      2:S('pour',.59,'chilled oat milk','Dispense the chilled oat base','The oat milk dispenser fills the glass with a creamy pale layer.','white oat base','#f3eee2','oat_dispenser'),
      4:S('layer',.94,'whisked matcha','Layer matcha over oat milk','Whisked green tea falls in curved ribbons through the oat base.','jade matcha clouds','#4c8d3b')
    },['matcha powder','cool water','chilled oat milk','ice']),V({
      1:S('ice',.20,'clear ice cubes','Scoop crystal-clear ice','Ice from the bucket forms a bright bed in the tall glass.','ice cubes','#ecf7ed','ice_bucket'),
      2:S('pour',.59,'rich oat milk','Dispense the rich oat milk','The cold creamy oat layer rises around the clear cubes.','white oat base','#f8f3e9','oat_dispenser'),
      3:S('mix',.59,'stone-ground matcha','Whisk stone-ground matcha','A bright green concentrate smooths in the separate bowl.','green whisk spiral','#649e3f'),
      4:S('layer',.94,'stone-ground matcha','Pour the floating green cloud','The slowly poured concentrate produces cloudy jade strands through the creamy base.','jade matcha clouds','#5b9b46'),
      5:S('serve',1,'iced matcha','Present the drifting matcha','The cloud keeps its layered green and white colour between pristine cubes.','jade matcha clouds','#90b977')
    },['stone-ground matcha','cool water','rich oat milk','clear ice']));
  // Four distinctive café desserts and coffee variants; equipment IDs follow
  // the original recipe tiers exactly.
  add('mocha','Mocha','rare','coffee','mug',['#543020','#9c6540','#f5e5ca'],
    ['cocoa','strong hand-brewed coffee','warm milk','chocolate drizzle'],['thick chocolate paste','milk ribbon','chocolate spiral'],
    'A spoon folds thick cocoa paste into the deep coffee; milk creates a contrasting ribbon before a zigzag chocolate finish.','mocha',[
      S('warm',0,'hot water','Warm the mocha mug','A little warm water rinses the generous ceramic mug.','steam curl','#e0ceb0'),
      S('mix',.16,'cocoa','Make a chocolate paste','Dark cocoa and a splash of hot water become a glossy paste.','chocolate swirl','#502a1b'),
      S('brew',.16,'coffee concentrate','Brew a dark coffee','A hand-brewed coffee gathers separately while chocolate rests in the mug.','coffee grounds','#3d2015'),
      S('pour',.54,'strong coffee','Pour over the cocoa','The dark stream loosens the paste into rich mocha.','chocolate ripple','#633821'),
      S('mix',.82,'warm milk','Fold a milk ribbon through','Pale milk coils through the chocolate, leaving a warm brown body.','milk ribbon','#b58160'),
      S('garnish',.96,'chocolate drizzle','Drizzle chocolate on top','Fine chocolate zigzags streak the soft milk surface.','chocolate spiral','#674025'),
      S('serve',1,'mocha','Serve the chocolate mocha','The glossy chocolate finish remains visible on a creamy coffee.','chocolate drizzle','#805538')
    ],V({
      2:S('brew',.16,'espresso','Pull an espresso','The owned espresso machine produces a concentrated shot while cocoa rests.','espresso crema','#432215','espresso_machine'),
      3:S('pour',.56,'espresso','Pour the espresso onto chocolate','The shot blends with the dark cocoa paste.','chocolate ripple','#653721')
    },['cocoa','espresso','warm milk','chocolate drizzle']),V({
      1:S('mix',.16,'dark chocolate syrup','Measure dark chocolate syrup','Rich chocolate is measured into the mug from the owned syrup shelf.','chocolate ribbon','#492719','syrup_shelf'),
      2:S('brew',.16,'double espresso','Pull the double espresso','The machine extracts a bold shot to balance the chocolate.','espresso crema','#402414','espresso_machine'),
      4:S('foam',.56,'milk','Steam silky milk separately','A steam wand spins milk into a silky texture without raising the coffee level.','silky microfoam','#f4e4c9','steam_wand'),
      5:S('pour',.96,'steamed milk','Pour a silk ribbon over the chocolate','Warm steamed milk folds through the strong mocha.','milk ribbon','#d6ad8b'),
      6:S('art',1,'chocolate sauce','Finish with a chocolate spiral','A fine chocolate line traces a spiral over the milk surface.','chocolate spiral','#725039')
    },['dark chocolate syrup','double espresso','steamed milk','chocolate sauce']));

  add('irish_coffee','Irish Coffee','rare','coffee','flute',['#55321e','#bc7f47','#fff1d9'],
    ['hot strong coffee','Irish whiskey','brown sugar','hand-whipped cream'],['amber whiskey layer','dark coffee body','floating cream cap'],
    'Amber syrup and coffee combine in a stemmed glass; a spoon gently floats a cool cream layer above the warm dark drink.','irishCoffee',[
      S('warm',0,'hot water','Warm the stemmed glass','A rinse prepares the glass for warm coffee.','steam curl','#d5c0a4'),
      S('pour',.17,'Irish whiskey','Add the amber whiskey','The small amber layer settles low in the glass.','amber layer','#b27c48'),
      S('brew',.17,'strong coffee','Brew the hot coffee','A manual pot develops a warm dark coffee concentrate.','coffee grounds','#4b2b1b'),
      S('pour',.72,'hot coffee','Pour over the amber layer','Dark coffee flows down and forms the main body.','coffee layer','#62402a'),
      S('mix',.78,'brown sugar','Dissolve the brown sugar','A gentle spoon stir dissolves the warm syrup.','brown sugar swirl','#765133'),
      S('foam',.78,'cream','Whisk the cream separately','Cool cream is whisked softly in a small bowl, not mixed into the coffee.','cream bubbles','#fff1db'),
      S('layer',1,'hand-whipped cream','Float a white cream cap','Cream slides above the dark coffee and stays in a clean separate layer.','floating cream cap','#fff1d9')
    ],V({
      2:S('brew',.17,'pour-over coffee','Set the filter and brew','The owned pour-over brewer drips hot coffee through a paper filter.','coffee bloom','#4c2c1a','pour_over'),
      3:S('pour',.72,'filtered coffee','Pour the filtered coffee','Clear hot coffee flows into the amber whiskey base.','coffee layer','#614029')
    },['pour-over coffee','Irish whiskey','brown sugar','hand-whipped cream']),V({
      2:S('brew',.17,'fresh pour-over coffee','Brew a fragrant filter coffee','The owned pour-over cone slowly drips fragrant coffee.','coffee bloom','#56341f','pour_over'),
      5:S('foam',.78,'cool cream','Froth the cold cream','The owned frother whips a soft floating cream cap in a separate bowl.','soft cream bubbles','#fff3dd','frother'),
      6:S('layer',1,'frothy cream','Float the delicate cream','A white cap settles over the stemmed glass with no mixing.','floating cream cap','#fff5e3')
    },['fresh pour-over coffee','Irish whiskey','brown sugar','frothed cream']));

  add('vienna_coffee','Vienna Coffee','rare','coffee','cup',['#4b2b1c','#ad774f','#fff3df'],
    ['strong hand-brewed coffee','cream','cocoa dust'],['thick dark coffee','soft cream rosette','cocoa speckles'],
    'A rich coffee cup is crowned with a generous rosette of whipped cream and a fine cocoa dust, rather than a mixed milk drink.','viennaCoffee',[
      S('grind',0,'dark roast','Prepare the dark roast','Coffee grounds collect in the simple hand-brew pot.','coffee grounds','#593522'),
      S('brew',0,'coffee concentrate','Brew the concentrated coffee','The dark concentrate develops slowly away from the serving cup.','coffee bloom','#3a2117'),
      S('pour',.75,'strong coffee','Pour the strong coffee','A generous dark base fills the wide cup.','dark coffee ring','#4c2e20'),
      S('foam',.75,'cream','Hand-whip the cream','A separate bowl holds the thick soft cream as it is whisked.','whipped cream swirl','#fff1d9'),
      S('layer',.92,'whipped cream','Spoon a cream rosette','The pale whipped cream forms an elegant crown on the dark base.','cream rosette','#fff4e1'),
      S('garnish',1,'cocoa dust','Dust the cream with cocoa','Tiny cocoa particles settle over the pale cream rosette.','cocoa speckles','#754b33')
    ],V({
      1:S('brew',0,'pour-over coffee','Brew the filter coffee','The owned pour-over set draws concentrated coffee through a filter.','coffee bloom','#4a2a1a','pour_over'),
      2:S('pour',.75,'filtered coffee','Pour the rich filtered coffee','A clean dark coffee fills the cup below the cream.','coffee ring','#4b2e1e')
    },['pour-over coffee','whipped cream','cocoa dust']),V({
      1:S('brew',0,'dark pour-over coffee','Brew a concentrated filter coffee','The owned pour-over cone develops a rich coffee for the cream.','coffee bloom','#402719','pour_over'),
      3:S('foam',.75,'cream','Froth a delicate cream rosette','The owned frother whips the cream in its separate bowl.','cream rosette','#fff4df','frother'),
      4:S('layer',.94,'soft frothed cream','Crown the coffee with a rosette','Fluffy pale cream gathers above the dark body.','cream crown','#fff7e9'),
      5:S('garnish',1,'fine cocoa','Finish with a cocoa veil','A delicate cocoa dust settles across the cream.','cocoa veil','#815235')
    },['dark pour-over coffee','frothed cream','fine cocoa']));

  add('affogato','Affogato','epic','dessert','bowl',['#a17652','#5f3922','#fff0d6'],
    ['vanilla gelato','hot hand-brewed coffee','cocoa'],['round gelato scoop','hot espresso ribbon','melting cream pool'],
    'A pale rounded scoop meets a short hot coffee pour in a dessert bowl, creating an ivory melting center and dark coffee pool.','affogato',[
      S('ice',0,'chilled dessert bowl','Chill the dessert bowl','A chilled bowl prepares a cold surface before the gelato arrives.','cold bowl','#d8e4e4'),
      S('layer',.20,'vanilla gelato','Set a vanilla gelato scoop','A pale rounded scoop sits alone in the dessert bowl.','gelato scoop','#fff0d6'),
      S('brew',.20,'coffee concentrate','Brew the hot coffee separately','A small pot heats the short coffee without touching the cold gelato.','coffee grounds','#4e2b1c'),
      S('pour',.49,'hot coffee','Drown the gelato with coffee','A dark hot ribbon cascades into the bowl around the pale scoop.','espresso ribbon','#57321f'),
      S('mix',.70,'melting gelato','Let the gelato melt','Warm coffee softly folds into the cream at the edge of the scoop.','melting cream pool','#c29d77'),
      S('garnish',.94,'cocoa','Scatter a little cocoa','Tiny cocoa flecks contrast the pale rounded gelato.','cocoa dust','#805337'),
      S('serve',1,'affogato','Serve the contrasting dessert','A pale ice-cream dome remains above the dark coffee pool.','gelato scoop','#fff0d6')
    ],V({
      2:S('brew',.20,'fresh espresso','Pull a short espresso','The owned espresso machine extracts a hot concentrated shot.','espresso crema','#492715','espresso_machine'),
      3:S('pour',.49,'espresso','Pour the hot espresso on gelato','A short dark espresso ribbon falls around the cold scoop.','espresso ribbon','#4c2b17')
    },['vanilla gelato','espresso','cocoa']),V({
      0:S('ice',0,'ice-chilled bowl','Chill the bowl with ice','The owned ice bucket keeps the dessert bowl cold; the ice stays outside the served dish.','cold bowl','#d8e4e4','ice_bucket'),
      2:S('brew',.20,'hot ristretto','Extract a hot ristretto','The owned espresso machine pulls a short hot shot with rich crema.','espresso crema','#432513','espresso_machine'),
      3:S('pour',.55,'ristretto','Pour the ristretto around the scoop','The concentrated ribbon creates a dark halo around the gelato.','espresso ribbon','#55301a'),
      4:S('mix',.70,'melting gelato','Create a marbled coffee-cream edge','Only the scoop margin melts into the warm coffee.','melting cream pool','#d4ad83'),
      5:S('garnish',.94,'cocoa curls','Finish with fine cocoa curls','A few chocolate curls sit on the pale scoop above the coffee.','cocoa curls','#70462c')
    },['vanilla gelato','ristretto','cocoa curls']));

  add('rose_gold','Rose Gold Latte','epic','coffee','cup',['#9a3858','#e8a878','#ffd0a0'],
    ['rose petals','lychee syrup','coffee','milk','rose cream'],['rose petals','peach ribbon','rose rosette'],
    'Translucent rose syrup arcs through a peach milk layer, then petals fan over a soft rose rosette.','roseGoldLatte',[
    S('steep',0,'rose petals','Infuse rose petals','Petals release a gentle floral tint in a separate infusion.','rose petals','#d36791'),
    S('brew',0,'coffee','Brew a soft coffee base','Coffee extracts in a separate vessel.','coffee stream','#573132'),
    S('pour',.20,'lychee rose syrup','Pour the floral syrup','A translucent blush pool settles into the warm cup.','rose ribbon','#d36791'),
    S('layer',.58,'milk','Build a peach milk layer','Milk softens the rose base into a pale peach stripe.','peach ribbon','#ffe2ce'),
    S('layer',.84,'coffee','Fold in the coffee','A rose-brown coffee stripe settles over the milk.','coffee stripe','#9a3858'),
    S('foam',.96,'rose cream','Create a rose rosette','Silky rose cream fans outward in soft overlapping petals.','rose rosette','#ffd0a0'),
    S('garnish',1,'rose petals','Scatter the petals','A small petal fan finishes the rose gold cup.','rose flower','#e8a878')
    ],V({
      0:S('press',0,'rose petals','Press the fragrant petals','The petal press releases a concentrated rose infusion.','rose petals','#d36791','petal_press'),
      1:S('brew',0,'espresso','Extract the espresso','The espresso machine gives a full-bodied floral base.','espresso stream','#573132','espresso_machine')
    }),V({
      6:S('garnish',1,'edible gold flakes','Crown the rose rosette','Gold flakes nestle among the petal fan.','gold flakes and rose flower','#e8a878','gold_flake')
    },['rose petals','lychee syrup','espresso','milk','rose cream','edible gold flakes']));

  add('galaxy_brew','Galaxy Cold Brew','epic','coffee','tall',['#1a0840','#3020a0','#a078f0'],
    ['cold coffee','butterfly pea tea','tonic','ice','violet cream'],['indigo nebula','ice cubes','stardust'],
    'Blue infusion swirls into dark cold brew in nebula-like plumes; violet cream creates a tiny star field.','galaxyColdBrew',[
    S('brew',0,'cold coffee','Draw the cold coffee','Dark coffee slowly collects in a separate vessel.','coffee drips','#1a0840'),
    S('steep',0,'butterfly pea tea','Steep a blue infusion','The botanical infusion turns intensely indigo.','blue infusion','#3020a0'),
    S('ice',.16,'ice cubes','Chill the galaxy glass','Ice creates luminous corners inside the glass.','ice cubes','#e1ebff'),
    S('pour',.43,'tonic','Pour the clear tonic','Clear tonic surrounds the ice bed.','tonic bubbles','#b9d4fa'),
    S('layer',.70,'blue tea','Build the indigo nebula','The bright infusion falls into blue cloud ribbons.','indigo nebula','#4b37be'),
    S('layer',.94,'cold coffee','Swirl in dark coffee','Dark coffee veils the cloud and leaves a luminous lower edge.','violet nebula','#1a0840'),
    S('garnish',1,'violet cream','Scatter a violet star field','Soft violet cream flecks drift over the surface.','stardust','#a078f0')
    ],V({
      0:S('brew',0,'cold coffee','Draw slow tower cold brew','The cold brew tower releases measured dark droplets.','coffee drips','#1a0840','cold_brew_tower')
    }),V({
      2:S('ice',.16,'crystal ice','Scoop crystal-clear ice','Clear cubes from the bucket hold bright nebula reflections.','ice cubes','#e1ebff','ice_bucket')
    },['tower cold coffee','butterfly pea tea','tonic','crystal ice','violet cream']));

  add('midnight_esp','Midnight Espresso','epic','coffee','glass',['#040208','#282038','#503c78'],
    ['dark roast coffee','water','dark crema','citrus peel'],['dark crema ring','citrus crescent','purple ripple'],
    'A near-black concentrated coffee pool receives a dark-violet crema ring and a thin citrus crescent.','midnightEspresso',[
    S('grind',0,'dark roast','Grind the midnight roast','The deep roast is ground fine in preparation for extraction.','dark grounds','#23172d'),
    S('brew',0,'dark roast coffee','Extract the midnight base','Concentrated coffee drips into a separate vessel.','dark coffee drips','#040208'),
    S('warm',0,'serving glass','Temper the little glass','The serving glass is prepared for a slow dark pour.','steam curl','#282038'),
    S('pour',.75,'concentrated coffee','Pour the midnight','The coffee forms a dense almost-black pool.','dark purple ripple','#040208'),
    S('foam',.94,'dark crema','Set a dark crema ring','A fine violet-tinted crema circles the edge.','dark crema ring','#503c78'),
    S('garnish',1,'citrus peel','Finish with a crescent','A thin fragrant citrus crescent contrasts the midnight surface.','citrus crescent','#ddb364')
    ],V({
      1:S('brew',0,'espresso','Pull a midnight espresso','The espresso machine extracts a deep concentrated shot.','espresso drips','#040208','espresso_machine')
    }),V({
      2:S('ice',.12,'crystal ice','Set one clear ice piece','A single clear cube cools the high-contrast glass.','ice cube','#dbe5fa','ice_bucket')
    },['dark roast espresso','crystal ice','dark crema','citrus peel']));

  add('cherry_blossom','Cherry Blossom Latte','epic','tea','cup',['#b96d8d','#fce5e7','#ffdcef'],
    ['sakura syrup','cherry blossoms','coffee','milk','blossom cream'],['cherry blossom','pink clouds','petal cap'],
    'Sakura syrup and a milk cloud support pale coffee; a five-petal blossom blooms on the foam.','cherryBlossomLatte',[
    S('steep',0,'cherry blossoms','Infuse the blossoms','Delicate petals colour a fragrant infusion.','cherry blossom','#eeb8cc'),
    S('brew',0,'coffee','Brew the coffee','A gentle coffee base extracts separately.','coffee drips','#774454'),
    S('pour',.19,'sakura syrup','Set a sakura pool','Pale pink syrup forms the first translucent layer.','pink ribbon','#ef9abf'),
    S('layer',.60,'milk','Build the blossom milk','Milk lifts the syrup into bright pink clouds.','pink milk clouds','#ffe9e8'),
    S('layer',.84,'coffee','Float the coffee','A light coffee layer rests over the blossom milk.','coffee stripe','#b96d8d'),
    S('foam',.96,'blossom cream','Lay a soft petal cap','Cream settles into a pale blossom cap.','petal foam','#ffdcef'),
    S('art',1,'cherry blossom petals','Paint a five-petal bloom','Five overlapping petals open on the soft foam.','cherry blossom flower','#fce5e7')
    ],V({
      0:S('press',0,'cherry blossoms','Press the fragrant blossoms','A petal press extracts a richer sakura infusion.','cherry blossom','#eeb8cc','petal_press'),
      1:S('brew',0,'espresso','Pull a blossom espresso','Espresso supplies the fragrant coffee layer.','espresso drips','#774454','espresso_machine')
    }),V({
      5:S('foam',.96,'silky milk','Steam a silky petal cap','A steam wand creates fine microfoam for the flower.','petal foam','#ffdcef','steam_wand')
    },['sakura syrup','pressed cherry blossoms','espresso','steamed milk','blossom cream']));
  // Legendary rituals: each has its own finishing artwork and a deliberate
  // sequence of eight actions. Premium gear matches the production manifest;
  // each House path uses only hand tools.
  add('barista_secret',"Barista's Secret Brew",'legendary','coffee','glass',['#042f2e','#0f766e','#ccfbf1'],
    ['Geisha coffee','cool water','mint oil','teal house infusion','light froth'],
    ['mint leaf','teal infusion','secret sigil','luminous cloud'],
    'A hidden teal infusion unfurls from a dark coffee base before a geometric café sigil appears in the froth.',
    'baristasSecretBrew',[
      S('grind',0,'secret coffee blend','Choose the secret blend','Crush the fragrant beans by hand; the exact blend remains a café secret.','coffee grounds','#3f2b20'),
      S('brew',0,'hand-brewed coffee','Draw a delicate coffee base','Coffee darkens in the small pot before the first pour.','coffee bloom','#102c25'),
      S('pour',.38,'dark coffee','Pour the dark base','A dark, jade-tinged coffee stream settles into the glass.','teal base','#183f37'),
      S('steep',.38,'mint and teal infusion','Steep the hidden infusion','Mint leaves steep separately to produce a bright turquoise infusion.','mint leaves','#21a594'),
      S('layer',.76,'teal house infusion','Layer the luminous secret','A pale teal ribbon threads downward into the deep-green coffee.','teal infusion','#179e90'),
      S('foam',.91,'light hand-whisked froth','Whisk a secret cloud','Fine pale green froth gathers just above the luminous liquid.','luminous cloud','#a3e7da'),
      S('art',.96,'mint oil','Draw the café sigil','A circular sigil with crossing lines emerges in the froth as mint oil settles.','secret sigil','#49d9c5'),
      S('serve',1,'secret brew','Present the house secret','The dark-to-teal layers hold beneath the completed secret sigil.','secret sigil','#0f766e')
    ],V({
      0:S('grind',0,'Geisha coffee','Grind fragrant Geisha coffee','Aromatic specialty beans are hand-ground for the delicate brew.','Geisha grounds','#48352c'),
      5:S('foam',.91,'steamed teal froth','Steam the mint cloud','The steam wand creates a cloud of fine mint-green microfoam.','luminous cloud','#b7f2dc','steam_wand'),
      7:S('serve',1,'Geisha secret brew','Present the signature secret','A pale sigil crowns the dark Geisha and teal infusion.','secret sigil','#0f766e')
    },['Geisha coffee','cool water','mint oil','teal infusion','steamed mint froth']),V({
      1:S('brew',0,'Geisha coffee','Draw coffee through the glass siphon','The siphon draws delicate coffee through its cloth filter and collects the luminous brew.','luminous siphon','#134e46','siphon'),
      3:S('steep',.38,'mint and concentrated teal infusion','Concentrate the hidden infusion','Mint steeps separately into an intense green-blue infusion.','mint leaf','#22bca5'),
      4:S('layer',.76,'siphon coffee and teal infusion','Reveal the glowing inner layer','Turquoise ribbons curl together with the siphon coffee.','neon teal ribbon','#2dd4bf'),
      5:S('foam',.91,'steamed microfoam','Raise a cloud of velvet foam','The steam wand crowns the liquid with a pale and unusually fine cloud.','luminous cloud','#ccfbf1','steam_wand'),
      7:S('serve',1,'siphon secret brew','Present the master secret','A distinct geometric teal seal remains above the luminous coffee.','secret sigil','#0f766e')
    },['siphon Geisha coffee','cool water','mint oil','concentrated teal infusion','steamed microfoam']));

  add('golden_hour','Golden Hour Latte','legendary','coffee','mug',['#451a03','#e6a337','#fbe2a0'],
    ['amber honey','vanilla syrup','hand-brewed blonde coffee','warm milk'],
    ['honey ribbon','sunset layers','sun disc','golden horizon'],
    'An amber honey base becomes layered golden milk, then a setting sun and horizon lines appear on its surface.',
    'goldenHourLatte',[
      S('warm',0,'warm water','Warm the sunset mug','Rinse the broad ceramic mug, warming it for a gentle amber drink.','warm steam','#edc686'),
      S('mix',.12,'amber honey','Stir an amber honey base','A thick honey ribbon is stirred into a small pool at the bottom.','honey ribbon','#bf791d'),
      S('brew',.12,'blonde coffee','Brew the golden coffee','A delicate light roast is brewed in a hand pot.','blonde coffee','#74451e'),
      S('pour',.48,'warm milk','Pour warm milk into honey','Golden honey diffuses upward through a pale milk base.','amber gradient','#f3ce78'),
      S('layer',.8,'blonde coffee','Layer the blonde coffee','The coffee stream forms a deeper, dappled band below the bright milk.','sunset layers','#a75c20'),
      S('mix',.91,'vanilla syrup','Mingle the amber tones','Vanilla softens the colours into a warm late-afternoon gradient.','sunset layers','#d69d45'),
      S('art',.97,'golden honey','Draw a setting sun','A sunshine disc and fine horizon lines form on the golden surface.','sun disc','#f6cf66'),
      S('serve',1,'golden milk latte','Present the sunset','The latte holds the shape of a radiant sun against amber horizons.','golden horizon','#ce8b34')
    ],V({
      1:S('mix',.12,'golden honey syrup','Measure golden honey syrup','The syrup shelf dispenses a measured ribbon of honey into the warm mug.','honey ribbon','#ca8725','syrup_shelf'),
      2:S('brew',.12,'blonde espresso','Extract a blonde espresso','A pale golden crema appears under the espresso machine.','blonde espresso','#b66d29','espresso_machine'),
      4:S('layer',.8,'blonde espresso','Layer the blonde espresso','A fine espresso stream settles below the brighter honey-milk layer.','sunset layers','#a75c20')
    },['golden honey syrup','blonde espresso','warm milk','vanilla syrup']),V({
      1:S('mix',.12,'amber honey reduction and vanilla bean syrup','Measure honey and vanilla reduction','The syrup shelf releases a rich measured amber ribbon.','honey ribbon','#d89422','syrup_shelf'),
      2:S('brew',.12,'rich blonde espresso','Pull a rich blonde espresso','The machine adds a brilliant golden crema to the timed extraction.','golden crema','#d28b34','espresso_machine'),
      6:S('garnish',.97,'edible gold flakes','Gild the sunset horizon','A few edible gold flakes float down from the jar and settle along the sun disc.','gold flakes','#f4c74a','gold_flake'),
      7:S('serve',1,'gold flake latte','Present the radiant sunset','A gilded sun disc crowns the layered amber latte.','golden horizon','#d69d45')
    },['amber honey reduction','vanilla bean syrup','blonde espresso','golden milk','edible gold flakes']));

  add('aurora_brew','Aurora Brew','legendary','coffee','tall',['#1e1b4b','#79cbd2','#d0f0ec'],
    ['cool water','hand-steeped cold brew','blue spirulina','teal infusion','purple infusion','ice'],
    ['clear ice','blue spirulina cloud','teal ribbon','violet aurora'],
    'Separate blue, jade and violet infusions cascade across a dark iced brew before curved northern-light ribbons shimmer.',
    'auroraBrew',[
      S('ice',.08,'clear ice cubes','Chill the aurora glass','Hand-place clear ice in the tall glass like little crystal peaks.','clear ice','#c4e5df'),
      S('steep',.08,'coffee and cool water','Steep the dark coffee','Coffee steeps in a cool pot, holding a rich deep-blue tone.','cold brew','#283656'),
      S('pour',.39,'dark cold brew','Pour the midnight base','A dark blue coffee layer surrounds the ice.','midnight base','#1e1b4b'),
      S('mix',.39,'blue spirulina infusion','Blend a blue infusion','Whisk spirulina separately with cool water into a vivid blue concentrate.','blue spirulina cloud','#4188c8'),
      S('layer',.58,'blue spirulina infusion','Layer a blue cloud','The blue concentrate spills across the midnight base and drifts between ice.','blue ribbon','#4da6d8'),
      S('layer',.79,'teal and purple infusions','Pour the northern-light ribbons','Curved jade and violet colours float above the cool blue layer.','teal ribbon','#6bc6a8'),
      S('art',.96,'purple infusion','Trace the aurora wave','Three fine curved bands stretch across the glass like a northern sky.','violet aurora','#aba0d9'),
      S('serve',1,'aurora coffee','Present the northern lights','Blue, jade and purple ribbons remain visible across the icy glass.','violet aurora','#5777b6')
    ],V({
      1:S('brew',.08,'tower cold brew','Set a patient cold drip','Single droplets from the cold brew tower collect a crisp dark extract.','cold brew drip','#233555','cold_brew_tower'),
      2:S('pour',.39,'tower cold brew','Draw the crisp tower brew','The tower extract becomes the dark cool base under the ribbons.','midnight base','#1c2d59'),
      7:S('serve',1,'tower aurora coffee','Present the signature aurora','Bright teal and violet ribbons stretch over a concentrated cold brew.','violet aurora','#5777b6')
    },['clear ice','tower cold brew','blue spirulina','teal infusion','purple infusion']),V({
      1:S('brew',.08,'tower cold brew','Set a slow crystal drip','The cold brew tower drips a dark concentrated extract through its glass chambers.','cold brew drip','#182b53','cold_brew_tower'),
      3:S('brew',.39,'blue spirulina infusion','Draw the blue infusion through the siphon','A bright blue infusion travels through the siphon chamber before layering.','blue spirulina cloud','#4da7d8','siphon'),
      5:S('layer',.79,'vivid teal and violet infusion','Reveal the aurora ribbons','Jade and violet bands curve around the blue column of cold brew.','teal ribbon','#68d2a5'),
      7:S('serve',1,'siphon and tower aurora','Present the master aurora','Three distinct luminous curved bands settle across the clear ice.','violet aurora','#5777b6')
    },['clear ice','tower cold brew','siphoned blue infusion','blue spirulina','vivid teal infusion','violet infusion']));

  add('the_void','The Void','legendary','coffee','demitasse',['#0c0614','#9678bf','#d9ceef'],
    ['deep-roasted coffee','midnight coffee blend','violet infusion'],
    ['midnight darkness','violet crema','dark centre','orbit ring'],
    'Two dark coffee layers converge around a black centre, followed by a violet halo; Mastercraft adds a gilded orbital ring.',
    'theVoid',[
      S('warm',0,'hot water','Warm the midnight cup','Heat the tiny cup and tip off the warm water before brewing.','steam curl','#b598c7'),
      S('grind',0,'very dark-roasted coffee','Crush the darkest roast','Dark grounds gather in a hand grinder, almost black against the bowl.','black coffee grounds','#21162d'),
      S('brew',0,'midnight coffee blend','Draw the dark brew','The hand pot extracts a velvety, nearly opaque midnight coffee.','black coffee bloom','#140a21'),
      S('pour',.41,'midnight coffee blend','Pour the midnight coffee','A dark coffee stream settles into the tiny cup.','midnight darkness','#1a1028'),
      S('layer',.72,'deep concentrated coffee','Draw darkness into darkness','A near-black concentrate falls through the deep violet coffee layer.','dark centre','#080610'),
      S('mix',.89,'violet infusion','Bring the darkness together','A little violet infusion outlines the dark layers as they merge.','violet crema','#67468d'),
      S('art',.97,'violet crema','Draw the closing orbit','A sharply defined violet halo forms around a black circular centre.','orbit ring','#a084cd'),
      S('serve',1,'midnight void coffee','Present the void','A nearly black centre remains encircled by a violet halo.','orbit ring','#0c0614')
    ],V({
      2:S('brew',0,'intensely dark espresso','Pull an intensely dark espresso','The espresso machine extracts a rich nearly black shot.','dark espresso','#110715','espresso_machine'),
      4:S('layer',.72,'intensely dark espresso','Pour the deep violet crema','The concentrated shot sinks into the midnight base, framed by violet crema.','dark centre','#090509'),
      7:S('serve',1,'espresso void','Present the signature void','A vivid violet halo frames the black espresso centre.','orbit ring','#0c0614')
    },['dark-roasted espresso','midnight coffee blend','violet infusion']),V({
      2:S('brew',0,'dark-roasted espresso','Extract the deepest espresso','The espresso machine pulls an almost-black intensely concentrated shot.','black espresso','#07060b','espresso_machine'),
      3:S('pour',.41,'midnight pour-over blend','Draw the midnight pour-over','The pour-over set traces a precise dark spiral into the heated cup.','midnight darkness','#151020','pour_over'),
      6:S('garnish',.97,'edible gold stardust','Gild the orbital halo','Edible gold flakes from the jar settle in a ring around the black centre.','gold orbit','#d6a536','gold_flake'),
      7:S('serve',1,'gilded void espresso','Present the master void','A sharply defined golden orbital ring holds around the black centre.','gold orbit','#0c0614')
    },['dark-roasted espresso','midnight pour-over coffee','violet infusion','edible gold flakes']));

  // Code-exclusive cake is a dessert recipe, not an equipment-tier unlock.
  add('birthday_cake','Birthday Cake','legendary','dessert','cake',['#49271f','#b57950','#fff0d6'],
    ['dark chocolate sponge','vanilla buttercream','Belgian ganache','rainbow sprinkles','birthday candle'],
    ['stacked chocolate sponge','vanilla cream rosettes','ganache drip','rainbow sprinkles','birthday candle'],
    'A three-tier chocolate sponge cake builds layer by layer, then glossy ganache drips over pale buttercream before a rainbow confetti finish and a candle.',null,[
      S('mix',.08,'chocolate sponge batter','Mix the chocolate sponge','A bowl of dark chocolate batter is whisked until smooth.','chocolate batter','#573026'),
      S('layer',.31,'dark chocolate sponge','Build the first cake layer','A wide chocolate sponge disc is placed on a serving plate.','first sponge tier','#4b291f'),
      S('foam',.31,'vanilla buttercream','Whip the vanilla buttercream','Pale buttercream folds in a separate bowl ready for the layers.','vanilla cream rosettes','#fff0d6'),
      S('layer',.66,'chocolate sponge and buttercream','Stack the two smaller layers','Thin buttercream bands separate a second and third smaller chocolate sponge.','stacked chocolate sponge','#694033'),
      S('pour',.87,'Belgian ganache','Drizzle the glossy ganache','A dark chocolate ribbon runs down the edges of the stacked cake.','ganache drip','#47251e'),
      S('garnish',.97,'rainbow sprinkles','Scatter rainbow sprinkles','Tiny colorful sprinkles and cream rosettes crown the ganache.','rainbow sprinkles','#d69079'),
      S('serve',1,'birthday candle','Light the birthday candle','A single warm birthday candle completes the chocolate cake.','birthday candle','#f7d292')
    ]);

  return Object.freeze(profiles);
})();
if(typeof module==="object"&&module.exports)module.exports=DrinkCraftProfiles;
