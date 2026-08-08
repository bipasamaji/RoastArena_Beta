package realtime

import (
	"math/rand"
	"sync"
	"time"
)

// Character represents a roastable persona.
type Character struct {
	Name        string   `json:"name"`
	Description string   `json:"description"`
	RoastTraits []string `json:"roastTraits"`
}

// MatchRoles represents the character assigned to each player.
type MatchRoles struct {
	Player1 Character `json:"player1"`
	Player2 Character `json:"player2"`
}

// Match stores the battle ID, participating clients, and assigned characters.
type Match struct {
	ID           string
	Player1      *Client
	Player2      *Client
	Player1Alias string
	Player2Alias string
	Roles        MatchRoles
}

// MatchFoundMessage represents the WebSocket DTO for matchmaking success.
type MatchFoundMessage struct {
	Type              string    `json:"type"`
	MatchID           string    `json:"matchId"`
	YourCharacter     Character `json:"yourCharacter"`
	OpponentCharacter Character `json:"opponentCharacter"`
	Fighter1          string    `json:"fighter1,omitempty"`
	Fighter2          string    `json:"fighter2,omitempty"`
	// Fighter1Alias/Fighter2Alias are the fighters' real account aliases,
	// resolved server-side (see Matchmaker.resolveAliases) — never trust a
	// client-supplied display name for who's actually in the battle.
	Fighter1Alias string `json:"fighter1Alias,omitempty"`
	Fighter2Alias string `json:"fighter2Alias,omitempty"`
}

