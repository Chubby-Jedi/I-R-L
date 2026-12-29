// The big catalog. Every activity here is searchable and can be logged at any time.
// They stay out of the save until a player edits or pins one, so saves stay small.
// One line per activity: id | icon | name | fantasy description | effort | how often it pays | flags
//   effort: q quick, e easy, m moderate, d demanding, h heroic, g grand goal
//   how often: d once a day, r2 up to twice a day, f3 up to three times a week, w once a week, m once a month,
//              q once every three months, y once a year, o one time only
//   flags: s suits only some people (a pet, a car, a potter's wheel), so it is suggested only after they have done it
//          n done when life calls for it (an interview, a stain), so it is never suggested
//          M may also be suggested as a monthly quest
//          p private, so it is never shared and never suggested
// An id is final once released: history and saves refer to it.
const LIST = {
  home: `
sheets|bed|Change the bedding|Fresh linens for the war camp|m|w
groceries|bag|Do the grocery run|Restock the larder before the siege|m|f2
car-wash|rain|Wash the car|Groom the iron steed|d|m|s
vehicle-inside|bag|Clear out the inside of the car|Evict the goblins from the carriage|m|m|s
mow|leaf|Mow the lawn|Level the rebel grass|h|w|s
rake|leaf|Rake up fallen leaves|Gather what autumn dropped|d|w|s
weeds|leaf|Pull weeds for a while|Root out the invaders|m|f2|s
snow|star|Shovel snow or clear ice|Dig the gate out of winter|h|r2|s
closet|chest|Organize a closet|Tame the wardrobe beast|d|q
bulb|sun|Change a light bulb|Relight a dead torch|q|q|n
fridge|chest|Clean out the fridge|Purge the frozen crypt|d|m
freezer|chest|Take stock of the freezer|Chart the ice caves|m|m
mop|broom|Mop the floors|Drown the dust for good|m|w
sweep|broom|Sweep the entryway|Clear the drawbridge|q|f3
windows|rain|Wash the windows|Let the realm back in|d|q
oven|hearth|Scrub the oven|Descend into the dragon's mouth|d|m
microwave|hearth|Wipe out the microwave|Scour the tiny furnace|q|w
stovetop|hearth|Clean the stovetop|Polish the forge plate|e|f3
toilet|rain|Clean the toilet|Face the throne of dread|e|w
tub|drop|Scrub the shower or tub|Restore the marble baths|m|w
mirrors|star|Wipe the mirrors clean|Clear the scrying glasses|q|w
baseboards|brush|Dust the baseboards|Sweep the edges of the map|m|m
ceiling-fan|broom|Dust the ceiling fan or light fixtures|Knock cobwebs from the chandelier|e|m
shelves|broom|Dust the shelves|Free the relics from grey sleep|e|w
fold|shirt|Fold and put away clean clothes|End the reign of Mount Laundry|m|f3
iron|shirt|Iron or steam something|Press the banners flat|e|f2|n
mend|quill|Sew a button or mend a tear|Stitch the battle standard|m|f2|n
stain|drop|Treat a stubborn stain|Lift an old curse from the cloth|e|f2|n
junk-drawer|chest|Sort the junk drawer|Plunder the drawer of mysteries|m|q
pantry|bag|Organize the pantry|Set the provisions in ranks|d|q
expired|x|Toss expired food or medicine|Banish the spoiled potions|e|m
meal-prep|cup|Prep meals for the week|Provision the whole company|h|w
menu|scroll|Plan the week's meals|Write the feast rolls|m|w
lunches|bag|Pack lunches for tomorrow|Ready the travel rations|e|f5
water-filter|drop|Change a water or air filter|Cleanse the spring at its source|e|q
smoke-alarm|shield|Test the smoke alarms|Wake the sentries|q|m
hinge|hammer|Silence a squeaky door|Bribe the noisy gate|q|q|n
drain|rain|Clear a slow drain|Free the river serpent|m|m|n
furniture|hammer|Assemble a piece of furniture|Decipher the runes of flat timber|h|m|n
hang|hammer|Hang a picture or shelf|Mount a trophy in the hall|m|m|n
paint-wall|brush|Paint a wall or touch one up|Give the keep new colors|h|q|n
declutter|bag|Clear ten things you no longer need|Lighten the caravan|m|w
surface|plate|Clear off one cluttered surface|Reclaim the lost table|q|d
shoes|boot|Tidy the shoes by the door|Line up the marching boots|q|d
evening-reset|moon|Do a ten minute evening reset|Bank the fires for the night|e|d
houseplant|leaf|Repot or prune a houseplant|Give a green friend room to grow|m|m|s
trash-bins|bag|Wash out the trash bins|Exorcise the refuse barrels|m|m
pet-area|paw|Clean a pet's bed, litter or tank|Tidy the beast's lair|m|w|s
emergency-kit|shield|Check your emergency supplies|Inspect the siege stores|m|q
whole-home|crown|Finish a whole-home deep clean or big repair|Restore the castle to glory|g|o`,
  health: `
bike|compass|Go for a bike ride|Ride the two-wheeled steed|h|f4
swim|rain|Go for a swim|Cross the lake of trials|h|f4
yoga|leaf|Do a yoga session|Bend like the river reed|d|f5
sport|star|Play a sport|Enter the arena games|h|f3
run|boot|Go for a run or jog|Outpace the messenger hawk|h|f4
seated-workout|sword|Do a seated workout|Train from the war throne|d|f5
wheel|compass|Go for a roll in your wheelchair or on wheels|Take the chariot out|m|d|s
physio|heart|Do your physical therapy exercises|Follow the healer's drills|m|r2|p
mobility|bow|Work on your mobility for ten minutes|Oil the hinges of the armor|e|d
balance|star|Practice balance|Stand upon the narrow wall|q|d
core|shield|Do a core workout|Fortify the inner wall|m|f4
pushups|sword|Do a set of push-ups, any style|Push the ground away|q|d
squats|hammer|Do a set of squats or chair stands|Rise from the throne again and again|q|d
plank|shield|Hold a plank|Become the drawbridge|q|d
dance|lute|Dance for a few songs|Shake dust from the ballroom|e|d
jump-rope|star|Jump rope|Hop the serpent's tail|m|f4
class|users|Take a fitness class|Drill with the garrison|h|f3|s
martial|sword|Practice a martial art|Study the forms of the old masters|h|f3|s
climb|bow|Go climbing or bouldering|Scale the outer wall|h|f3|s
row|drop|Row or paddle|Pull the longship oars|h|f3|s
skate|star|Skate, ski or board|Glide the frozen pass|h|f3|s
active-game|crown|Play an active game with kids or friends|Win a grand game of chase|m|d
steps|boot|Reach your own step or movement goal|Meet the day's march|m|d
walk-lunch|sun|Take a short walk after a meal|Stroll the ramparts after the feast|e|r2
move-break|clock|Get up and move after sitting a while|Leave the war table|q|r2
posture|shield|Fix your posture or seat setup|Sit like a monarch|q|r2
warmup|sun|Warm up before you exercise|Wake the muscles gently|q|d|n
cooldown|moon|Cool down after you exercise|Let the forge settle|q|d|n
foam-roll|hammer|Use a foam roller or massage sore spots|Work out the battle knots|e|f5|s
eyes|eye|Rest your eyes from close work|Look to the far horizon|q|r2
fruit|leaf|Eat a piece of fruit|Pick from the orchard of plenty|q|r2
protein|plate|Eat a balanced plate|Feast like a wise knight|e|r2
new-veg|leaf|Try a vegetable you rarely eat|Taste the strange green relic|e|w
no-soda|cup|Swap a sugary drink for water|Refuse the goblin brew|q|d
slow-meal|cup|Eat a meal slowly, away from screens|Dine without the scrying glass|e|d
snack|bag|Prepare a healthy snack|Pack the ranger's trail mix|q|d
refill|drop|Fill a water bottle to take along|Fill the flask at dawn|q|d
prescription|drop|Take prescribed medication as directed|Honor the healer's orders|q|r2|p
refill-rx|scroll|Refill a prescription|Restock the healing vials|e|m|p
pill-box|chest|Fill your pill organizer|Sort the vials for the week|e|w|p
dentist|star|See the dentist|Let the bone-smith inspect the gate|h|q|p
eye-exam|eye|Get your eyes checked|Test the watchman's sight|h|y|p
vaccine|shield|Get a vaccine or health screening|Take the warding charm|h|q|p
symptoms|quill|Note how your body feels today|Keep the healer's log|q|d|p
sunscreen|sun|Put on sunscreen|Raise the sun ward|q|d
hands|hand|Wash your hands before a meal|Cleanse the gauntlets|q|r3
smoke-free|leaf|Go a day without a habit you are quitting|Deny the old curse its due|h|d|p
less-drink|cup|Choose an alcohol-free evening|Pass on the tavern's dark ale|m|d|p
workout-plan|map|Plan your week of movement|Draw up the training rolls|e|w
fitness-goal|crown|Reach a fitness goal you set|Win the tournament of your own making|g|o`,
  growth: `
course|crown|Complete a full course|Graduate from the tower of masters|g|o
instrument|lute|Practice an instrument|Teach your hands an old song|d|d|s
flashcards|scroll|Review flashcards|Drill the runes until they stick|e|d
vocab|quill|Learn five new words|Add five names to the lexicon|e|d
speak-language|horn|Have a conversation in another language|Parley with a distant court|d|f3|s
language-show|eye|Watch something in a language you are learning|Eavesdrop on foreign bards|m|f3|s
documentary|eye|Watch a documentary|Gaze into the crystal archive|d|f2
lecture|users|Watch or attend a lecture or talk|Sit in the hall of scholars|d|f2
article|scroll|Read a long article to the end|Finish a traveler's report|e|d
chapter|book|Finish a chapter of a book|Turn the page on another age|m|d
finish-book|book|Finish a book|Close a mighty tome|h|w
audiobook|horn|Listen to an audiobook|Let the storyteller ride along|m|d
read-aloud|book|Read aloud to someone|Tell the tale by lantern light|m|d
poem|quill|Read a poem twice|Taste a verse slowly|q|f3
library-book|book|Pick your next book|Choose a tome from the endless shelf|q|m
teach-back|users|Explain something you learned to someone|Pass the torch while it burns|e|f3
summary|scroll|Write a one page summary of what you studied|Condense the scroll|d|f3
practice-test|shield|Take a practice test|Spar before the true duel|d|f3|n
exam|crown|Sit an exam or assessment|Stand before the council of examiners|h|f3|n
math|star|Solve a few math or logic problems|Unpick the wizard's lock|m|d
puzzle|star|Finish a crossword, sudoku or puzzle|Outwit the sphinx|m|d
chess|crown|Study or play a game of chess or strategy|Move armies on the little board|m|f3
typing|quill|Practice typing|Quicken the scribe's fingers|e|f5
shortcut|hammer|Learn a new shortcut or tool feature|Find the secret lever|q|w
code-lesson|hammer|Work through a coding lesson|Study the grammar of golems|d|f5|s
first-aid|heart|Learn a first aid skill|Train with the field medics|d|q
knots|bow|Learn to tie a new knot|Master the sailor's riddle|e|m
cook-technique|cup|Learn a cooking technique|Learn one of the kitchen's secrets|m|m
map-skill|map|Learn to read a map or use a compass|Trust the needle, not the crowd|m|q
history|scroll|Learn about a moment in history|Consult the chronicle of kings|e|f3
science|star|Learn how something works|Open the clockwork and look inside|e|f3
local-history|tree|Learn the history of where you live|Ask the old stones|m|q
news|horn|Read a balanced news report|Hear the heralds of two kingdoms|e|d
perspective|eye|Read a view you disagree with, fairly|Visit the rival's library|m|w
question|quill|Look up something you wondered about|Chase a question to its den|q|d
mentor-meet|users|Meet with a mentor or tutor|Climb to the hermit's cave|d|w|s
study-group|users|Join a study group|Rally the scholars' guild|d|f2|s
study-plan|map|Make a study plan|Chart the climb to the tower|m|m
study-space|sun|Set up a space for learning|Light the study lantern|e|q
notes-tidy|chest|Organize your notes|Bind loose pages into a book|m|m
habit-review|clock|Review how a habit is going|Read your own footprints|e|w
strength-list|star|Write down three things you do well|Count your own banners|q|w
mistake|shield|Learn from a mistake without beating yourself up|Turn a scar into a lesson|m|w|n
fear|sword|Do something small that scares you|Step past the torchlight|d|w
speech|horn|Practice speaking in front of others|Address the great hall|d|m
workshop|hammer|Attend a workshop|Apprentice for a day|h|m
memorize|moon|Memorize a verse, speech or list|Carve words into memory|m|m
teach-self|bow|Spend an hour on something you are new to|Be gloriously bad at a new craft|h|w
book-club|users|Discuss a book with someone|Debate the meaning of the prophecy|m|m
certification|crown|Earn a certificate, license or degree|Receive the seal of mastery|g|o`,
  work: `
appointment|clock|Attend an appointment|Arrive when the bell tolls|m|r2|n
schedule-appt|quill|Schedule an appointment you need|Send word to the chamberlain|e|f3|n
email-reply|scroll|Answer an email you have been avoiding|Break the seal on a feared letter|e|d
post-office|bag|Go to the post office or send a parcel|Hand a package to the couriers|m|f2|n
renew|shield|Renew a document or license|Refresh the royal seal|d|q|n
project|crown|Finish a major project|Raise the tower's final stone|g|o
project-step|hammer|Finish one step of a big project|Lay one course of stone|d|d
break-down|map|Break a big task into small steps|Cut the giant down to size|e|f3
start|sword|Work on something for just five minutes|Draw the blade, see what happens|q|r2
two-minute|clock|Clear three two-minute tasks|Swat the gnats|e|d
form|scroll|Fill out a form|Survive the bureaucrat's maze|m|f3|n
phone-call|horn|Make a phone call you have been putting off|Sound the dreaded horn|m|f3
deadline|clock|Turn something in before it is due|Beat the hourglass|m|f3|n
calendar|map|Update your calendar|Mark the moons ahead|e|f3
reminders|horn|Set a reminder for something important|Post a sentry on the day|q|d
priorities|star|Pick your top three for the day|Choose three banners to follow|q|d
shutdown|moon|End the work day on purpose|Lower the portcullis on labor|q|d
week-review|scroll|Review how your week went|Debrief the campaign|m|w
month-plan|map|Plan the month ahead|Set pieces on the great map|m|m
no-phone|shield|Work an hour without checking your phone|Lock the imp in its box|d|r2
meeting-prep|scroll|Prepare for a meeting|Study the terrain before council|m|f3|n
meeting|users|Take part in a meeting|Hold your seat at the round table|m|r2|n
follow-up|quill|Follow up on something you are waiting for|Send a second raven|q|d
say-no|x|Say no to something you cannot take on|Close the gate with courtesy|m|f2|n
delegate|users|Ask for help or hand off a task|Share the weight of the ram|e|f3
tabs|x|Close the tabs you do not need|Seal forty tiny portals|q|f3
desktop|chest|Clear your computer desktop|Sweep the scribe's table|e|m
backup|shield|Back up your important files|Copy the archive to a second vault|m|m
passwords|shield|Strengthen a weak password|Change the lock on the vault|e|m|p
unsubscribe|x|Unsubscribe from junk email|Dismiss the false heralds|e|m
photos|chest|Sort your photos|Order the hall of portraits|m|m
scan|scroll|Scan or file an important paper|Preserve a scroll from the damp|e|m
resume|quill|Update your resume or portfolio|Rewrite the ballad of your deeds|d|q
apply|scroll|Apply for a job, program or grant|Offer your sword to a new court|h|f5|n
interview|crown|Do an interview|Stand tall in the throne room|h|f3|n
network|hand|Reach out to a professional contact|Send greetings to another guild|e|w
presentation|horn|Give a presentation|Hold the hall's attention|h|f2|n
draft|quill|Finish a first draft|Pin the wild words down|h|f3|n
proofread|eye|Proofread something carefully|Hunt the hidden typos|m|f3|n
commute|boot|Get where you need to be on time|Reach the gate before it shuts|e|f5|n
bag-ready|bag|Pack your bag the night before|Ready the saddlebags|q|f5
clothes-ready|shirt|Lay out tomorrow's clothes|Set the armor on its stand|q|f5
return-item|bag|Return something you borrowed or bought|Restore a relic to its owner|e|f2|n
official-office|crown|Visit a government or service office|Petition the crown in person|d|m|n
appliance-call|hammer|Arrange a repair or a service visit|Summon the guild of fixers|e|f2|n
childcare-logistics|users|Sort out school, care or family logistics|Command the royal household|m|d|s
shift|hammer|Finish a full shift or work day|Stand the whole watch|h|f6|n
batch|clock|Batch similar chores and finish them together|Strike many foes with one swing|d|f2
template|scroll|Make a checklist or template to save time later|Forge a tool that forges tools|m|m
career-goal|crown|Reach a major work or school milestone|Be knighted for long service|g|o`,
  self: `
relax|cup|Make time to relax|Put your boots up by the hearth|e|d
full-sleep|moon|Get a full night of sleep|Sleep as deep as a dragon|m|d
bath|drop|Take a long bath or foot soak|Soak in the enchanted springs|m|f2
floss|brush|Floss|Clear the narrow passes|q|d
face-wash|drop|Wash your face|Wipe away the road dust|q|r2
hair|brush|Wash or style your hair|Comb the royal mane|e|f3
nails|hand|Trim or paint your nails|Sharpen and shine the claws|e|w
shave|brush|Shave or groom|Trim the hedge maze|e|f5
moisturize|drop|Moisturize dry skin|Oil the leather|q|d
dress|shirt|Get dressed for the day|Don the day's armor|q|d
nice-outfit|star|Wear something that makes you feel good|Dress for your own parade|q|f3
gratitude|heart|Write down three good things|Count tonight's small treasures|q|d
breathing|leaf|Take ten slow breaths|Let the storm pass through|q|r2
body-scan|moon|Do a body scan or guided relaxation|Walk the lantern through every room|e|d
nap|moon|Take a short nap|Doze like the castle cat|e|f3
quiet|leaf|Sit in silence for ten minutes|Hear the forest think|e|d
music-listen|lute|Listen to an album or playlist you love|Hire a bard for the evening|e|d
stretch-bed|sun|Stretch before getting out of bed|Uncoil like a waking wyrm|q|d
wind-down|moon|Do a wind-down routine before bed|Dim the lanterns one by one|e|d
phone-bed|shield|Keep your phone out of the bedroom|Bar the imp from your chamber|m|d
caffeine|cup|Skip caffeine late in the day|Decline the wakefulness potion|q|d
screen-break|eye|Take a twenty minute screen break|Look up from the crystal ball|e|r2
social-fast|x|Go a day without social media|Silence the thousand criers|d|w
notifications|horn|Turn off notifications you do not need|Mute the smaller heralds|q|m
tea|cup|Enjoy a hot drink with no distractions|Hold a warm cup and do nothing|q|d
bake-treat|cup|Make yourself a treat|Bake something fit for a hero|m|w
reread|book|Reread or rewatch an old favorite|Return to a well-loved realm|m|d
play-game|crown|Play a game just for fun|Go adventuring in another world|m|d
cry|rain|Let yourself feel something fully|Let the rain fall when it must|m|d|p
therapy|heart|Go to therapy or counseling|Seek the wise one's fire|h|w|p
support|users|Reach out when you are struggling|Light the signal beacon|d|d|p
coping|shield|Use a coping skill that works for you|Raise the shield you built|e|r2|p
boundary|shield|Hold a boundary|Guard your own gate|m|d|p
kind-self|heart|Speak kindly to yourself|Be your own bannerman|q|d
forgive|leaf|Let go of something small|Set down a stone you carried|m|w|n
mood|sun|Check in with your mood|Read the weather within|q|d
worry-list|quill|Write your worries down|Trap the shadows on paper|e|f3
day-off|sun|Take a day off from productivity|Declare a holiday in the realm|m|w
pajamas|bed|Have a slow, cozy morning|Let the sun climb without you|e|w
solo-date|star|Take yourself somewhere you like|Escort a very fine companion: you|d|w
fresh-air|leaf|Open a window or step outside for air|Let the wind in|q|d
tidy-nook|bed|Make your resting place more comfortable|Feather the nest|e|w
clean-glasses|eye|Clean your glasses, aids or devices|Polish the seeing stones|q|d|s
haircut|star|Get a haircut|Visit the royal barber|m|m|n
massage|hand|Give yourself a hand or neck massage|Loosen the helmet strap|q|f3
sunrise|sun|Watch the sunrise or sunset|Attend the sky's own ceremony|e|f3
affirm|horn|Say one thing you are proud of out loud|Sing a line of your own ballad|q|d
comfort-kit|chest|Put together a comfort kit for hard days|Stock the healing satchel|m|q
vision|star|Write about the life you want|Sketch the kingdom to come|m|q
self-goal|crown|Keep a self-care promise for a whole season|Tend the inner garden till it blooms|g|o`,
  social: `
call-family|horn|Call a family member|Send word to the old hearth|m|f3
dinner-friends|cup|Have dinner with friends|Fill the long table|d|f2
family-game|crown|Hold a family game night|Convene the tournament of kin|d|w
reconnect|users|Reconnect with a friend you miss|Relight a distant beacon|d|w
gathering|users|Attend a social gathering|Appear at the great feast|d|f2
video-call|eye|Have a video call|Speak through the scrying pool|m|f3
voice-note|horn|Send a voice message|Whisper to the wind-courier|q|d
letter|quill|Write a letter or postcard|Seal your words in wax|m|w
birthday|star|Remember a birthday|Honor a name-day|q|d|n
gift|bag|Give a homemade or thoughtful gift|Bestow a token of favor|m|m
host|hearth|Host people at your place|Throw open the castle doors|h|m
coffee|cup|Catch up over coffee or tea|Trade tales at the tavern|m|f2
walk-friend|boot|Go for a walk with someone|Patrol with a companion|m|f3
workout-friend|sword|Exercise with someone|Spar with a sworn ally|d|f3
cook-together|cup|Cook with someone|Share the cauldron|d|f2
movie-night|star|Watch a movie together|Gather round the moving tapestry|m|w
date|heart|Plan or go on a date|Court beneath the lanterns|d|f2|s
partner-time|heart|Give a loved one your full attention|Set down the sword and listen|m|f5|s
kids-play|paw|Play with a child|Serve in the pillow fort guard|m|d|s
bedtime-story|moon|Tell or read a bedtime story|Close the day with a legend|e|d|s
elders|tree|Spend time with an older relative or neighbor|Sit with the keepers of memory|d|w
ask-story|scroll|Ask someone for a story from their past|Open a living chronicle|e|w
hug|heart|Give a hug to someone who wants one|Lock shields, gently|q|d
apologize|hand|Apologize for something|Mend a cracked oath|m|f2|n
hard-talk|shield|Have an honest, difficult talk|Cross the burning bridge together|h|w|n
forgive-friend|leaf|Make peace with someone|Bury the hatchet, map the spot|d|m|n
encourage|horn|Cheer someone on|Beat the drum for an ally|q|d
celebrate-win|trophy|Celebrate someone else's win|Raise a cup to another's glory|e|f3
photo-share|star|Share a photo or memory with someone|Send a portrait by raven|q|f3
invite|scroll|Invite someone to do something|Send out the summons|q|w
group-chat|users|Reply to messages you owe|Answer the waiting ravens|e|f5
plan-visit|map|Plan a visit or a trip to see someone|Chart the road to a friend|m|m
visit|home|Visit someone at home|Knock on a friendly gate|d|w
club|users|Go to a club, team or hobby group|Meet with your guild|d|f2|s
online-game|crown|Play online with friends|Raid beyond the veil together|m|f3|s
tabletop|dice|Play a board, card or tabletop game|Roll bones with the party|d|d
sing-together|lute|Sing or play music with others|Join the tavern chorus|m|w
introduce|hand|Introduce two people who should meet|Forge an alliance|e|m
names|quill|Learn and use someone's name|Remember the guard's true name|q|f3|n
small-talk|sun|Chat with someone you usually pass by|Trade a word at the crossroads|q|d
phone-away|shield|Keep your phone away during a conversation|Hood the falcon at the table|e|d
ask-how|heart|Ask someone how they really are|Look past the visor|e|f3
include|hand|Include someone who was left out|Make room at the fire|e|f2|n
tradition|tree|Keep or start a tradition|Light the yearly bonfire|m|m
memory|moon|Remember someone you have lost|Set a candle in the window|e|d|p
pet-friend|paw|Help a friend with their pet|Guard an ally's beast|m|f3|s
airport|compass|Give someone a ride or meet them on arrival|Escort a traveler home|d|f2|s
care-package|bag|Put together a care package|Send supplies to the front|d|m
reunion|users|Organize a get-together|Call the banners home|h|q
relationship-goal|crown|Rebuild or deepen an important relationship|Restore a ruined bridge, stone by stone|g|o`,
  creative: `
paint|palette|Paint something|Lay color upon the castle wall|d|d
code|hammer|Work on a coding project|Teach a golem a new trick|h|f5|s
wood|hammer|Do some woodworking|Coax a shape out of oak|h|f3|s
game-design|dice|Design part of a game|Draw the dungeon others will fear|d|f3|s
sketchbook|palette|Fill a sketchbook page|Capture wild shapes in the field book|m|f4
life-draw|eye|Draw something from life|Study the beast as it sits|m|f3
color-study|palette|Try a new color palette|Mix a hue the court has not seen|e|w
digital-art|brush|Make digital art|Paint with bottled lightning|d|f5|s
photo-walk|sun|Go on a photo walk|Hunt light instead of game|d|f2
edit-photos|star|Edit a set of photos|Polish the captured crystals|m|w|s
video|eye|Film or edit a video|Weave a moving tapestry|h|f3|s
short-story|quill|Write a scene or short story|Set a small world turning|d|f3
poem-write|moon|Write a poem|Catch the moon in twelve lines|m|f3
journal-art|book|Decorate a journal page|Illuminate the manuscript|m|f3
novel|scroll|Add five hundred words to a longer work|March the saga onward|d|d|s
worldbuild|map|Invent a place, people or creature|Name an unnamed kingdom|m|w
song|lute|Write part of a song|Hum a tune nobody owns yet|d|f3|s
sing|horn|Sing for fifteen minutes|Rattle the rafters|e|d
beat|lute|Make a beat or loop|Set the war drums rolling|m|f3|s
new-song|lute|Learn a new song|Win a tune from a passing bard|d|m|s
knit|bow|Knit or crochet|Loop yarn like a patient spider|m|d|s
sew|quill|Sew something|Cut and stitch a new banner|d|f3|s
embroider|star|Embroider|Trace constellations in thread|m|d|s
clay|cup|Make something with clay|Raise a vessel from river mud|d|f2|s
origami|scroll|Fold origami|Teach paper to fly|e|w
model|shield|Build or paint a model or miniature|Muster a very small army|d|f3|s
bricks|hammer|Build something with toy bricks|Raise a keep by hand|m|f2
jewelry|star|Make jewelry|String beads for a queen|m|f2|s
leather|boot|Work with leather, metal or resin|Shape stubborn things|h|f2|s
print3d|hammer|Design or print a 3D object|Conjure an object from thread|d|f2|s
electronics|star|Tinker with electronics|Wake a spark in the wire|d|f2|s
upcycle|leaf|Turn something old into something new|Reforge a broken relic|d|m
card|heart|Make a card by hand|Craft a token of good will|e|w
collage|palette|Make a collage or mood board|Piece together a vision|m|m
calligraphy|quill|Practice calligraphy or lettering|Give each letter its armor|e|f3
flowers|leaf|Arrange flowers or leaves|Compose with what grows|e|w
garden-design|tree|Plan a garden or a window box|Sketch a small paradise|m|q
bake|cup|Bake from scratch|Raise dough like a gentle spell|d|w
plate-art|plate|Plate a meal beautifully|Serve a feast for the eyes|q|w
dance-make|star|Make up a dance|Invent steps for no occasion|e|w
act|crown|Practice acting, improv or a voice|Wear another soul for a while|m|f3|s
joke|horn|Write a joke|Sharpen the jester's tongue|q|f3
website|compass|Work on a website or blog|Hang your shingle on the wide web|d|f3|s
costume|shirt|Work on a costume|Stitch yourself a second self|h|f3|s
share-work|eye|Show someone something you made|Carry the piece into daylight|m|w
critique|scroll|Get feedback on a creative piece|Let the guild inspect the blade|m|m
gallery|crown|Study a piece of art closely|Stand before the old masters|e|w
practice-drill|brush|Practice one creative skill on purpose|Strike the same nail a hundred times|m|d
clean-tools|brush|Clean and sort your creative tools|Oil the instruments of making|e|m
magnum-opus|crown|Finish a big creative project|Unveil the work of a lifetime, so far|g|o`,
  finance: `
savings-goal|star|Set a savings goal|Name the treasure you seek|m|q
expenses|scroll|Review last week's expenses|Read the quartermaster's report|m|w
plan-buy|compass|Plan a purchase before making it|Scout the market first|e|w|n
wait-day|clock|Wait a day before an unplanned purchase|Let the shiny thing prove itself|m|f2
no-spend|shield|Have a no-spend day|Keep the coin purse closed|m|f3
autopay|clock|Set up an automatic payment or reminder|Enchant the ledger to pay itself|m|q
bill-check|eye|Check a bill for mistakes|Audit the toll keeper|e|m
due-dates|map|List upcoming due dates|Mark the tribute days|e|m
pay-debt|sword|Make a planned payment on a debt|Strike a blow at the debt dragon|d|m|s
debt-plan|map|Make or update a debt payoff plan|Study the dragon's weak scales|d|q|s
credit-report|scroll|Check your credit report|Read what the realm writes of you|d|q
statement|eye|Look over a bank or card statement|Walk the ledger line by line|m|m
categories|chest|Sort your spending into categories|Give every coin a name|m|m
cash-count|chest|Count the coin jar|Weigh the dragon's small hoard|e|m
price-match|compass|Find a better price on something you already buy|Outfox a merchant|m|m
negotiate|horn|Ask for a lower rate on a bill|Haggle with the tower lords|d|q
insurance|shield|Review your insurance|Test the strength of your wards|d|y
benefits|star|Check for benefits you qualify for|Claim the crown's forgotten favor|d|y
tax-papers|scroll|Gather tax documents|Assemble the scrolls of tribute|d|y
taxes|crown|File your taxes|Settle with the crown for the year|h|y|n
expense-report|quill|Submit an expense or reimbursement claim|Recover coin spent in service|m|f2|n
invoice|quill|Send an invoice or chase one|Remind a patron of the bargain|m|f3|s
receipt-snap|star|Save a receipt when you get it|Bottle the proof|q|d|n
wallet|bag|Clean out your wallet or bag|Lighten the coin purse of paper|e|m
list-shop|scroll|Shop from a list and stick to it|March past the sweet-sellers|m|f2
leftovers|plate|Eat leftovers instead of ordering in|Feast twice on one hunt|e|f3
coffee-home|cup|Make coffee or tea at home|Brew your own potion|q|d
sell|bag|Sell something you no longer use|Trade old loot at market|m|w|n
repair-buy|hammer|Repair something instead of replacing it|Reforge before you buy steel|d|m|n
borrow|hand|Borrow or swap instead of buying|Trade favors, not coin|e|w
library-save|book|Use a free local resource|Drink from the public well|e|w
free-trial|x|Cancel a free trial before it renews|Slip out of the fairy bargain|e|m|n
fees|x|Find a fee you can avoid|Dodge the troll under the bridge|m|q
price-book|quill|Track the price of something you buy often|Map the merchant's tides|q|w
gift-budget|star|Plan ahead for gifts or holidays|Fill the festival chest early|m|q
sinking|chest|Plan for a cost you know is coming|Dig the moat before the flood|m|m
emergency|shield|Add to or plan an emergency fund|Raise the inner wall|m|m
retire|tree|Review your retirement plan|Plant an oak for old age|d|y
invest-learn|book|Read about investing|Study how the hoard grows|m|w
term|scroll|Learn one financial term|Learn a word of the coin tongue|q|f3
fraud|shield|Check an account for anything odd|Look for goblin tracks|e|w
card-lock|shield|Turn on account alerts or extra sign-in security|Set a second lock on the vault|m|q
beneficiary|scroll|Review a beneficiary, will or key document|Set the succession in order|h|y
money-talk|users|Have a calm talk about money|Call a peaceful council of coin|d|m
teach-money|users|Teach someone a money skill|Train a young treasurer|m|m
giving|heart|Decide on giving that fits your budget|Set aside the generous share|m|q
income-idea|star|Explore an idea for extra income|Prospect a new vein|m|q
week-money|moon|Do a five minute money check-in|Peek under the vault door|q|w
year-review|map|Review your money year so far|Survey the whole kingdom|h|y
money-goal|crown|Reach a money goal you set|Plant your flag on the treasure hill|g|o`,
  explore: `
new-park|tree|Visit a new park|Enter an unmapped grove|d|w
explore-town|compass|Explore a town or neighborhood|Walk the lanes of a strange port|d|w
restaurant|cup|Try a new restaurant or food stall|Sample a far-off kitchen|m|m
geocache|chest|Go geocaching|Dig where the map says X|h|f2|s
library|book|Visit a library|Enter the quiet cathedral of books|m|w
scenic-walk|sun|Take a scenic walk|Follow the prettiest road|m|f3
sit-outside|leaf|Sit outside and notice five things|Keep still until the forest speaks|q|d
bench|tree|Find a new favorite bench or view|Claim a small throne|e|m
beach|rain|Visit a beach, lake or river|Walk where the land gives up|d|w
picnic|bag|Have a picnic|Feast on neutral ground|m|d
garden-visit|leaf|Visit a garden or greenhouse|Tour the druids' work|d|m
zoo|paw|Visit a zoo, aquarium or sanctuary|Meet the royal menagerie|d|m
gallery-visit|palette|Visit an art gallery|Walk the hall of painted windows|d|m
historic|shield|Visit a historic site|Stand where the chronicle happened|d|m
theater|crown|See a play, show or concert|Take a seat before the players|h|w
cinema|eye|See a film at the cinema|Enter the cave of moving light|d|w
market|bag|Wander a market or fair|Browse the bazaar without mercy|m|w
bookstore|book|Browse a bookstore or record shop|Lose an hour among the relics|m|m
festival|horn|Attend a festival or cultural event|Dance at another people's fire|d|m
transit|compass|Ride a bus, train or ferry somewhere new|Board the great iron worm|d|m
drive|compass|Take a scenic drive|Let the road choose|m|w|s
day-trip|map|Take a day trip|There and back by nightfall|h|m
overnight|moon|Spend a night somewhere new|Sleep under unfamiliar stars|h|q
camp|hearth|Go camping, even in the backyard|Pitch the tent, tame the fire|h|q
sunrise-spot|sun|Watch the sky from a high place|Hold the watchtower at dawn|d|w
stargaze|star|Find a constellation by name|Greet an old hunter in the sky|e|f2
moon|moon|Notice the phase of the moon|Consult the silver clock|q|f3
birds|leaf|Identify a bird, plant or tree|Learn one true name|e|f3
rocks|chest|Collect a leaf, stone or shell|Pocket a small treasure|q|w
tide|drop|Follow a stream or shoreline|Trace the water's old path|m|w
rain-walk|rain|Go out in the rain or snow on purpose|Befriend the weather|e|w|n
mural|palette|Find street art or a statue|Read the walls of the city|e|w
architecture|home|Look closely at an interesting building|Judge the masons' work|q|f2
side-street|map|Walk down a street you have never taken|Test a crooked alley|e|d
no-map|compass|Find your way without a map app|Navigate by nerve|m|w
virtual-tour|eye|Take a virtual tour of a museum or place|Travel by crystal ball|e|m
map-browse|map|Pick a place on a map and learn about it|Send your mind ahead as a scout|e|w
travel-doc|scroll|Read or watch something about another culture|Study the customs of far courts|m|w
world-dish|cup|Cook or taste a dish from another country|Let the spice road come to you|d|m
world-music|lute|Listen to music from another part of the world|Tune in to a distant campfire|e|w
phrase|horn|Learn to say hello in a new language|Earn a smile in a far port|q|w
wishlist|star|Write a list of places you want to go|Chart the someday lands|e|q
local-tour|users|Take a tour or be a tourist where you live|See the home keep with new eyes|h|q
new-class|hammer|Try a class you know nothing about|Wander into the wrong guild hall|h|q
new-genre|book|Try a genre you never pick|Open the door with no sign|m|w
flavor|cup|Order or make something you have never had|Drink the unlabeled potion, wisely|e|d
accessible|hand|Scout an accessible or easy route for an outing|Send scouts before the caravan|e|m
memory-map|quill|Write about somewhere you have been|Ink a place into the atlas|e|m
souvenir|bag|Print or display a photo from a trip|Hang the trophy of a journey|e|q
grand-trip|crown|Take a trip you have dreamed about|Reach the edge of your own map|g|o`,
  community: `
event-help|users|Support a community event|Raise tents for the village fair|h|m
coworker|hand|Help a coworker or classmate|Lend your sword arm at the forge|m|f3
food-bank|bag|Give food to a pantry or food bank|Fill the village granary|d|m
clothes-drive|shirt|Donate clothes or linens|Send warm cloaks where winter bites|d|q
books-donate|book|Donate or pass on books|Let the stories travel|m|q
toys|star|Donate toys, games or school supplies|Arm the young with wonder|m|q
shelter-animals|paw|Help at an animal shelter|Tend the orphaned beasts|h|w|s
foster|paw|Foster or socialize an animal|Give a stray a temporary castle|h|d|s
park-clean|tree|Join a park or beach cleanup|March on the plastic horde|h|m
plant-tree|tree|Plant a tree or native plants|Leave shade for strangers|h|q
community-garden|leaf|Work in a community garden|Dig beside the villagers|d|f2|s
bird-feeder|leaf|Fill a bird feeder or set out water|Pay tribute to the sky folk|q|f3|s
pollinator|sun|Do something kind for bees or butterflies|Sign a treaty with the bees|m|m
compost|leaf|Compost food scraps|Feed the ground that feeds you|q|f5|s
reuse|cup|Use a reusable bag, cup or bottle|Carry your own vessel|q|d
waste-free|shield|Get through a day with almost no waste|Leave no trail behind you|m|w
walk-instead|boot|Walk, roll or share a ride instead of driving|Spare the realm some smoke|m|f5
energy|sun|Cut some energy or water use at home|Bank the realm's fires|q|f3
shop-elder|bag|Run an errand for someone|Ride out in another's stead|d|f2|n
meal-give|cup|Cook for someone who needs it|Carry a pot across the lane|h|w
snow-neighbor|star|Clear a neighbor's path or bins|Open the road for two|d|d|s
lift|hand|Help someone carry something|Take one end of the burden|q|d|n
door|home|Hold a door or give up your seat|Yield the bridge with grace|q|r2|n
directions|compass|Help someone find their way|Point the lost toward the gate|q|d|n
queue|clock|Let someone go ahead of you|Wave the weary through|q|d|n
welcome-new|sun|Welcome someone new|Greet the traveler at the gate|e|f2|n
new-neighbor|users|Meet a neighbor you do not know|Learn who holds the next tower|m|m
check-neighbor|heart|Check on a neighbor who lives alone|Make sure the far lantern is lit|e|w
tutor|book|Tutor someone for free|Teach a squire their letters|h|f3|s
read-kids|book|Read to children at a school or library|Enchant a very small crowd|d|w|s
coach|horn|Coach or help run a youth activity|Train the next watch|h|f3|s
skill-share|hammer|Share a skill with your community|Open the workshop door|h|m
fix-for|hammer|Fix something for somebody|Mend a neighbor's gate|d|w|n
tech-help|star|Help someone with technology|Explain the crystal to an elder|m|w
translate|scroll|Help someone read, translate or fill a form|Lend your tongue and pen|m|w|s
open-source|hammer|Contribute to an open project or wiki|Add a stone to the common tower|d|f3|s
vote|shield|Vote or register to vote|Cast your stone in the council urn|d|q|n
civic|scroll|Write to a representative|Petition the high seat|m|q
survey|quill|Answer a community survey|Speak when the heralds ask|e|m
petition|quill|Learn about a local issue|Hear both sides at the well|e|m
fundraise|chest|Help with a fundraiser|Pass the helm for a good cause|d|q
charity-event|boot|Take part in a charity walk or event|March under a kinder banner|h|q
report-hazard|horn|Report a hazard or something broken|Warn the watch of a loose stone|q|w|n
lost-found|bag|Return something that was lost|Restore a fallen glove to its knight|e|w|n
thank-worker|heart|Thank a worker who keeps things running|Salute the night watch|q|f3
card-send|quill|Write to someone in hospital, care or service|Send courage by courier|m|m
little-library|book|Leave a book in a little free library|Hide a gift for a stranger|e|m
first-aid-kit|heart|Learn how to help in an emergency|Know what to do when the bells ring|d|w
donor|hand|Sign up as an organ or marrow donor|Pledge the rarest gift|m|o|p
cause|crown|Lead or finish a big community project|Leave the village better than you found it|g|o`,
  fun: `
campaign|pad|Finish a game campaign|Watch the credits roll like a victory banner|h|m|n
boss|sword|Beat a tough boss or challenge|Return with the beast's own hat|m|f3
co-op|users|Play a co-op game with someone|Share one torch and all the blame|m|f3
new-game|pad|Try a game you have never played|Step through a door with no map|m|w
retro-game|hourglass|Revisit a game from years ago|Return to an old kingdom, slightly pixelated|e|w
side-quest|compass|Find a secret or finish a side quest|Ignore the end of the world for a while|e|f3
sandbox|hammer|Build something in a sandbox game|Raise a castle nobody asked for|m|f3
good-stop|clock|Stop playing when you planned to|Leave the dungeon with your soul intact|e|d|s
cinema|ticket|See a film at the cinema|Sit in the dark with strangers and gasp|m|m
rewatch|reel|Rewatch or reread an old favorite|Return to a tale you know by heart|e|w
classic-film|reel|Watch a classic you never saw|Find out what the elders kept quoting|e|w
foreign-film|map|Watch a film in another language|Follow a tale across the border|m|m
finish-series|crown|Finish a season of a show|Reach the last page of the chronicle|e|m|n
animation|palette|Watch an animated film or short|See drawings get up and walk|e|w
film-talk|users|Talk about a film, show or game|Argue about the ending by the fire|e|w
playlist|note|Make a playlist|Arrange the marching songs|e|w
new-genre|note|Try a genre you never pick|Order the strange thing on the menu|e|w
live-set|lute|Watch a recorded concert or live set|Summon a concert into your own hall|e|w
lyrics|quill|Learn the words to a song|Commit a ballad to memory|e|w
old-record|note|Play a record, tape or CD|Wake the music in the old disc|e|f2|s
open-mic|horn|Go to an open mic or local gig|Hear tomorrow's legends, badly amplified|m|m
karaoke|note|Sing karaoke|Challenge the bards on their own ground|m|m
dance-night|boot|Go out dancing|Let your boots make the decisions|m|m
busker|lute|Stop and listen to a street musician|Pause for a song at the crossroads|q|w|n
crossword|puzzle|Finish a crossword, sudoku or word puzzle|Crack the sphinx's morning riddle|e|d
jigsaw|puzzle|Work on a jigsaw puzzle|Hunt the one piece under the rug|e|d
host-game-night|crown|Host a game night|Open your hall to rivals and snacks|d|w|M
rpg-session|scroll|Play a tabletop RPG session|Be a hero in someone else's basement|d|w|s
learn-game|dice|Learn a new board or card game|Study the ancient rulebook|m|m
solo-cards|dice|Play a solo card game|Defeat the only opponent awake|q|d
riddle|scroll|Solve a riddle or brain teaser|Answer the troll and cross the bridge|q|d
escape-room|chest|Do an escape room or mystery game|Get locked in a dungeon on purpose|d|q
trivia|book|Play trivia or a quiz|Let useless knowledge have its day|e|w
theater|masks|See a play, musical or opera|Take a seat before the curtain rises|d|m
stand-up|masks|See live comedy or improv|Sit near the front, regret it bravely|m|m
variety|star|See a circus, magic or variety show|Fail to spot how the trick was done|m|q
dance-show|star|See a dance performance|Watch gravity lose an argument|m|q
make-laugh|masks|Make someone laugh|Land the joke and take a small bow|q|d
fair-day|ticket|Spend a day at a fair or convention|Wear the costume. Eat the fried thing|d|q
story-night|book|Go to a reading or storytelling night|Gather where the tales are told|m|m
local-stage|ticket|See a school or community show|Applaud the bravest actors in the realm|m|q
sporting-event|pennant|Attend a sporting event|Take your place in the roaring stands|d|w|n
local-team|pennant|Cheer for a local or school team|Wave the village colors|m|m
watch-party|users|Watch a big game with friends|Fill the hall for the grand tourney|m|w
learn-sport|book|Learn the rules of a new sport|Ask what the yellow flag means|e|m
highlights|reel|Catch up on the highlights|Hear the herald's short version|q|f3
fantasy|quill|Set your fantasy lineup|Send out champions you have never met|e|w|s
audiobook|book|Listen to an audiobook|Let a storyteller ride beside you|e|d
audiobook-finish|crown|Finish an audiobook|Thank the narrator and miss them already|d|m|n
audio-drama|horn|Listen to an audio drama|Hear a whole castle through one keyhole|e|w
new-podcast|compass|Try a podcast you have never heard|Sit at a different table in the tavern|e|w
radio|horn|Listen to a live radio show|Catch voices on the wind|q|f2
hobby-hour|star|Spend an hour on a hobby|Vanish happily into the workshop|m|f4
new-hobby-try|star|Try a hobby you have never tried|Pick up a strange tool and grin|m|m
collection|chest|Tend a collection you love|Count the hoard, dragon style|e|w|s
comics|book|Read a comic or manga|Read the tale the painters tell|e|d
fishing|drop|Go fishing|Negotiate with the lake|m|f2|s
kite|sun|Fly a kite|Take the wind for a walk|e|m
arcade|pad|Play pinball, darts, pool or an arcade game|Spend a copper on glory|e|w
bowling|crown|Go bowling or play mini golf|Knock down ten tiny sentries|m|m
theme-park|flame|Visit an amusement or water park|Pay to be frightened, politely|d|q
bonfire|flame|Sit around a bonfire|Trade stories with the sparks|m|m|n
magic-trick|star|Learn a magic trick|Make a coin leave without explanation|m|m
juggling|dice|Practice juggling, yo-yo or card tricks|Keep three things up and one eyebrow|e|f3
fireworks|star|Watch fireworks, a parade or a light show|Look up with everyone else|e|m|n
fun-goal|crown|Do something fun you have always wanted to do|Cash in a dream you kept in the drawer|g|o`,
};
const EFFORT = { q: 'quick', e: 'easy', m: 'moderate', d: 'demanding', h: 'heroic', g: 'grand' };
const SCHEDULE = { d: 'daily', w: 'weekly', r: 'repeat', f: 'few', m: 'monthly', q: 'seasonal', y: 'yearly', o: 'once' };
// Two entries for one deed, found in the audit. The first is no longer listed. Its history, favorites and pins still work,
// and it shares its limits with the second, so nothing is paid twice.
export const MERGED = {
  'health-prescription': 'vitamins', 'growth-audiobook': 'fun-audiobook', 'growth-puzzle': 'fun-crossword', 'self-play-game': 'video-game', 'self-music-listen': 'album',
  'self-reread': 'fun-rewatch', 'self-breathing': 'meditate', 'social-tabletop': 'board-game', 'creative-paint': 'draw', 'explore-cinema': 'fun-cinema', 'explore-theater': 'fun-theater',
  'explore-new-genre': 'fun-new-genre', 'explore-side-street': 'new-route', 'explore-flavor': 'new-food', 'community-first-aid-kit': 'growth-first-aid',
};
const EVERY = Object.entries(LIST).flatMap(([cat, rows]) => rows.trim().split('\n').map(row => {
  const [id, icon, name, flavor, effort, often, flags = ''] = row.split('|'), has = f => flags.includes(f);
  return { id: `${cat}-${id}`, cat, icon, name, flavor, effort: EFFORT[effort], schedule: SCHEDULE[often[0]], cooldown: 120, max: Number(often.slice(1)) || 2, pinned: false, private: has('p'), ...((has('s') || has('p')) && { some: true }), ...(has('n') && { needed: true }), ...(has('M') && { month: true }) };
}));
export const CATALOG = EVERY.filter(a => !Object.hasOwn(MERGED, a.id));
export const RETIRED = EVERY.filter(a => Object.hasOwn(MERGED, a.id));
export const CATALOG_BY_ID = Object.fromEntries(EVERY.map(a => [a.id, a]));
