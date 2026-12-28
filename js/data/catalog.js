// The big catalog: 500 more activities, 50 per category. They are searchable and can be logged at any time.
// They stay out of the save until a player edits or pins one, so saves stay small.
// One line per activity: id | icon | name | fantasy description | effort | schedule | flags
//   effort: q quick, e easy, m moderate, d demanding, h heroic, g grand goal
//   schedule: d daily, w weekly, r repeatable (up to twice a day), o one time
//   flags: s suits only some people (a pet, a car, children), so it is never suggested as a quest
//          p private, so it is never shared and never suggested
// An id is final once released: history and saves refer to it.
const LIST = {
  home: `
sheets|bed|Change the bedding|Fresh linens for the war camp|m|w
groceries|bag|Do the grocery run|Restock the larder before the siege|m|w
car-wash|rain|Wash the car|Groom the iron steed|d|w|s
vehicle-inside|bag|Clear out the inside of the car|Evict the goblins from the carriage|m|w|s
mow|leaf|Mow the lawn|Level the rebel grass|h|w|s
rake|leaf|Rake up fallen leaves|Gather what autumn dropped|d|w|s
weeds|leaf|Pull weeds for a while|Root out the invaders|m|d|s
snow|star|Shovel snow or clear ice|Dig the gate out of winter|h|r|s
closet|chest|Organize a closet|Tame the wardrobe beast|d|w
bulb|sun|Change a light bulb|Relight a dead torch|q|r
fridge|chest|Clean out the fridge|Purge the frozen crypt|d|w
freezer|chest|Take stock of the freezer|Chart the ice caves|m|w
mop|broom|Mop the floors|Drown the dust for good|m|w
sweep|broom|Sweep the entryway|Clear the drawbridge|q|d
windows|rain|Wash the windows|Let the realm back in|d|w
oven|hearth|Scrub the oven|Descend into the dragon's mouth|d|w
microwave|hearth|Wipe out the microwave|Scour the tiny furnace|q|w
stovetop|hearth|Clean the stovetop|Polish the forge plate|e|d
toilet|rain|Clean the toilet|Face the throne of dread|e|w
tub|drop|Scrub the shower or tub|Restore the marble baths|m|w
mirrors|star|Wipe the mirrors clean|Clear the scrying glasses|q|w
baseboards|brush|Dust the baseboards|Sweep the edges of the map|m|w
ceiling-fan|broom|Dust the ceiling fan or light fixtures|Knock cobwebs from the chandelier|e|w
shelves|broom|Dust the shelves|Free the relics from grey sleep|e|w
fold|shirt|Fold and put away clean clothes|End the reign of Mount Laundry|m|d
iron|shirt|Iron or steam something|Press the banners flat|e|r
mend|quill|Sew a button or mend a tear|Stitch the battle standard|m|r
stain|drop|Treat a stubborn stain|Lift an old curse from the cloth|e|r
junk-drawer|chest|Sort the junk drawer|Plunder the drawer of mysteries|m|w
pantry|bag|Organize the pantry|Set the provisions in ranks|d|w
expired|x|Toss expired food or medicine|Banish the spoiled potions|e|w
meal-prep|cup|Prep meals for the week|Provision the whole company|h|w
menu|scroll|Plan the week's meals|Write the feast rolls|m|w
lunches|bag|Pack lunches for tomorrow|Ready the travel rations|e|d
water-filter|drop|Change a water or air filter|Cleanse the spring at its source|e|w
smoke-alarm|shield|Test the smoke alarms|Wake the sentries|q|w
hinge|hammer|Silence a squeaky door|Bribe the noisy gate|q|r
drain|rain|Clear a slow drain|Free the river serpent|m|r
furniture|hammer|Assemble a piece of furniture|Decipher the runes of flat timber|h|r
hang|hammer|Hang a picture or shelf|Mount a trophy in the hall|m|r
paint-wall|brush|Paint a wall or touch one up|Give the keep new colors|h|w
declutter|bag|Clear ten things you no longer need|Lighten the caravan|m|w
surface|plate|Clear off one cluttered surface|Reclaim the lost table|q|d
shoes|boot|Tidy the shoes by the door|Line up the marching boots|q|d
evening-reset|moon|Do a ten minute evening reset|Bank the fires for the night|e|d
houseplant|leaf|Repot or prune a houseplant|Give a green friend room to grow|m|w|s
trash-bins|bag|Wash out the trash bins|Exorcise the refuse barrels|m|w
pet-area|paw|Clean a pet's bed, litter or tank|Tidy the beast's lair|m|w|s
emergency-kit|shield|Check your emergency supplies|Inspect the siege stores|m|w
whole-home|crown|Finish a whole-home deep clean or big repair|Restore the castle to glory|g|o`,
  health: `
bike|compass|Go for a bike ride|Ride the two-wheeled steed|h|d
swim|rain|Go for a swim|Cross the lake of trials|h|d
yoga|leaf|Do a yoga session|Bend like the river reed|d|d
sport|star|Play a sport|Enter the arena games|h|d
run|boot|Go for a run or jog|Outpace the messenger hawk|h|d
seated-workout|sword|Do a seated workout|Train from the war throne|d|d
wheel|compass|Go for a roll in your wheelchair or on wheels|Take the chariot out|m|d|s
physio|heart|Do your physical therapy exercises|Follow the healer's drills|m|r|p
mobility|bow|Work on your mobility for ten minutes|Oil the hinges of the armor|e|d
balance|star|Practice balance|Stand upon the narrow wall|q|d
core|shield|Do a core workout|Fortify the inner wall|m|d
pushups|sword|Do a set of push-ups, any style|Push the ground away|q|r
squats|hammer|Do a set of squats or chair stands|Rise from the throne again and again|q|r
plank|shield|Hold a plank|Become the drawbridge|q|r
dance|lute|Dance for a few songs|Shake dust from the ballroom|e|d
jump-rope|star|Jump rope|Hop the serpent's tail|m|d
class|users|Take a fitness class|Drill with the garrison|h|d
martial|sword|Practice a martial art|Study the forms of the old masters|h|d
climb|bow|Go climbing or bouldering|Scale the outer wall|h|d
row|drop|Row or paddle|Pull the longship oars|h|d
skate|star|Skate, ski or board|Glide the frozen pass|h|d
active-game|crown|Play an active game with kids or friends|Win a grand game of chase|m|d
steps|boot|Reach your own step or movement goal|Meet the day's march|m|d
walk-lunch|sun|Take a short walk after a meal|Stroll the ramparts after the feast|e|r
move-break|clock|Get up and move after sitting a while|Leave the war table|q|r
posture|shield|Fix your posture or seat setup|Sit like a monarch|q|r
warmup|sun|Warm up before you exercise|Wake the muscles gently|q|d
cooldown|moon|Cool down after you exercise|Let the forge settle|q|d
foam-roll|hammer|Use a foam roller or massage sore spots|Work out the battle knots|e|d
eyes|eye|Rest your eyes from close work|Look to the far horizon|q|r
fruit|leaf|Eat a piece of fruit|Pick from the orchard of plenty|q|r
protein|plate|Eat a balanced plate|Feast like a wise knight|e|r
new-veg|leaf|Try a vegetable you rarely eat|Taste the strange green relic|e|w
no-soda|cup|Swap a sugary drink for water|Refuse the goblin brew|q|r
slow-meal|cup|Eat a meal slowly, away from screens|Dine without the scrying glass|e|d
snack|bag|Prepare a healthy snack|Pack the ranger's trail mix|q|r
refill|drop|Fill a water bottle to take along|Fill the flask at dawn|q|d
prescription|drop|Take prescribed medication as directed|Honor the healer's orders|q|r|p
refill-rx|scroll|Refill a prescription|Restock the healing vials|e|w|p
pill-box|chest|Fill your pill organizer|Sort the vials for the week|e|w|p
dentist|star|See the dentist|Let the bone-smith inspect the gate|h|w|p
eye-exam|eye|Get your eyes checked|Test the watchman's sight|h|w|p
vaccine|shield|Get a vaccine or health screening|Take the warding charm|h|w|p
symptoms|quill|Note how your body feels today|Keep the healer's log|q|d|p
sunscreen|sun|Put on sunscreen|Raise the sun ward|q|d
hands|hand|Wash your hands before a meal|Cleanse the gauntlets|q|r
smoke-free|leaf|Go a day without a habit you are quitting|Deny the old curse its due|h|d|p
less-drink|cup|Choose an alcohol-free evening|Pass on the tavern's dark ale|m|d|p
workout-plan|map|Plan your week of movement|Draw up the training rolls|e|w
fitness-goal|crown|Reach a fitness goal you set|Win the tournament of your own making|g|o`,
  growth: `
course|crown|Complete a full course|Graduate from the tower of masters|g|o
instrument|lute|Practice an instrument|Teach your hands an old song|d|d
flashcards|scroll|Review flashcards|Drill the runes until they stick|e|r
vocab|quill|Learn five new words|Add five names to the lexicon|e|d
speak-language|horn|Have a conversation in another language|Parley with a distant court|d|d
language-show|eye|Watch something in a language you are learning|Eavesdrop on foreign bards|m|d
documentary|eye|Watch a documentary|Gaze into the crystal archive|d|d
lecture|users|Watch or attend a lecture or talk|Sit in the hall of scholars|d|d
article|scroll|Read a long article to the end|Finish a traveler's report|e|d
chapter|book|Finish a chapter of a book|Turn the page on another age|m|d
finish-book|book|Finish a book|Close a mighty tome|h|w
audiobook|horn|Listen to an audiobook|Let the storyteller ride along|m|d
read-aloud|book|Read aloud to someone|Tell the tale by lantern light|m|d
poem|quill|Read a poem twice|Taste a verse slowly|q|d
library-book|book|Pick your next book|Choose a tome from the endless shelf|q|w
teach-back|users|Explain something you learned to someone|Pass the torch while it burns|e|d
summary|scroll|Write a one page summary of what you studied|Condense the scroll|d|d
practice-test|shield|Take a practice test|Spar before the true duel|d|r
exam|crown|Sit an exam or assessment|Stand before the council of examiners|h|w
math|star|Solve a few math or logic problems|Unpick the wizard's lock|m|d
puzzle|star|Finish a crossword, sudoku or puzzle|Outwit the sphinx|m|d
chess|crown|Study or play a game of chess or strategy|Move armies on the little board|m|d
typing|quill|Practice typing|Quicken the scribe's fingers|e|d
shortcut|hammer|Learn a new shortcut or tool feature|Find the secret lever|q|d
code-lesson|hammer|Work through a coding lesson|Study the grammar of golems|d|d
first-aid|heart|Learn a first aid skill|Train with the field medics|d|w
knots|bow|Learn to tie a new knot|Master the sailor's riddle|e|w
cook-technique|cup|Learn a cooking technique|Learn one of the kitchen's secrets|m|w
map-skill|map|Learn to read a map or use a compass|Trust the needle, not the crowd|m|w
history|scroll|Learn about a moment in history|Consult the chronicle of kings|e|d
science|star|Learn how something works|Open the clockwork and look inside|e|d
local-history|tree|Learn the history of where you live|Ask the old stones|m|w
news|horn|Read a balanced news report|Hear the heralds of two kingdoms|e|d
perspective|eye|Read a view you disagree with, fairly|Visit the rival's library|m|d
question|quill|Look up something you wondered about|Chase a question to its den|q|r
mentor-meet|users|Meet with a mentor or tutor|Climb to the hermit's cave|d|w
study-group|users|Join a study group|Rally the scholars' guild|d|w
study-plan|map|Make a study plan|Chart the climb to the tower|m|w
study-space|sun|Set up a space for learning|Light the study lantern|e|w
notes-tidy|chest|Organize your notes|Bind loose pages into a book|m|w
habit-review|clock|Review how a habit is going|Read your own footprints|e|w
strength-list|star|Write down three things you do well|Count your own banners|q|w
mistake|shield|Learn from a mistake without beating yourself up|Turn a scar into a lesson|m|d
fear|sword|Do something small that scares you|Step past the torchlight|d|d
speech|horn|Practice speaking in front of others|Address the great hall|d|w
workshop|hammer|Attend a workshop|Apprentice for a day|h|w
memorize|moon|Memorize a verse, speech or list|Carve words into memory|m|w
teach-self|bow|Spend an hour on something you are new to|Be gloriously bad at a new craft|h|w
book-club|users|Discuss a book with someone|Debate the meaning of the prophecy|m|w
certification|crown|Earn a certificate, license or degree|Receive the seal of mastery|g|o`,
  work: `
appointment|clock|Attend an appointment|Arrive when the bell tolls|m|r
schedule-appt|quill|Schedule an appointment you need|Send word to the chamberlain|e|r
email-reply|scroll|Answer an email you have been avoiding|Break the seal on a feared letter|e|r
post-office|bag|Go to the post office or send a parcel|Hand a package to the couriers|m|r
renew|shield|Renew a document or license|Refresh the royal seal|d|w
project|crown|Finish a major project|Raise the tower's final stone|g|o
project-step|hammer|Finish one step of a big project|Lay one course of stone|d|r
break-down|map|Break a big task into small steps|Cut the giant down to size|e|r
start|sword|Work on something for just five minutes|Draw the blade, see what happens|q|r
two-minute|clock|Clear three two-minute tasks|Swat the gnats|e|r
form|scroll|Fill out a form|Survive the bureaucrat's maze|m|r
phone-call|horn|Make a phone call you have been putting off|Sound the dreaded horn|m|r
deadline|clock|Turn something in before it is due|Beat the hourglass|m|d
calendar|map|Update your calendar|Mark the moons ahead|e|d
reminders|horn|Set a reminder for something important|Post a sentry on the day|q|r
priorities|star|Pick your top three for the day|Choose three banners to follow|q|d
shutdown|moon|End the work day on purpose|Lower the portcullis on labor|q|d
week-review|scroll|Review how your week went|Debrief the campaign|m|w
month-plan|map|Plan the month ahead|Set pieces on the great map|m|w
no-phone|shield|Work an hour without checking your phone|Lock the imp in its box|d|r
meeting-prep|scroll|Prepare for a meeting|Study the terrain before council|m|r
meeting|users|Take part in a meeting|Hold your seat at the round table|m|r
follow-up|quill|Follow up on something you are waiting for|Send a second raven|q|r
say-no|x|Say no to something you cannot take on|Close the gate with courtesy|m|d
delegate|users|Ask for help or hand off a task|Share the weight of the ram|e|r
tabs|x|Close the tabs you do not need|Seal forty tiny portals|q|d
desktop|chest|Clear your computer desktop|Sweep the scribe's table|e|w
backup|shield|Back up your important files|Copy the archive to a second vault|m|w
passwords|shield|Strengthen a weak password|Change the lock on the vault|e|w|p
unsubscribe|x|Unsubscribe from junk email|Dismiss the false heralds|e|w
photos|chest|Sort your photos|Order the hall of portraits|m|w
scan|scroll|Scan or file an important paper|Preserve a scroll from the damp|e|r
resume|quill|Update your resume or portfolio|Rewrite the ballad of your deeds|d|w
apply|scroll|Apply for a job, program or grant|Offer your sword to a new court|h|r
interview|crown|Do an interview|Stand tall in the throne room|h|w
network|hand|Reach out to a professional contact|Send greetings to another guild|e|d
presentation|horn|Give a presentation|Hold the hall's attention|h|w
draft|quill|Finish a first draft|Pin the wild words down|h|r
proofread|eye|Proofread something carefully|Hunt the hidden typos|m|r
commute|boot|Get where you need to be on time|Reach the gate before it shuts|e|d
bag-ready|bag|Pack your bag the night before|Ready the saddlebags|q|d
clothes-ready|shirt|Lay out tomorrow's clothes|Set the armor on its stand|q|d
return-item|bag|Return something you borrowed or bought|Restore a relic to its owner|e|r
official-office|crown|Visit a government or service office|Petition the crown in person|d|w
appliance-call|hammer|Arrange a repair or a service visit|Summon the guild of fixers|e|r
childcare-logistics|users|Sort out school, care or family logistics|Command the royal household|m|r|s
shift|hammer|Finish a full shift or work day|Stand the whole watch|h|d
batch|clock|Batch similar chores and finish them together|Strike many foes with one swing|d|d
template|scroll|Make a checklist or template to save time later|Forge a tool that forges tools|m|w
career-goal|crown|Reach a major work or school milestone|Be knighted for long service|g|o`,
  self: `
relax|cup|Make time to relax|Put your boots up by the hearth|e|d
full-sleep|moon|Get a full night of sleep|Sleep as deep as a dragon|h|d
bath|drop|Take a long bath or foot soak|Soak in the enchanted springs|m|d
floss|brush|Floss|Clear the narrow passes|q|d
face-wash|drop|Wash your face|Wipe away the road dust|q|r
hair|brush|Wash or style your hair|Comb the royal mane|e|d
nails|hand|Trim or paint your nails|Sharpen and shine the claws|e|w
shave|brush|Shave or groom|Trim the hedge maze|e|d
moisturize|drop|Moisturize dry skin|Oil the leather|q|d
dress|shirt|Get dressed for the day|Don the day's armor|q|d
nice-outfit|star|Wear something that makes you feel good|Dress for your own parade|q|d
gratitude|heart|Write down three good things|Count tonight's small treasures|q|d
breathing|leaf|Take ten slow breaths|Let the storm pass through|q|r
body-scan|moon|Do a body scan or guided relaxation|Walk the lantern through every room|e|d
nap|moon|Take a short nap|Doze like the castle cat|e|d
quiet|leaf|Sit in silence for ten minutes|Hear the forest think|e|d
music-listen|lute|Listen to an album or playlist you love|Hire a bard for the evening|e|d
stretch-bed|sun|Stretch before getting out of bed|Uncoil like a waking wyrm|q|d
wind-down|moon|Do a wind-down routine before bed|Dim the lanterns one by one|e|d
phone-bed|shield|Keep your phone out of the bedroom|Bar the imp from your chamber|m|d
caffeine|cup|Skip caffeine late in the day|Decline the wakefulness potion|q|d
screen-break|eye|Take a twenty minute screen break|Look up from the crystal ball|e|r
social-fast|x|Go a day without social media|Silence the thousand criers|h|d
notifications|horn|Turn off notifications you do not need|Mute the smaller heralds|q|w
tea|cup|Enjoy a hot drink with no distractions|Hold a warm cup and do nothing|q|d
bake-treat|cup|Make yourself a treat|Bake something fit for a hero|m|w
reread|book|Reread or rewatch an old favorite|Return to a well-loved realm|m|d
play-game|crown|Play a game just for fun|Go adventuring in another world|m|d
cry|rain|Let yourself feel something fully|Let the rain fall when it must|m|d|p
therapy|heart|Go to therapy or counseling|Seek the wise one's fire|h|w|p
support|users|Reach out when you are struggling|Light the signal beacon|d|d|p
coping|shield|Use a coping skill that works for you|Raise the shield you built|e|r|p
boundary|shield|Hold a boundary|Guard your own gate|m|d|p
kind-self|heart|Speak kindly to yourself|Be your own bannerman|q|r
forgive|leaf|Let go of something small|Set down a stone you carried|m|d
mood|sun|Check in with your mood|Read the weather within|q|d
worry-list|quill|Write your worries down|Trap the shadows on paper|e|d
day-off|sun|Take a day off from productivity|Declare a holiday in the realm|h|w
pajamas|bed|Have a slow, cozy morning|Let the sun climb without you|e|w
solo-date|star|Take yourself somewhere you like|Escort a very fine companion: you|d|w
fresh-air|leaf|Open a window or step outside for air|Let the wind in|q|r
tidy-nook|bed|Make your resting place more comfortable|Feather the nest|e|w
clean-glasses|eye|Clean your glasses, aids or devices|Polish the seeing stones|q|d
haircut|star|Get a haircut|Visit the royal barber|m|w
massage|hand|Give yourself a hand or neck massage|Loosen the helmet strap|q|d
sunrise|sun|Watch the sunrise or sunset|Attend the sky's own ceremony|e|d
affirm|horn|Say one thing you are proud of out loud|Sing a line of your own ballad|q|d
comfort-kit|chest|Put together a comfort kit for hard days|Stock the healing satchel|m|w
vision|star|Write about the life you want|Sketch the kingdom to come|m|w
self-goal|crown|Keep a self-care promise for a whole season|Tend the inner garden till it blooms|g|o`,
  social: `
call-family|horn|Call a family member|Send word to the old hearth|m|d
dinner-friends|cup|Have dinner with friends|Fill the long table|d|d
family-game|crown|Hold a family game night|Convene the tournament of kin|d|w
reconnect|users|Reconnect with a friend you miss|Relight a distant beacon|d|d
gathering|users|Attend a social gathering|Appear at the great feast|h|d
video-call|eye|Have a video call|Speak through the scrying pool|m|d
voice-note|horn|Send a voice message|Whisper to the wind-courier|q|r
letter|quill|Write a letter or postcard|Seal your words in wax|m|d
birthday|star|Remember a birthday|Honor a name-day|q|r
gift|bag|Give a homemade or thoughtful gift|Bestow a token of favor|m|r
host|hearth|Host people at your place|Throw open the castle doors|h|w
coffee|cup|Catch up over coffee or tea|Trade tales at the tavern|m|d
walk-friend|boot|Go for a walk with someone|Patrol with a companion|m|d
workout-friend|sword|Exercise with someone|Spar with a sworn ally|d|d
cook-together|cup|Cook with someone|Share the cauldron|d|d
movie-night|star|Watch a movie together|Gather round the moving tapestry|m|d
date|heart|Plan or go on a date|Court beneath the lanterns|d|d
partner-time|heart|Give a loved one your full attention|Set down the sword and listen|m|d
kids-play|paw|Play with a child|Serve in the pillow fort guard|m|d|s
bedtime-story|moon|Tell or read a bedtime story|Close the day with a legend|e|d|s
elders|tree|Spend time with an older relative or neighbor|Sit with the keepers of memory|d|d
ask-story|scroll|Ask someone for a story from their past|Open a living chronicle|e|d
hug|heart|Give a hug to someone who wants one|Lock shields, gently|q|r
apologize|hand|Apologize for something|Mend a cracked oath|m|d
hard-talk|shield|Have an honest, difficult talk|Cross the burning bridge together|h|d
forgive-friend|leaf|Make peace with someone|Bury the hatchet, map the spot|d|d
encourage|horn|Cheer someone on|Beat the drum for an ally|q|r
celebrate-win|trophy|Celebrate someone else's win|Raise a cup to another's glory|e|d
photo-share|star|Share a photo or memory with someone|Send a portrait by raven|q|r
invite|scroll|Invite someone to do something|Send out the summons|q|r
group-chat|users|Reply to messages you owe|Answer the waiting ravens|e|d
plan-visit|map|Plan a visit or a trip to see someone|Chart the road to a friend|m|w
visit|home|Visit someone at home|Knock on a friendly gate|d|d
club|users|Go to a club, team or hobby group|Meet with your guild|d|w
online-game|crown|Play online with friends|Raid beyond the veil together|m|d
tabletop|dice|Play a board, card or tabletop game|Roll bones with the party|d|d
sing-together|lute|Sing or play music with others|Join the tavern chorus|m|d
introduce|hand|Introduce two people who should meet|Forge an alliance|e|w
names|quill|Learn and use someone's name|Remember the guard's true name|q|d
small-talk|sun|Chat with someone you usually pass by|Trade a word at the crossroads|q|r
phone-away|shield|Keep your phone away during a conversation|Hood the falcon at the table|e|d
ask-how|heart|Ask someone how they really are|Look past the visor|e|d
include|hand|Include someone who was left out|Make room at the fire|e|d
tradition|tree|Keep or start a tradition|Light the yearly bonfire|m|w
memory|moon|Remember someone you have lost|Set a candle in the window|e|d|p
pet-friend|paw|Help a friend with their pet|Guard an ally's beast|m|d|s
airport|compass|Give someone a ride or meet them on arrival|Escort a traveler home|d|r|s
care-package|bag|Put together a care package|Send supplies to the front|d|w
reunion|users|Organize a get-together|Call the banners home|h|w
relationship-goal|crown|Rebuild or deepen an important relationship|Restore a ruined bridge, stone by stone|g|o`,
  creative: `
paint|palette|Paint something|Lay color upon the castle wall|d|d
code|hammer|Work on a coding project|Teach a golem a new trick|h|d
wood|hammer|Do some woodworking|Coax a shape out of oak|h|d
game-design|dice|Design part of a game|Draw the dungeon others will fear|d|d
sketchbook|palette|Fill a sketchbook page|Capture wild shapes in the field book|m|d
life-draw|eye|Draw something from life|Study the beast as it sits|m|d
color-study|palette|Try a new color palette|Mix a hue the court has not seen|e|d
digital-art|brush|Make digital art|Paint with bottled lightning|d|d
photo-walk|sun|Go on a photo walk|Hunt light instead of game|d|d
edit-photos|star|Edit a set of photos|Polish the captured crystals|m|d
video|eye|Film or edit a video|Weave a moving tapestry|h|d
short-story|quill|Write a scene or short story|Set a small world turning|d|d
poem-write|moon|Write a poem|Catch the moon in twelve lines|m|d
journal-art|book|Decorate a journal page|Illuminate the manuscript|m|d
novel|scroll|Add five hundred words to a longer work|March the saga onward|d|d
worldbuild|map|Invent a place, people or creature|Name an unnamed kingdom|m|d
song|lute|Write part of a song|Hum a tune nobody owns yet|d|d
sing|horn|Sing for fifteen minutes|Rattle the rafters|e|d
beat|lute|Make a beat or loop|Set the war drums rolling|m|d
new-song|lute|Learn a new song|Win a tune from a passing bard|d|w
knit|bow|Knit or crochet|Loop yarn like a patient spider|m|d
sew|quill|Sew something|Cut and stitch a new banner|d|d
embroider|star|Embroider|Trace constellations in thread|m|d
clay|cup|Make something with clay|Raise a vessel from river mud|d|d
origami|scroll|Fold origami|Teach paper to fly|e|d
model|shield|Build or paint a model or miniature|Muster a very small army|d|d
bricks|hammer|Build something with toy bricks|Raise a keep by hand|m|d
jewelry|star|Make jewelry|String beads for a queen|m|d
leather|boot|Work with leather, metal or resin|Shape stubborn things|h|d
print3d|hammer|Design or print a 3D object|Conjure an object from thread|d|d
electronics|star|Tinker with electronics|Wake a spark in the wire|d|d
upcycle|leaf|Turn something old into something new|Reforge a broken relic|d|w
card|heart|Make a card by hand|Craft a token of good will|e|r
collage|palette|Make a collage or mood board|Piece together a vision|m|d
calligraphy|quill|Practice calligraphy or lettering|Give each letter its armor|e|d
flowers|leaf|Arrange flowers or leaves|Compose with what grows|e|d
garden-design|tree|Plan a garden or a window box|Sketch a small paradise|m|w
bake|cup|Bake from scratch|Raise dough like a gentle spell|d|d
plate-art|plate|Plate a meal beautifully|Serve a feast for the eyes|q|d
dance-make|star|Make up a dance|Invent steps for no occasion|e|d
act|crown|Practice acting, improv or a voice|Wear another soul for a while|m|d
joke|horn|Write a joke|Sharpen the jester's tongue|q|d
website|compass|Work on a website or blog|Hang your shingle on the wide web|d|d
costume|shirt|Work on a costume|Stitch yourself a second self|h|d
share-work|eye|Show someone something you made|Carry the piece into daylight|m|d
critique|scroll|Get feedback on a creative piece|Let the guild inspect the blade|m|w
gallery|crown|Study a piece of art closely|Stand before the old masters|e|d
practice-drill|brush|Practice one creative skill on purpose|Strike the same nail a hundred times|m|d
clean-tools|brush|Clean and sort your creative tools|Oil the instruments of making|e|w
magnum-opus|crown|Finish a big creative project|Unveil the work of a lifetime, so far|g|o`,
  finance: `
savings-goal|star|Set a savings goal|Name the treasure you seek|m|w
expenses|scroll|Review last week's expenses|Read the quartermaster's report|m|w
plan-buy|compass|Plan a purchase before making it|Scout the market first|e|r
wait-day|clock|Wait a day before an unplanned purchase|Let the shiny thing prove itself|m|d
no-spend|shield|Have a no-spend day|Keep the coin purse closed|m|d
autopay|clock|Set up an automatic payment or reminder|Enchant the ledger to pay itself|m|w
bill-check|eye|Check a bill for mistakes|Audit the toll keeper|e|r
due-dates|map|List upcoming due dates|Mark the tribute days|e|w
pay-debt|sword|Make a planned payment on a debt|Strike a blow at the debt dragon|d|w
debt-plan|map|Make or update a debt payoff plan|Study the dragon's weak scales|h|w
credit-report|scroll|Check your credit report|Read what the realm writes of you|d|w
statement|eye|Look over a bank or card statement|Walk the ledger line by line|m|w
categories|chest|Sort your spending into categories|Give every coin a name|m|w
cash-count|chest|Count the coin jar|Weigh the dragon's small hoard|e|w
price-match|compass|Find a better price on something you already buy|Outfox a merchant|m|r
negotiate|horn|Ask for a lower rate on a bill|Haggle with the tower lords|d|w
insurance|shield|Review your insurance|Test the strength of your wards|d|w
benefits|star|Check for benefits you qualify for|Claim the crown's forgotten favor|d|w
tax-papers|scroll|Gather tax documents|Assemble the scrolls of tribute|d|w
taxes|crown|File your taxes|Settle with the crown for the year|h|w
expense-report|quill|Submit an expense or reimbursement claim|Recover coin spent in service|m|r
invoice|quill|Send an invoice or chase one|Remind a patron of the bargain|m|r|s
receipt-snap|star|Save a receipt when you get it|Bottle the proof|q|r
wallet|bag|Clean out your wallet or bag|Lighten the coin purse of paper|e|w
list-shop|scroll|Shop from a list and stick to it|March past the sweet-sellers|m|r
leftovers|plate|Eat leftovers instead of ordering in|Feast twice on one hunt|e|d
coffee-home|cup|Make coffee or tea at home|Brew your own potion|q|d
sell|bag|Sell something you no longer use|Trade old loot at market|m|r
repair-buy|hammer|Repair something instead of replacing it|Reforge before you buy steel|d|r
borrow|hand|Borrow or swap instead of buying|Trade favors, not coin|e|r
library-save|book|Use a free local resource|Drink from the public well|e|r
free-trial|x|Cancel a free trial before it renews|Slip out of the fairy bargain|e|r
fees|x|Find a fee you can avoid|Dodge the troll under the bridge|m|w
price-book|quill|Track the price of something you buy often|Map the merchant's tides|q|w
gift-budget|star|Plan ahead for gifts or holidays|Fill the festival chest early|m|w
sinking|chest|Plan for a cost you know is coming|Dig the moat before the flood|m|w
emergency|shield|Add to or plan an emergency fund|Raise the inner wall|m|w
retire|tree|Review your retirement plan|Plant an oak for old age|d|w
invest-learn|book|Read about investing|Study how the hoard grows|m|d
term|scroll|Learn one financial term|Learn a word of the coin tongue|q|d
fraud|shield|Check an account for anything odd|Look for goblin tracks|e|w
card-lock|shield|Turn on account alerts or extra sign-in security|Set a second lock on the vault|m|w
beneficiary|scroll|Review a beneficiary, will or key document|Set the succession in order|h|w
money-talk|users|Have a calm talk about money|Call a peaceful council of coin|d|w
teach-money|users|Teach someone a money skill|Train a young treasurer|m|w
giving|heart|Decide on giving that fits your budget|Set aside the generous share|m|w
income-idea|star|Explore an idea for extra income|Prospect a new vein|m|w
week-money|moon|Do a five minute money check-in|Peek under the vault door|q|d
year-review|map|Review your money year so far|Survey the whole kingdom|h|w
money-goal|crown|Reach a money goal you set|Plant your flag on the treasure hill|g|o`,
  explore: `
new-park|tree|Visit a new park|Enter an unmapped grove|d|d
explore-town|compass|Explore a town or neighborhood|Walk the lanes of a strange port|h|d
restaurant|cup|Try a new restaurant or food stall|Sample a far-off kitchen|m|w
geocache|chest|Go geocaching|Dig where the map says X|h|d
library|book|Visit a library|Enter the quiet cathedral of books|m|w
scenic-walk|sun|Take a scenic walk|Follow the prettiest road|m|d
sit-outside|leaf|Sit outside and notice five things|Keep still until the forest speaks|q|d
bench|tree|Find a new favorite bench or view|Claim a small throne|e|w
beach|rain|Visit a beach, lake or river|Walk where the land gives up|h|d
picnic|bag|Have a picnic|Feast on neutral ground|m|d
garden-visit|leaf|Visit a garden or greenhouse|Tour the druids' work|d|w
zoo|paw|Visit a zoo, aquarium or sanctuary|Meet the royal menagerie|h|w
gallery-visit|palette|Visit an art gallery|Walk the hall of painted windows|h|w
historic|shield|Visit a historic site|Stand where the chronicle happened|h|w
theater|crown|See a play, show or concert|Take a seat before the players|h|w
cinema|eye|See a film at the cinema|Enter the cave of moving light|d|w
market|bag|Wander a market or fair|Browse the bazaar without mercy|m|w
bookstore|book|Browse a bookstore or record shop|Lose an hour among the relics|m|w
festival|horn|Attend a festival or cultural event|Dance at another people's fire|h|w
transit|compass|Ride a bus, train or ferry somewhere new|Board the great iron worm|d|d
drive|compass|Take a scenic drive|Let the road choose|m|d|s
day-trip|map|Take a day trip|There and back by nightfall|h|w
overnight|moon|Spend a night somewhere new|Sleep under unfamiliar stars|h|w
camp|hearth|Go camping, even in the backyard|Pitch the tent, tame the fire|h|w
sunrise-spot|sun|Watch the sky from a high place|Hold the watchtower at dawn|d|d
stargaze|star|Find a constellation by name|Greet an old hunter in the sky|e|d
moon|moon|Notice the phase of the moon|Consult the silver clock|q|d
birds|leaf|Identify a bird, plant or tree|Learn one true name|e|d
rocks|chest|Collect a leaf, stone or shell|Pocket a small treasure|q|d
tide|drop|Follow a stream or shoreline|Trace the water's old path|m|d
rain-walk|rain|Go out in the rain or snow on purpose|Befriend the weather|e|d
mural|palette|Find street art or a statue|Read the walls of the city|e|d
architecture|home|Look closely at an interesting building|Judge the masons' work|q|d
side-street|map|Walk down a street you have never taken|Test a crooked alley|e|d
no-map|compass|Find your way without a map app|Navigate by nerve|m|d
virtual-tour|eye|Take a virtual tour of a museum or place|Travel by crystal ball|e|d
map-browse|map|Pick a place on a map and learn about it|Send your mind ahead as a scout|e|d
travel-doc|scroll|Read or watch something about another culture|Study the customs of far courts|m|d
world-dish|cup|Cook or taste a dish from another country|Let the spice road come to you|d|w
world-music|lute|Listen to music from another part of the world|Tune in to a distant campfire|e|d
phrase|horn|Learn to say hello in a new language|Earn a smile in a far port|q|d
wishlist|star|Write a list of places you want to go|Chart the someday lands|e|w
local-tour|users|Take a tour or be a tourist where you live|See the home keep with new eyes|h|w
new-class|hammer|Try a class you know nothing about|Wander into the wrong guild hall|h|w
new-genre|book|Try a genre you never pick|Open the door with no sign|m|w
flavor|cup|Order or make something you have never had|Drink the unlabeled potion, wisely|e|d
accessible|hand|Scout an accessible or easy route for an outing|Send scouts before the caravan|e|w
memory-map|quill|Write about somewhere you have been|Ink a place into the atlas|e|d
souvenir|bag|Print or display a photo from a trip|Hang the trophy of a journey|e|w
grand-trip|crown|Take a trip you have dreamed about|Reach the edge of your own map|g|o`,
  community: `
event-help|users|Support a community event|Raise tents for the village fair|h|w
coworker|hand|Help a coworker or classmate|Lend your sword arm at the forge|m|d
food-bank|bag|Give food to a pantry or food bank|Fill the village granary|d|w
clothes-drive|shirt|Donate clothes or linens|Send warm cloaks where winter bites|d|w
books-donate|book|Donate or pass on books|Let the stories travel|m|w
toys|star|Donate toys, games or school supplies|Arm the young with wonder|m|w
shelter-animals|paw|Help at an animal shelter|Tend the orphaned beasts|h|w
foster|paw|Foster or socialize an animal|Give a stray a temporary castle|h|d|s
park-clean|tree|Join a park or beach cleanup|March on the plastic horde|h|w
plant-tree|tree|Plant a tree or native plants|Leave shade for strangers|h|w
community-garden|leaf|Work in a community garden|Dig beside the villagers|d|d
bird-feeder|leaf|Fill a bird feeder or set out water|Pay tribute to the sky folk|q|d|s
pollinator|sun|Do something kind for bees or butterflies|Sign a treaty with the bees|m|w
compost|leaf|Compost food scraps|Feed the ground that feeds you|q|d
reuse|cup|Use a reusable bag, cup or bottle|Carry your own vessel|q|r
waste-free|shield|Get through a day with almost no waste|Leave no trail behind you|m|d
walk-instead|boot|Walk, roll or share a ride instead of driving|Spare the realm some smoke|m|d
energy|sun|Cut some energy or water use at home|Bank the realm's fires|q|d
shop-elder|bag|Run an errand for someone|Ride out in another's stead|d|d
meal-give|cup|Cook for someone who needs it|Carry a pot across the lane|h|d
snow-neighbor|star|Clear a neighbor's path or bins|Open the road for two|d|d|s
lift|hand|Help someone carry something|Take one end of the burden|q|r
door|home|Hold a door or give up your seat|Yield the bridge with grace|q|r
directions|compass|Help someone find their way|Point the lost toward the gate|q|r
queue|clock|Let someone go ahead of you|Wave the weary through|q|r
welcome-new|sun|Welcome someone new|Greet the traveler at the gate|e|d
new-neighbor|users|Meet a neighbor you do not know|Learn who holds the next tower|m|d
check-neighbor|heart|Check on a neighbor who lives alone|Make sure the far lantern is lit|e|d
tutor|book|Tutor someone for free|Teach a squire their letters|h|d
read-kids|book|Read to children at a school or library|Enchant a very small crowd|d|w
coach|horn|Coach or help run a youth activity|Train the next watch|h|d
skill-share|hammer|Share a skill with your community|Open the workshop door|h|w
fix-for|hammer|Fix something for somebody|Mend a neighbor's gate|d|d
tech-help|star|Help someone with technology|Explain the crystal to an elder|m|d
translate|scroll|Help someone read, translate or fill a form|Lend your tongue and pen|m|d
open-source|hammer|Contribute to an open project or wiki|Add a stone to the common tower|d|d
vote|shield|Vote or register to vote|Cast your stone in the council urn|h|w
civic|scroll|Write to a representative|Petition the high seat|m|w
survey|quill|Answer a community survey|Speak when the heralds ask|e|w
petition|quill|Learn about a local issue|Hear both sides at the well|e|d
fundraise|chest|Help with a fundraiser|Pass the helm for a good cause|d|w
charity-event|boot|Take part in a charity walk or event|March under a kinder banner|h|w
report-hazard|horn|Report a hazard or something broken|Warn the watch of a loose stone|q|r
lost-found|bag|Return something that was lost|Restore a fallen glove to its knight|e|r
thank-worker|heart|Thank a worker who keeps things running|Salute the night watch|q|r
card-send|quill|Write to someone in hospital, care or service|Send courage by courier|m|w
little-library|book|Leave a book in a little free library|Hide a gift for a stranger|e|w
first-aid-kit|heart|Learn how to help in an emergency|Know what to do when the bells ring|d|w
donor|hand|Sign up as an organ or marrow donor|Pledge the rarest gift|m|w|p
cause|crown|Lead or finish a big community project|Leave the village better than you found it|g|o`,
};
const EFFORT = { q: 'quick', e: 'easy', m: 'moderate', d: 'demanding', h: 'heroic', g: 'grand' };
const SCHEDULE = { d: 'daily', w: 'weekly', r: 'repeat', o: 'once' };
export const CATALOG = Object.entries(LIST).flatMap(([cat, rows]) => rows.trim().split('\n').map(row => {
  const [id, icon, name, flavor, effort, schedule, flags = ''] = row.split('|');
  return { id: `${cat}-${id}`, cat, icon, name, flavor, effort: EFFORT[effort], schedule: SCHEDULE[schedule], cooldown: 120, max: 2, pinned: false, private: flags.includes('p'), ...(flags && { some: true }) };
}));
export const CATALOG_BY_ID = Object.fromEntries(CATALOG.map(a => [a.id, a]));