// CharacterPool contains famous personalities and fictional characters.
var CharacterPool = []Character{
	{
		Name:        "Elon Musk",
		Description: "The self-proclaimed Technoking of Tesla and SpaceX who loves changing logos to 'X'.",
		RoastTraits: []string{
			"Obsession with the letter 'X' for everything.",
			"Tweets like an edgy 14-year-old on red bull.",
			"Sleeps on the factory floor instead of using his billions for a hotel.",
			"Naming his child a literal math equation.",
			"Cybertruck looks like a low-polygon video game render from 1996.",
			"Wants to build a colony on Mars but can't keep a social media app online.",
		},
	},
	{
		Name:        "Mark Zuckerberg",
		Description: "The robotic Meta CEO trying to make everyone hang out in a legless VR metaverse.",
		RoastTraits: []string{
			"Blinks less than a cold-blooded lizard.",
			"Obsessed with a virtual reality metaverse where avatars didn't even have legs.",
			"Applied enough sunscreen on his face to look like a mime surfing.",
			"Speaks with the emotional range of a smart refrigerator.",
			"Harvests your data like he's collecting shiny pokemon.",
			"Wears the same gray t-shirt as if he's loading a default skin.",
		},
	},
	{
		Name:        "Steve Jobs",
		Description: "The late turtleneck-wearing, obsessive minimalist who banned styluses.",
		RoastTraits: []string{
			"Obsessive minimalist who wore the exact same black turtleneck for decades.",
			"Used the words 'magical' and 'revolutionary' to describe a slightly larger phone.",
			"Started a trend of removing useful hardware ports just to sell $30 dongles.",
			"Would fire a designer for using the wrong shade of white.",
			"Hated styluses so much he treated them like a personal insult.",
			"Convinced people that a $999 monitor stand was a reasonable purchase.",
		},
	},
	{
		Name:        "Bill Gates",
		Description: "The nerdy Microsoft co-founder who spends his retirement dodging conspiracy theories.",
		RoastTraits: []string{
			"Famously danced on stage during Windows 95 launch looking like a malfunctioning folding chair.",
			"Allowed a talking paperclip (Clippy) to harass people trying to write resumes.",
			"Somehow became the primary target of bizarre microchip and vaccine conspiracies.",
			"Wears polo shirts tucked into dad trousers, the ultimate dork uniform.",
			"Windows Blue Screen of Death is his true legacy.",
			"Spent the 90s getting sued by the government for monopolizing web browsers.",
		},
	},
	{
		Name:        "Donald Trump",
		Description: "The former President and businessman known for his golden hair and massive vocabulary of five words.",
		RoastTraits: []string{
			"Uses orange bronzer that ends abruptly at his hairline.",
			"Has a vocabulary limited to 'yuge', 'sad', 'loser', and 'fake news'.",
			"Obsessed with building walls that can be climbed with cheap ladders.",
			"Boasts about his 'very stable genius' brain while writing all caps tweets.",
			"Signature combover hair that defies both physics and gravity.",
			"Claims to be a master negotiator but got banned from most social networks.",
		},
	},
	{
		Name:        "Kim Jong Un",
		Description: "The absolute leader of North Korea who has a very specific hair styling preference.",
		RoastTraits: []string{
			"Signature blocky bowl haircut that looks like a lego brick.",
			"Wears oversized 1950s suits that make him look like a grey cube.",
			"Banned leather jackets because only he is allowed to look cool.",
			"Best friend is former NBA player Dennis Rodman.",
			"Points at random agricultural items in propaganda photos.",
			"Likes to threaten nuclear war whenever he runs out of snacks.",
		},
	},
	{
		Name:        "Harry Potter",
		Description: "The boy who lived in a cupboard, wore round tape-held glasses, and let Hermione do all his homework.",
		RoastTraits: []string{
			"Cannot survive a single school year without Hermione solving all his problems.",
			"Defeated the dark lord using the most basic disarming spell over and over.",
			"Lived in a closet under the stairs while his cousin got two bedrooms.",
			"Has terrible eyesight but refuses to use magic to fix his eyes.",
			"His legendary lightning bolt scar is basically a target mark for Voldemort.",
			"Let a giant spider, a werewolf, and a basilisk loose in his school.",
		},
	},
	{
		Name:        "Lord Voldemort",
		Description: "The pale, noseless dark wizard defeated by a bunch of teenagers and a headmaster.",
		RoastTraits: []string{
			"Has no nose and looks like a wet, angry thumb.",
			"Obsessed with an orphaned teenager instead of just taking over the wizarding world.",
			"Split his soul into seven pieces and put them in obvious tourist spots.",
			"Defeated by school children seven years in a row.",
			"Pale, hairless, and talks in an aggressive whisper.",
			"Failed to conquer a high school despite having a giant army of death eaters.",
		},
	},
	{
		Name:        "Batman",
		Description: "The traumatized billionaire who dresses like a giant bat instead of going to therapy.",
		RoastTraits: []string{
			"Billionaire who spends his wealth on bat-themed cars instead of fixing Gotham's economy.",
			"Raspy, deep voice that sounds like he's been gargling gravel.",
			"Lives in a damp cave with bats, the ultimate antisocial behavior.",
			"Adopts orphans just to put them in colorful spandex to fight criminals.",
			"Refuses to go to therapy, preferring to punch clowns in alleys.",
			"His secret identity is so obvious but everyone pretending not to notice.",
		},
	},
	{
		Name:        "The Joker",
		Description: "The makeup-wearing agent of chaos obsessed with society and Batman.",
		RoastTraits: []string{
			"Wears messy clown makeup and tells everyone deep stories about how he got his scars.",
			"Obsessed with a man dressed as a bat, it's a very weird relationship.",
			"Claims to want chaos but his schemes require meticulous planning and chemistry degrees.",
			"Has an annoying laugh that sounds like a barking seal.",
			"Lives in a dirty sewer or abandoned carnival.",
			"Thinks dyed green hair makes him look deep and philosophical.",
		},
	},
	{
		Name:        "Iron Man",
		Description: "The arrogant billionaire Tony Stark who built a suit to hide his daddy issues.",
		RoastTraits: []string{
			"Arrogant egoist who put his own name on a giant skyscraper.",
			"Keeps building suits of armor because he's terrified of everything.",
			"Accidentally created a genocidal AI (Ultron) because he was bored.",
			"Has a glowing circle in his chest because he couldn't keep shrapnel out.",
			"Needs a computerized assistant (JARVIS) to tell him how to fly.",
			"Blew up his own mansion by giving his home address to terrorists.",
		},
	},
	{
		Name:        "Sherlock Holmes",
		Description: "The antisocial, drug-addled Victorian detective who plays violin badly.",
		RoastTraits: []string{
			"Antisocial behavior to the point where his only friend is a retired army doctor.",
			"Deerstalker hat looks like a pancake dropped on his head.",
			"Does hard drugs in his room instead of using modern forensics.",
			"Scratches a violin in the middle of the night when he's bored.",
			"Looks down on everyone while missing the obvious clues until the end of the book.",
			"Uses the word 'elementary' to make Watson feel stupid.",
		},
	},
	{
		Name:        "Dr. Gregory House",
		Description: "The limping, pill-popping medical genius who hates patients.",
		RoastTraits: []string{
			"Vicodin addiction is his primary personality trait.",
			"Limps around with a cane just so he can trip his fellows.",
			"Hates patients so much he does everything to avoid clinic duty.",
			"Diagnoses everyone with Lupus first, despite it never being Lupus.",
			"Sarcastic insults are his only form of communication.",
			"Runs a department of three doctors who do all the actual work.",
		},
	},
	{
		Name:        "Barack Obama",
		Description: "The former President known for his long pauses and hope posters.",
		RoastTraits: []string{
			"Takes five minutes to finish a single sentence due to long pauses.",
			"Says 'let me be clear' before saying something highly complex.",
			"Tan suit choice caused a national media meltdown.",
			"Mic drops at press dinners because he thinks he's a standup comedian.",
			"His Hope posters promised a lot more than we actually got.",
			"Speaks in paragraphs when a simple yes or no would do.",
		},
	},
	{
		Name:        "Gordon Ramsay",
		Description: "The screaming British chef who finds everything 'raw' and 'disgusting'.",
		RoastTraits: []string{
			"Screams at the top of his lungs over slightly undercooked lamb.",
			"Called a professional chef an 'idiot sandwich' with bread on her head.",
			"Forehead wrinkles look like a dried-up river bed.",
			"Where is the lamb sauce?!",
			"Drizzles gallons of olive oil on light salads.",
			"Swears in front of children on MasterChef but tries to look sweet.",
		},
	},
	{
		Name:        "Guy Fieri",
		Description: "The spiky frosted-tips host of Diners, Drive-ins and Dives.",
		RoastTraits: []string{
			"Frosted tips that belong in a 1999 boy band.",
			"Wears sunglasses on the back of his neck like a weird collar.",
			"Bowling shirts covered in hot-rod flames.",
			"Mayor of 'Flavortown', which is just a swamp of deep-fried food and bacon grease.",
			"Eats greasy food while hunched over at a 45-degree angle.",
			"Created 'Donkey Sauce', which is just garlic mayonnaise with an awful name.",
		},
	},
	{
		Name:        "Shrek",
		Description: "The grumpy green ogre who lives in a swamp and bathes in mud.",
		RoastTraits: []string{
			"Lives in a smelly swamp and uses mud as soap.",
			"Claims ogres have layers like onions, but really he's just smelly and green.",
			"Short temper makes him shout at talking donkeys.",
			"Bathes in swamp water and eats weed rat stew.",
			"Has ears that look like green trumpets.",
			"Hates human interaction but married a princess anyway.",
		},
	},
	{
		Name:        "Donkey",
		Description: "The talkative, waffle-obsessed donkey who married a dragon.",
		RoastTraits: []string{
			"Talks so much he drove a grumpy ogre insane.",
			"Obsessed with making waffles in the middle of the night.",
			"Married a giant, fire-breathing dragon (a very confusing match).",
			"Sings annoying pop songs during long road trips.",
			"Has zero boundaries and sleeps on Shrek's doorstep.",
			"Thinks he's a noble steed but is just a pack animal.",
		},
	},
	{
		Name:        "Taylor Swift",
		Description: "The pop superstar known for breakup songs and private jet flights.",
		RoastTraits: []string{
			"Writes a 10-minute song about every boyfriend who broke up with her.",
			"Takes a private jet to cross the street and save five minutes of driving.",
			"Sparkly bodysuit is her permanent uniform.",
			"Her fans (Swifties) will dox you if you don't like her music.",
			"Acts shocked every time she wins an award, despite winning hundreds.",
			"Turns her diary entries into billionaire-making stadium tours.",
		},
	},
	{
		Name:        "Kanye West",
		Description: "The controversial rapper and designer who tweets in caps lock.",
		RoastTraits: []string{
			"Tweets exclusively in caps lock and calls himself a genius.",
			"Interrupted Taylor Swift because he couldn't let anyone else have a moment.",
			"Designs blocky, futuristic boots that look like garbage bins.",
			"Claims to be a god but got kicked out of multiple sneaker deals.",
			"Changes his name to 'Ye' as if he's an ancient wizard.",
			"His fashion line looks like post-apocalyptic potato sacks.",
		},
	},
	{
		Name:        "Cristiano Ronaldo",
		Description: "The Portuguese football star obsessed with his abs and the 'SIUUU' jump.",
		RoastTraits: []string{
			"Obsessed with staring at himself on the stadium screens.",
			"Screams 'SIUUU' like an excited goat after scoring a penalty.",
			"Cries on the pitch whenever his team loses a match.",
			"Penalty merchant who gets upset if his teammate scores instead of him.",
			"Hair gel budget is probably larger than most club budgets.",
			"Can't accept that Messi won the World Cup.",
		},
	},
	{
		Name:        "Lionel Messi",
		Description: "The quiet football wizard who has tax issues and a Pepsi deal.",
		RoastTraits: []string{
			"Short stature makes him look like a hobbit on the pitch.",
			"Extremely quiet and has the personality of a wet cardboard box.",
			"Got caught up in Spanish tax issues because he forgot to pay.",
			"Needs a highly specific system around him to function properly.",
			"Drinks mate tea all day as if it's his only source of energy.",
			"Pepsi commercials are the only times he shows emotion.",
		},
	},
	{
		Name:        "SpongeBob",
		Description: "The yellow sea sponge who lives in a pineapple and works for pennies.",
		RoastTraits: []string{
			"Lives in a rotting pineapple under the sea.",
			"Has spatula hands and works for a penny-pinching crab.",
			"High-pitched laugh that can cause ear damage.",
			"Refuses to get a boating license after failing 800 times.",
			"Wears square pants tucked into high socks, a fashion crime.",
			"Obsessed with blowing bubbles and chasing jellyfish like a child.",
		},
	},
	{
		Name:        "Squidward",
		Description: "The bald, clarinet-playing cashier who hates his neighbors.",
		RoastTraits: []string{
			"Plays the clarinet like a dying goose.",
			"Has a nose that looks like a droopy potato.",
			"Hates his cashier job but refuses to look for another one.",
			"Bald head looks like a lightbulb.",
			"His self-portraits are artistic disasters that nobody wants.",
			"Antisocial grumpy neighbor who complains about bubbles.",
		},
	},
	{
		Name:        "Jeff Bezos",
		Description: "The bald Amazon founder who bought a rocket that looks like a giant cylinder.",
		RoastTraits: []string{
			"Completely bald head that reflects the sun like a mirror.",
			"His Blue Origin rocket looks highly suggestive.",
			"Wears a space cowboy hat to look cool during space flights.",
			"Amazon boxes are 90% air and 10% product.",
			"Has an evil laugh that sounds like a cartoon villain.",
			"Speaks like he's calculating the cost of breathing.",
		},
	},
	{
		Name:        "LeBron James",
		Description: "The NBA superstar whose hairline is in constant retreat.",
		RoastTraits: []string{
			"Hairline has been in a tactical retreat since 2012.",
			"Cries to the referees after every missed shot.",
			"Started 'Taco Tuesday' as if he invented the concept.",
			"Spaces out on the bench looking like he's thinking about retirement.",
			"Constantly post-game posting about how hard he works.",
			"Thinks he's the king but has lost more finals than he's won.",
		},
	},
	{
		Name:        "Darth Vader",
		Description: "The asthmatic Sith Lord who wears a black helmet and hates sand.",
		RoastTraits: []string{
			"Heavy asthmatic breathing that sounds like a broken vacuum cleaner.",
			"Wears a giant black helmet to hide his scarred head.",
			"Loves to talk about how much he hates sand because it gets everywhere.",
			"Lost all his limbs because he tried to jump over Obi-Wan from the low ground.",
			"Daddy issues that literally destroyed the entire galaxy.",
			"Chokes subordinates because he can't handle bad status updates.",
		},
	},
	{
		Name:        "Luke Skywalker",
		Description: "The whiny farm boy who drank green milk and kissed his sister.",
		RoastTraits: []string{
			"Whined about going to Tosche Station to pick up power converters.",
			"Famously kissed his own sister before finding out they were twins.",
			"Drank green milk directly from an alien creature on an island.",
			"Lost his hand because he didn't listen to his teachers.",
			"Threw his lightsaber away in the middle of a battle like a toddler.",
			"Hid on a remote planet for decades because his nephew had a bad dream.",
		},
	},
	{
		Name:        "Mario",
		Description: "The Italian plumber who doesn't do plumbing and eats red mushrooms.",
		RoastTraits: []string{
			"A plumber who has never fixed a single pipe in his life.",
			"Saves a princess who gets kidnapped by the same turtle every week.",
			"Eats red mushrooms to grow bigger, which seems like a bad trip.",
			"Wears red overalls and a hat like a 1980s repairman.",
			"His brother Luigi is taller, cooler, and wears a better color.",
			"Jumps on innocent turtles and squishes them for pocket change.",
		},
	},
	{
		Name:        "Sonic the Hedgehog",
		Description: "The blue hedgehog obsessed with speed and golden rings.",
		RoastTraits: []string{
			"Blue spike hair that looks like a bad punk rocker.",
			"Speed addict who can't stand still for two seconds.",
			"Hoards golden rings like he's trying to pay off a mortgage.",
			"The original movie design was a sleep-paralysis demon.",
			"Can't swim and dies instantly in water.",
			"Chased by an egg-shaped man in a flying saucer.",
		},
	},
	{
		Name:        "Barbie",
		Description: "The plastic doll who had an existential crisis and wore too much pink.",
		RoastTraits: []string{
			"Completely made of plastic and has zero internal organs.",
			"Pink overload that can cause visual damage.",
			"Had an existential crisis about death in the middle of a dance party.",
			"Has 200 jobs but hasn't spent a single day working one.",
			"Her boyfriend Ken has a beach job and zero personality.",
			"Her feet are permanently stuck in high-heel shape.",
		},
	},
	{
		Name:        "Ken",
		Description: "The plastic guy whose job is just 'beach' and who loves horses.",
		RoastTraits: []string{
			"His job is literally just 'beach'.",
			"Plastic hair that never moves, even in a storm.",
			"Has massive sidekick energy and can't exist without Barbie.",
			"Obsessed with horses and Mojo Dojo Casa Houses.",
			"Wears fur coats and looks like a backup dancer.",
			"Has no real skills other than standing around looking tan.",
		},
	},
	{
		Name:        "Peter Griffin",
		Description: "The round Family Guy dad who loves cutaway gags and fights chickens.",
		RoastTraits: []string{
			"His chin looks exactly like a backside.",
			"Interrupts his own life with random cutaway gags.",
			"Is a walking road hazard who destroys his town weekly.",
			"Fights a giant yellow chicken for three minutes straight over a coupon.",
			"Loves beer and TV more than his own kids.",
			"Laughs like 'hehehehe' at his own terrible jokes.",
		},
	},
	{
		Name:        "Homer Simpson",
		Description: "The yellow nuclear worker who loves donuts and strangles his son.",
		RoastTraits: []string{
			"Yellow skin and bald head with only three hairs left.",
			"Donut diet that has clogged all his arteries.",
			"Strangles his son Bart whenever he makes a mistake.",
			"Somehow works at a nuclear plant despite being a safety hazard.",
			"Says 'D'oh!' whenever he hurts himself (which is constantly).",
			"Stupid enough to get his head stuck in a bowling ball.",
		},
	},
	{
		Name:        "Goku",
		Description: "The space monkey who is a terrible dad and changes hair colors.",
		RoastTraits: []string{
			"Terrible father who leaves his son to train in the mountains.",
			"Changes his hair color (yellow, blue, red) to feel stronger.",
			"Screams for three episodes straight just to power up.",
			"Bottomless stomach that can empty a whole restaurant's kitchen.",
			"Likes to let dangerous villains heal so he can have a fair fight.",
			"Dumb enough to think marriage is a type of food.",
		},
	},
	{
		Name:        "Vegeta",
		Description: "The prince of zero planets who has a receding hairline.",
		RoastTraits: []string{
			"Receding hairline that looks like an aggressive letter 'M'.",
			"Prince of a planet that got blown up decades ago.",
			"Pride is so fragile it breaks whenever Goku scores a point.",
			"Always loses to the main villain right before Goku arrives.",
			"Wears blue tights and white plastic chest armor.",
			"Stands on mountains in the rain to look dramatic.",
		},
	},
	{
		Name:        "Jack Sparrow",
		Description: "The rum-obsessed pirate captain who runs like a crab.",
		RoastTraits: []string{
			"Always running out of rum and complaining about it.",
			"Runs like a crab trying to avoid hot sand.",
			"Loses his ship (the Black Pearl) in every single movie.",
			"Smudged black eyeliner that looks like he fell asleep in makeup.",
			"Dreadlocks full of random beads and garbage.",
			"Has a compass that doesn't point north, which is useless for sailing.",
		},
	},
	{
		Name:        "Wolverine",
		Description: "The grumpy mutant with mutton chops and anger issues.",
		RoastTraits: []string{
			"Mutton chops sideburns that belong in the 1800s.",
			"Anger issues that make him growl at teenagers.",
			"Height complex (he is very short in the comic books).",
			"Yellow spandex outfit is a weird choice for a stealthy hunter.",
			"Metal skeleton makes him sink like a stone in water.",
			"His claws go 'snikt' as if he's a giant Swiss army knife.",
		},
	},
	{
		Name:        "Pikachu",
		Description: "The yellow mouse who refuses to evolve and only says its name.",
		RoastTraits: []string{
			"Overrated yellow rodent who takes up all the spotlight.",
			"Refuses to evolve because he's afraid of change.",
			"Can only say his own name over and over like a broken doll.",
			"Was very fat in season one before going on a strict diet.",
			"Weak against ground, yet somehow beats giant rock monsters.",
			"Clings to a teenager's shoulder like a lazy parrot.",
		},
	},
	{
		Name:        "Dwight Schrute",
		Description: "The beet-farming mustard-shirt paper salesman who respects authority.",
		RoastTraits: []string{
			"Farms beets and has a weird obsession with survivalism.",
			"Wears mustard-colored short-sleeve shirts, the worst color choice.",
			"Assistant *to* the regional manager, but treats it like he's the president.",
			"Hides weapons around his office like a paranoid agent.",
			"His safety drills involve setting the office on fire.",
			"Respects authority to the point of behaving like a cult member.",
		},
	},
	{
		Name:        "Narendra Modi",
		Description: "The chai-seller-turned-Prime-Minister known for his monogrammed suit and marathon radio monologues.",
		RoastTraits: []string{
			"Talks for 45 minutes on 'Mann Ki Baat' without ever taking a single follow-up question.",
			"Once wore a suit with his own name pinstriped all over it.",
			"Changes his kurta color for every occasion but never changes the topic away from himself.",
			"Loves a good selfie more than most Instagram influencers.",
			"Promises 'achhe din' every election cycle like a broken record on repeat.",
			"Hasn't taken a single unscripted press conference in over a decade.",
		},
	},
	{
		Name:        "Salman Khan",
		Description: "Bollywood's eternal bachelor who rips his shirt off in every film regardless of the plot.",
		RoastTraits: []string{
			"Finds a way to remove his shirt in every single movie, rain or shine, plot or no plot.",
			"Been 'getting married soon' according to tabloids for over twenty years running.",
			"His entire acting range is one raised eyebrow and a head tilt.",
			"Court dates have become as regular as his film release dates.",
			"Still does the same slow-motion entrance walk at 55 that he did at 25.",
			"Runs a 'Being Human' clothing line while his own filmography stays extremely inhuman.",
		},
	},
	{
		Name:        "Ravi Kishan",
		Description: "The moustache-twirling Bhojpuri superstar turned parliamentarian who never lowers the drama.",
		RoastTraits: []string{
			"Delivers every line like the fate of the entire village depends on it.",
			"His moustache has its own fan following separate from him.",
			"Went from item-song hero to Parliament without dialing down the theatrics even once.",
			"Every plot twist in his films is solved by a dramatic slow clap.",
			"Can turn a simple 'good morning' into a five-minute monologue.",
			"Still gets challenged to duels in movies set in present-day India.",
		},
	},
	{
		Name:        "Shah Rukh Khan",
		Description: "King Khan, who has opened his arms wide on a snowy hill in roughly a hundred different movies.",
		RoastTraits: []string{
			"Opens his arms and spins on a hilltop in nearly every single film he's ever made.",
			"Named all three of his kids with names starting with the same letter for branding purposes.",
			"Says the same three dialogues about love and destiny in every interview since 1995.",
			"His movies solve global conflicts with the power of one dramatic monologue.",
			"Still strikes the 'DDLJ' arm pose at every airport paparazzi shoot.",
			"Owns an IPL team that loses in the most dramatic way possible, on brand for him.",
		},
	},
	{
		Name:        "Virat Kohli",
		Description: "India's most intense cricketer, who treats every single run like it's the World Cup final.",
		RoastTraits: []string{
			"Screams at the bowler after every boundary like it's personal.",
			"Captains his IPL team to another season without the trophy, year after year.",
			"His gym selfies have more effort put into them than some team net practices.",
			"Reviews every LBW decision like the umpire insulted his family.",
			"Repeats the same celebration from the last match because the fist pump works every time.",
			"Talks about 'processes' and 'mentality' in every single post-match interview.",
		},
	},
	{
		Name:        "Amitabh Bachchan",
		Description: "The baritone-voiced legend who has been playing the 'angry young man' since before most fans were born.",
		RoastTraits: []string{
			"Says 'Lock kiya jaye' on KBC like it's still a shocking twist after twenty seasons.",
			"His voice-over is in every third advertisement airing on Indian television.",
			"Still gets cast as the intense patriarch in every family drama in his eighties.",
			"Blogs longer than most people's essays about his daily routine.",
			"His signature growl has been imitated so many times it needs royalties.",
			"Has more brand endorsements than a walking billboard.",
		},
	},
	{
		Name:        "Rakhi Sawant",
		Description: "Reality television's reigning drama queen who turns every interview into a full theatrical production.",
		RoastTraits: []string{
			"Breaks into tears on camera at the exact moment the ratings need a boost.",
			"Has had more 'shocking revelations' than most soap operas combined.",
			"Turns a simple question into a ten-minute dramatic monologue with background-music energy.",
			"Announces a new controversy roughly every time an old one is forgotten.",
			"Her outfits alone could start their own reality show.",
			"Manages to make every red carpet about herself within the first five seconds.",
		},
	},
	{
		Name:        "CID Inspector Daya",
		Description: "India's most iconic (and slowest) TV investigator, famous for breaking down doors instead of knocking.",
		RoastTraits: []string{
			"Breaks down every single door with one shoulder-first punch instead of just turning the handle.",
			"Says 'Kuch toh gadbad hai' about literally everything, including grocery lists.",
			"Takes twenty-six minutes of screen time to figure out what viewers guessed instantly.",
			"The forensic lab explodes or catches fire in an alarming number of episodes.",
			"Somehow the same three officers solve every single crime in all of India.",
			"Dramatic zoom-ins on shocked faces happen at least four times per scene.",
		},
	},
}

var (
	poolMu sync.Mutex
	rng    = rand.New(rand.NewSource(time.Now().UnixNano()))
)

// AssignRoles picks two distinct characters from the pool in a thread-safe manner.
func AssignRoles() MatchRoles {
	poolMu.Lock()
	defer poolMu.Unlock()

	n := len(CharacterPool)
	if n < 2 {
		return MatchRoles{}
	}

	idx1 := rng.Intn(n)
	idx2 := rng.Intn(n)
	for idx2 == idx1 {
		idx2 = rng.Intn(n)
	}

	return MatchRoles{
		Player1: CharacterPool[idx1],
		Player2: CharacterPool[idx2],
	}
}
