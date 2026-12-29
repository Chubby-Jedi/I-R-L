// Other ways people say the same deed. A check-in worded like one of these IS that activity: same cooldown, same limits, one payment.
// One line per activity: id: phrase, phrase. Small words, word order and endings do not matter, so "Mailed a package" covers "mail packages".
// A one-word phrase only counts on its own. A longer phrase may have one more word around it ("post office before work").
// Phrases only join things that really are one deed. Anything less certain is offered as a suggestion instead: see core/match.js.
const LIST = `
work-post-office: post office, post office run, mail package, mail letter, mail parcel, post parcel, post letter, ship package, ship parcel, ship order, drop off package, drop off parcel, drop off mail, send package, send mail, usps, usps run, ups store, fedex, fedex run, parcel, postal service, postal run
dishes: dishes, do dishes, clean dishes, dishwashing, washing up, load dishwasher, run dishwasher, unload dishwasher, empty dishwasher, dishwasher, clean plates
vacuum: vacuum, hoover, vacuum floor, vacuum carpet, vacuum room, vacuum living room, run vacuum, hoover house
laundry: laundry, wash clothes, load of washing, washing clothes, run washing machine, laundromat, do washing
room: clean room, tidy room, clean bedroom, tidy bedroom, clean living room, tidy living room, straighten room
bed: make bed, bed made, fix bed
trash: trash, garbage, rubbish, take trash out, garbage out, rubbish out, take bins out, bins out, empty trash, empty garbage, bin day, trash day
counters: clean kitchen, wipe counters, kitchen counters, clean counters, tidy kitchen, wipe table
cook: cook, cook dinner, cook lunch, cook supper, cook breakfast, make dinner, make lunch, make supper, homemade dinner, cook meal
bathroom: clean bathroom, bathroom cleaning, scrub bathroom, clean washroom, clean restroom
plants: water plants, water garden, water flowers, plant watering
repair: home repair, house repair, fix house, repair house, diy repair, handyman work, fix sink, fix faucet, fix door
pet: feed dog, feed cat, feed pet, walk feed dog, pet care, brush dog, brush cat, groom dog, groom cat, feed animals
home-sheets: change sheets, wash sheets, change bed sheets, clean sheets, wash bedding, new sheets
home-groceries: groceries, grocery, grocery shop, grocery shopping, grocery store, food shop, food shopping, supermarket, supermarket run, weekly shop, buy groceries, buy food
home-car-wash: car wash, wash truck, wash van, clean car outside, wash vehicle
home-vehicle-inside: clean car, vacuum car, clean car inside, clean out car, tidy car, clean truck
home-mow: mow, mow lawn, cut grass, mow grass, mow yard, cut lawn, lawn mowing
home-rake: rake, rake leaves, leaves raked, blow leaves, leaf blowing, rake yard
home-weeds: weed, pull weeds, weed garden, weeding garden, yard weeding
home-snow: shovel, shovel snow, shovel driveway, snow shoveling, clear snow, scrape ice, snow blowing
home-closet: clean closet, organize wardrobe, tidy closet, closet cleanout, tidy wardrobe
home-bulb: light bulb, replace bulb, change bulb, replace light bulb, new light bulb
home-fridge: clean fridge, clean refrigerator, tidy fridge, organize fridge
home-mop: mop, mop floor, mop kitchen, wash floor, clean floor, scrub floor
home-sweep: sweep, sweep floor, sweep kitchen, sweep porch, sweep house
home-windows: clean windows, window cleaning
home-oven: clean oven, oven cleaning
home-microwave: clean microwave
home-stovetop: clean stove, wipe stove, clean hob, clean stove top, scrub stove
home-toilet: clean toilet, scrub toilet
home-tub: clean shower, clean tub, clean bathtub, scrub tub, scrub bathtub, scrub shower
home-mirrors: clean mirror, wipe mirror
home-shelves: dust, dusting, dust furniture, dust house, dust shelf
home-fold: fold laundry, fold clothes, put away laundry, put away clothes, put laundry away, put clothes away
home-iron: iron, ironing, iron clothes, iron shirt, steam clothes
home-mend: sew button, mend clothes, patch clothes, mend shirt
home-junk-drawer: junk drawer, clean junk drawer, organize junk drawer
home-pantry: clean pantry, tidy pantry
home-meal-prep: meal prep, meal prepping, prep meals, batch cook
home-menu: meal plan, plan meals, plan dinners, weekly menu
home-lunches: pack lunch, pack kids lunch, pack school lunch
home-water-filter: change filter, air filter, replace filter, furnace filter, water filter
home-smoke-alarm: smoke alarm, smoke detector, test smoke detector, smoke alarm batteries
home-drain: unclog drain, unclog sink, unclog toilet, unblock drain
home-furniture: assemble furniture, build furniture, put together furniture, ikea furniture
home-hang: hang picture, hang shelf, put up shelf, hang art
home-paint-wall: paint wall, paint room, paint bedroom, paint house, touch up paint
home-declutter: declutter, decluttering, declutter house, get rid of stuff, declutter room
home-houseplant: repot plant, prune plant, repotting
home-trash-bins: clean trash can, wash bins, clean bins, wash trash can
home-pet-area: litter box, clean litter box, clean cage, clean fish tank, clean aquarium, scoop litter, clean kennel
water: water, drink water, drank water, glass of water, hydrate, stay hydrated, bottle of water
walk: walk, walking, walk dog, dog walk, morning walk, evening walk, walk outside, walk around block, long walk, neighborhood walk
exercise: exercise, gym, workout, work out, gym session, gym workout, hit gym, home workout, train at gym, morning workout, exercise class
stretch: stretch, stretching, morning stretch, stretch session
strength: lift weights, weights, weightlifting, weight lifting, weight training, strength training, lifting, leg day, arm day, chest day, resistance training
cardio: cardio, cardio workout, treadmill, elliptical, hiit, hiit workout, stair climber, spin bike, stationary bike
veggies: eat vegetables, eat veggies, veggies, vegetables, eat salad, salad, eat greens
breakfast: breakfast, eat breakfast, healthy breakfast, good breakfast
stairs: stairs, climb stairs, stairs instead of elevator
vitamins: vitamins, take vitamins, take medicine, take meds, meds, medicine, medication, take medication, pills, take pills, supplements
checkup: doctor, doctors appointment, doctor appointment, doctor visit, see doctor, physical exam, book checkup, checkup
health-bike: bike, cycling, cycle, bicycle ride, ride bike, bike ride, biking, ride bicycle
health-swim: swim, swimming, swim laps, laps in pool, pool laps
health-yoga: yoga, yoga class, pilates, morning yoga, yoga practice
health-sport: basketball, soccer, football, tennis, volleyball, baseball, softball, hockey, golf, pickleball, badminton, play basketball, play soccer, play tennis, play football, play golf, play pickleball, play volleyball, sports
health-run: run, jog, running, jogging, morning run, run outside, run mile, long run, run 5k, 5k
health-physio: physical therapy, physio, pt exercises, physiotherapy, rehab exercises
health-core: core workout, abs, ab workout, sit ups, situps, crunches
health-pushups: push ups, pushups, push up
health-squats: squats, chair stands
health-plank: plank, planks
health-dance: dance, dancing, dance party
health-jump-rope: jump rope, skipping rope, skip rope
health-class: fitness class, spin class, zumba, zumba class, crossfit, aerobics, barre class
health-martial: karate, judo, boxing, kickboxing, jiu jitsu, bjj, taekwondo, martial arts, muay thai
health-climb: rock climbing, bouldering, climbing gym, climbing
health-row: row, rowing, kayak, kayaking, canoe, canoeing, paddle boarding
health-skate: skate, skating, ice skating, skateboard, skateboarding, ski, skiing, snowboard, snowboarding, roller skating
health-steps: 10k steps, 10000 steps, step goal, hit step goal, steps goal
health-foam-roll: foam roll, foam rolling
health-fruit: eat fruit, fruit, eat apple, eat banana, apple, banana
health-refill: refill medication, take prescribed medicine
health-refill-rx: pick up prescription, pharmacy, pharmacy run, refill meds, refill prescription
health-dentist: dentist, dentist appointment, dental cleaning, dental appointment
health-eye-exam: eye exam, eye doctor, optometrist, eye appointment
health-vaccine: vaccine, flu shot, vaccination, get vaccinated, blood test
health-sunscreen: sunscreen, wear sunscreen, apply sunscreen
health-less-drink: no alcohol, sober night, skip alcohol, alcohol free night
read: read, reading, read book, read novel, reading time, read half hour, read 30 min
study: study, studying, study session, study for exam, study for test, study 30 min
skill: practice skill
language: duolingo, language practice, language lesson, study language, practice spanish, practice french, practice japanese, practice german, learn spanish, learn french, learn japanese, study spanish, study french, study japanese
lesson: online lesson, finish lesson, course module, finish module
podcast: podcast, listen podcast, educational podcast, educational video
notes: review notes, reread notes
growth-instrument: practice piano, practice guitar, play piano, play guitar, practice violin, practice drums, guitar practice, piano practice, practice instrument, piano lesson, guitar lesson, music practice
growth-flashcards: flashcards, anki, study flashcards
growth-documentary: documentary
fun-audiobook: audiobook, listen audiobook, audio book
fun-crossword: crossword, sudoku, wordle, word puzzle
puzzle: puzzle, jigsaw puzzle, finish jigsaw
growth-chess: chess, play chess, chess game
growth-code-lesson: coding lesson, coding tutorial, learn code, learn coding, programming lesson, learn programming, coding practice
growth-finish-book: finish book, finish novel, finish reading book
growth-exam: take exam, take test, exam, final exam
growth-workshop: workshop, seminar
growth-book-club: book club
assignment: homework, assignment, do homework, finish homework, school work, schoolwork, finish essay
workspace: clean desk, tidy desk, organize desk, clean office, tidy office, clean workspace, organize office
plan: plan week, weekly planning, weekly plan, plan my week
today: to do list, make to do list, todo list, plan day, plan my day, daily plan, write to do list
focus: pomodoro, deep work, focus session, focused work
inbox: inbox zero, clean inbox, check email, answer email, email, emails, reply emails, clear email, answer emails
errand: errand, errands, run errands, ran errands
paperwork: paperwork, do paperwork
work-appointment: appointment, go to appointment
work-schedule-appt: book appointment, schedule appointment, schedule doctor
work-renew: renew license, renew passport, renew registration, passport renewal
work-meeting: meeting, work meeting, attend meeting, team meeting, zoom meeting
work-backup: backup, back up files, backup computer, back up phone, backup phone
work-passwords: change password, update password, password manager
work-unsubscribe: unsubscribe, unsubscribe emails
work-photos: organize photos, delete photos, clean up photos
work-resume: resume, update resume, update cv, cv, write resume, portfolio
work-apply: job application, apply job, apply for jobs, submit application, college application
work-interview: interview, job interview
work-presentation: presentation, present at work
work-official-office: dmv, dmv visit, city hall
work-return-item: return package, return amazon, amazon return, return item, return library book, store return
work-shift: work, work shift, shift, went work, full work day, day at work, finish work
teeth: brush, brush my teeth, tooth brushing, clean teeth
shower: shower, showered, quick shower, hot shower, cold shower
break: take break, break, rest break
sleep: early bedtime, sleep early, early night, bed early, bed on time, go to sleep on time
wake: wake up early, woke up early, up early, wake up on time, get up early, no snooze
meditate: meditate, meditation, breathing exercise, breathing exercises, mindfulness, deep breathing
journal: journal, journaling, diary, write diary, write journal
skincare: skincare, skin care, face mask, skin care routine
sunlight: sunlight, sunshine, sit in sun, sun time
hobby: hobby, hobby time, me time
self-floss: flossing, floss teeth
self-bath: bath, bubble bath, hot bath
self-face-wash: wash face, clean face
self-hair: wash hair, style hair, do hair
self-nails: nails, paint nails, cut nails, manicure, pedicure
self-shave: shave, shaving, trim beard, shave legs
self-nap: nap, power nap, afternoon nap
self-gratitude: gratitude, gratitude journal, gratitude list, three good things
self-therapy: therapy, therapist, counseling, therapy session, therapy appointment, counselling
self-haircut: haircut, barber, hair salon, hairdresser, hair appointment
self-sunrise: watch sunset, watch sunrise, sunset, sunrise
self-social-fast: no social media, social media detox, social media break
video-game: play video games, video games, play videogame, gaming, play video game
call: call friend, phone friend, call best friend, call buddy, phone call with friend
family: family time, family dinner, time with family, family day, visit family, time with kids
help: help somebody, help stranger, help friend, help a friend
message: text friend, message friend, check on friend, text family, check in with friend
shared-meal: eat with friends, eat with family, lunch with friend, lunch with coworker
meet: hang out, hang out with friends, hang out with friend, see friends, see friend, meet friend, meet friends
game-night: game night, board game night, game night with friends
social-call-family: call mom, call dad, call mum, call parents, call grandma, call grandpa, call sister, call brother, call family, phone mom, phone mum, phone parents, call mother, call father
social-dinner-friends: dinner with friends
social-video-call: video call, facetime, zoom call, facetime family, facetime friend
social-coffee: coffee with friend, coffee with friends, coffee date, tea with friend
social-date: date, date night, go on date
social-movie-night: movie night, movie with friends, movie with family
social-kids-play: play with kids, play with son, play with daughter, playground with kids, park with kids, play with my kid
social-bedtime-story: bedtime story, read bedtime story, story with kids, read to kids, read to my kids
social-online-game: play online with friend, online games with friends, gaming with friends, dnd online, raid night
board-game: board game, tabletop game, card game, play cards, play board games, boardgames
social-hug: hug
social-apologize: apologize, say sorry, apology
draw: draw, drawing, sketch, sketching, painting
write: writing, creative writing, writing session, write blog
music: play music, make music, jam session, band practice
craft: craft, crafts, crafting, craft project, arts and crafts
photo: photography, take pictures, take photos, take picture, take photo
recipe: new recipe, try recipe, cook new recipe
creative-code: code, coding, programming, side project, coding project, personal project, program
creative-wood: woodworking, wood project
creative-sing: sing, singing
creative-knit: knit, crochet, knitting, crocheting
creative-sew: sew, sewing, sew clothes, quilt, quilting
creative-clay: pottery, clay, ceramics, pottery class
creative-model: paint miniatures, paint mini, model kit, miniature painting, build model
creative-bricks: lego, legos, build lego, lego set
creative-print3d: 3d print, 3d printing
creative-bake: bake, baking, bake cookies, bake bread, bake cake, bake pie
creative-video: edit video, film video, make video, video editing
creative-journal-art: scrapbook, scrapbooking, bullet journal
spending: track spending, log spending, track expenses, log expenses, record spending
budget: budget, budgeting, do budget, make budget, update budget, check budget
bill: pay bill, pay bills, bills, pay rent, pay mortgage, pay electric bill, pay credit card, pay phone bill
save: save money, savings, add to savings, put money in savings, transfer to savings, deposit savings
accounts: check bank account, check bank balance, bank balance, check bank, check balance
subscriptions: cancel subscription, cancel subscriptions, check subscriptions
packed-lunch: bring lunch, lunch from home, bring lunch to work
finance-taxes: taxes, do taxes, tax return, file tax return, submit taxes
finance-pay-debt: pay off debt, debt payment, pay loan, pay student loan, extra loan payment, pay debt
finance-no-spend: no spend day, no spending day, spend nothing, no spending
finance-coffee-home: make coffee, coffee at home, make tea
finance-leftovers: leftovers, eat leftovers
finance-sell: sell something online, sell on ebay, sell on facebook marketplace, sell old stuff, facebook marketplace, sell old clothes
finance-invoice: invoice, send invoice, invoice client
nature: nature, time outside, nature walk, forest walk, walk in woods, walk in nature
hike: hike, hiking, trail hike, hike trail
new-food: try new food, new food
museum: museum, go to museum, visit museum
stars: stargaze, stargazing, look at stars, watch stars
new-place: new place, go somewhere new
local-event: local event
explore-library: library, library trip, go to library
explore-beach: beach, lake, river, beach day, day at beach, lake day
explore-picnic: picnic, picnic in park
explore-new-park: new park, park visit
explore-zoo: zoo, aquarium, visit zoo, visit aquarium
fun-theater: theater, theatre, play at theater, musical, opera, see musical
concert: concert, live music, go to concert, gig
fun-cinema: movie theater, cinema, see movie, movie at theater, go to movies
explore-restaurant: new restaurant, try new restaurant
explore-camp: camping, camp, camping trip
explore-day-trip: day trip, road trip
explore-drive: scenic drive, drive around, go for drive
explore-birds: birdwatching, bird watching, birding
volunteer: volunteer, volunteering, volunteer work, volunteer shift
neighbor: help neighbour, help my neighbor
litter: pick up trash, litter pick, pick up rubbish, clean up litter, pick up garbage
donate: donate, donation, donate stuff, goodwill, goodwill run, donate to goodwill, drop off donations
recycle: recycle, recycling, take out recycling, sort recycling, recycling out, recycling center
blood: donate blood, give blood, blood donation, blood drive
community-clothes-drive: donate clothes, donate clothing, give away clothes
community-books-donate: donate books, give away books
community-food-bank: donate food, food bank, food pantry, food drive, volunteer food bank
community-park-clean: park cleanup, beach cleanup, community cleanup, beach clean up
community-plant-tree: plant tree
community-compost: compost, composting
community-vote: vote, voting, register to vote, cast ballot, early voting
community-bird-feeder: bird feeder, feed birds, fill bird feeder
community-tutor: tutor, tutoring, tutor student
movie: movie, watch film, film, watch netflix movie, movie at home
show: tv, watch tv, tv show, watch show, watch series, netflix, watch anime, anime
album: listen music, listen to music, music listening
fun-rewatch: rewatch movie, reread book, rewatch show
fun-listen: funny podcast, comedy podcast
comedy: comedy special, watch comedy, sketch show
match: watch football, watch soccer, watch basketball, watch baseball, watch hockey, watch sports, watch the game, watch tennis
game-level: beat level, clear level, finish level
fun-boss: beat boss, boss fight
fun-campaign: finish game, beat game, finish video game, beat video game
fun-co-op: co op game, play co op
fun-karaoke: karaoke, karaoke night
fun-dance-night: dance club, night club, clubbing
fun-escape-room: escape room, murder mystery
fun-trivia: trivia, trivia night, pub quiz, quiz night
fun-stand-up: comedy show, comedy club, improv show
fun-sporting-event: football game, baseball game, basketball game, hockey game, soccer match
fun-bowling: bowling, mini golf, bowl
fun-arcade: arcade, darts, pool, pinball, billiards
fun-theme-park: amusement park, theme park, water park
fun-fishing: fish, fishing, fishing trip
fun-bonfire: bonfire, campfire
fun-comics: comic, comics, manga
fun-new-podcast: new podcast
fun-audio-drama: audio drama
fun-fantasy: fantasy football, fantasy lineup, set lineup
fun-rpg-session: dnd, d d, dungeons dragons, dnd session, tabletop rpg
fun-playlist: playlist`;
export const ALIASES = LIST.trim().split('\n').flatMap(row => { const i = row.indexOf(':'), id = row.slice(0, i); return row.slice(i + 1).split(',').map(p => [id, p.trim()]); });
