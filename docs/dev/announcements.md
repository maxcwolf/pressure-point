# Announcements

Every line the PA announcer can say, recorded or not, in one place. A recording plays only when its text matches the banner exactly, punctuation included, so record each line word for word. Put the clean recording in `brand/announcer/` as a kebab-case `.mp3`, run `yarn announcer` (macOS) to add the PA speaker effect and write the `.m4a` to `src/sounds/announcer/`, and add it to `VOICE_LINES` in `src/audio/voice.ts`. See [dev/development.md](development.md).

When a line is added or changed in the code, update this list.

Key: ✅ recorded, ⬜ not recorded yet.

43 recorded, 54 still to record.

## Filler lines, now and then (`ANNOUNCEMENTS` in `src/core/data/text.ts`)

- ✅ Would the owner of a red aura please move it from the fire exit.
- ✅ Please do not tip the therapists. They fall over.
- ✅ The herbal tea is herbal. That is all we are prepared to say.
- ✅ Please keep your chakras aligned and your belongings with you.
- ✅ Guests leaving face-shaped marks on the towels will be charged.
- ✅ A reminder that relaxation is mandatory.
- ✅ Please breathe in. Further instructions will follow.
- ✅ Guests are reminded that clothing is mandatory in the hallways.
- ✅ Attention male visitors, please do not completely remove your pants while using the urinal.
- ✅ Welcome, seekers. We remind you that enlightenment is a journey, and our gift shop accepts all major credit cards.
- ✅ A polite reminder: Mercury is no longer in retrograde, so you have absolutely no excuse for your behavior.
- ✅ Reminder: Screaming into the void is permitted only between the hours of two and four PM.
- ✅ Visitors are reminded that sighing heavily does not count as breathwork.
- ✅ Staff are requested to stop using the singing bowls to mix their salad in the breakroom.
- ✅ Would the guest who left their emotional baggage in the hallway please return and retrieve it.

## Opening day (`src/core/sim/progress.ts`)

- ✅ The healing center is now open. Please form an orderly line in order of your aura’s color code.
- ✅ The healing center is now open. Praise Rang!
- ✅ The healing center is now open. Please align your chakras, empty your wallets, and form an orderly line.
- ✅ The healing center is now open. Management requests that you leave your negative energy... and your lawyer, at the door.

## Staff wanted (`contextAnnouncement` in `src/core/sim/advisor.ts`)

- ✅ Caretaker needed. The corridors are getting gross.
- ✅ Receptionist needed at the Reception Desk.
- ⬜ Receptionist needed at the Shop Counter.
- ✅ Wellness Consultant needed at the Consultation Room.
- ✅ Massage Therapist needed at the Massage Suite.
- ✅ Acupuncturist needed at the Acupuncture Clinic.
- ✅ Reiki Practitioner needed at the Reiki Studio.
- ✅ Qi Gong Instructor needed at the Qi Gong Studio.
- ⬜ Sound Healer needed at the Sound Bath Studio.
- ⬜ Shaman needed at the Ceremony Lodge.
- ⬜ Massage Therapist needed at the Kneadmaster Suite.
- ⬜ Acupuncturist needed at the Pin Press Room.
- ⬜ Reiki Practitioner needed at the Aura Wash.
- ⬜ Sound Healer needed at the Alphorn Hall.
- ⬜ Shaman needed at the Press House.
- ⬜ Massage Therapist needed at the Carousel of Rebirth.

## A Qi Gong class (`CLASS_LINES` in `src/core/sim/classes.ts`, taking turns, at most once every two weeks)

- ✅ Qi Gong is starting in the studio. Come cultivate your inner energy, because your outer energy is frankly exhausting.
- ✅ Qi Gong is now starting. If you cannot feel the invisible ball of energy between your hands, please simulate one for the comfort of others.

## The first Sweat Lodge (`SWEAT_LODGE_OPEN` in `src/core/sim/ceremonies.ts`)

- ✅ The sweat shop... I mean, sweat lodge, is now open.

## The first of each machine room (`opening` on each room in `src/core/data/rooms.ts`)

- ⬜ The Kneadmaster 9000 is now open. Please keep your hands inside the chair. It has plenty of its own.
- ⬜ The Pin Press is now open. Please press firmly, and only once.
- ⬜ The Aura Wash is now open. Please remove any loose chakras before entering.
- ⬜ The Great Alphorn is now open. You will hear it. You will hear it again a moment later.
- ⬜ The Press House is now open. Bring us your bitterness. We are told it has a lovely finish.
- ⬜ The Carousel of Rebirth is now open. Please remain seated until you are yourself.

## Seasons, at The Boardwalk (`SEASON_LINES` in `src/core/sim/twists.ts`, each followed on the banner by the numbers, which are not read out)

- ✅ Winter is here. The promenade is empty, so watch the budget until spring.
- ✅ Spring has sprung! The first day-trippers are back in town.
- ⬜ Summer at last, and the town is packed. Expect a crowd.
- ⬜ Autumn. The visitors are heading home.

## Snow, at High Pines (`SNOW_NEWS` in `src/core/sim/twists.ts`)

- ⬜ Snowed in! The road up the mountain is closed, so nobody new can get here for a day or two.
- ⬜ The snowplow has been through, and the road is open again.

## Emergencies (`EMERGENCY_CAUSES` in `src/core/data/text.ts`)

- ✅ Emergency incoming! A yoga retreat attempted a group pose and it went badly.
- ✅ Emergency incoming! The city fun run turned out to be an unfun run.
- ✅ Emergency incoming! An all-hands meeting ran three hours over with no chairs.
- ⬜ Emergency incoming! A flash mob forgot to warm up.
- ⬜ Emergency incoming! The local choir held one note for far too long.
- ✅ Emergency incoming! A furniture store ran a build-it-yourself weekend.

## Stress outbreaks (`OUTBREAK_CAUSES` in `src/core/data/stakes.ts`)

- ⬜ Stress outbreak! The office block across the road has just had its quarterly review.
- ⬜ Stress outbreak! Exam results are out at the college.
- ⬜ Stress outbreak! A wedding party has arrived, and the seating plan did not go well.
- ⬜ Stress outbreak! The phone network went down for an hour.
- ⬜ Stress outbreak! A yoga retreat let out early and nobody is speaking to each other.

## Ailments going around (`waveWarning` and `waveStarting` in `src/core/sim/waves.ts`)

As the week's warning is given:

- ⬜ Cold Feet is going around. Moxibustion is open; train an Acupuncturist now.

As its guests start to come, one of these by whether the center is ready, or has them turned back:

- ⬜ Guests with Cold Feet arrive from today. Moxibustion is in the Acupuncture Clinic.
- ⬜ Guests with Cold Feet will come back later, once we are ready for them.
- ⬜ Guests with Cold Feet will be asked to come back another time.

## A really bad trip (`RUNAWAY_LINES` in `src/core/sim/runaways.ts`, one of them by the guest)

- ✅ Would the naked guest running through the lobby please note that the walls are not, in fact, melting.
- ⬜ A reminder that the walls are load-bearing and cannot be reasoned with.
- ⬜ Guests are asked not to applaud the runner. It lengthens the run.

## The first accident on the floor (`ACCIDENT_NEWS` in `src/core/sim/accidents.ts`)

- ⬜ A reminder that the floor is not a restroom, however grounding it may feel.

## Complaints, as one is left, at most once a day (`COMPLAINT_LINE` in `src/core/sim/complaints.ts`)

- ⬜ Complaints may be left at reception. Please release them on the way out.

## A guest asked back, as they walk in (`ASKED_BACK_LINES` in `src/core/sim/complaints.ts`, taking turns)

- ⬜ Guests returning for a complimentary treatment are asked not to mention it.
- ⬜ Guests in the gold robe go first. Please do not ask them why.

## Fires, as one starts, as the brigade finish and as they go (`BLAZE_NEWS` in `src/core/data/blazes.ts`)

- ⬜ There is a small fire. The fire brigade has been called. Please walk calmly away from anything glowing.
- ⬜ The fire brigade has put the fire out. Please mind the puddles, and the firefighters.
- ⬜ The fire brigade would like it known that the fire was already out. They are leaving, slightly disappointed.
- ⬜ The fire brigade has gone. Normal relaxation may resume.

## Visits, as a visitor writes ahead (`VISIT_NEWS` in `src/core/data/visits.ts`)

- ✅ A VIP will be visiting in five days. Look busy.
- ✅ The health inspector is on the way. Hide the sage.

## The town paper, as each issue lands (`PAPER_LINES` in `src/core/data/headlines.ts`, taking turns, one an issue)

- ⬜ This quarter's paper is out. Staff named in it may not sign copies.
- ⬜ Guests are reminded that the letters page is not a complaints procedure.
- ⬜ Copies of the local paper are at reception. One per aura.

## Standing, as the center rises a grade (`updateStanding` in `src/core/sim/standing.ts`)

- ⬜ We are now a Wellness Studio. Thank you for bringing us your knots.
- ⬜ We are now a Wellness Center. Thank you for bringing us your knots.
- ⬜ We are now a Healing Center. Thank you for bringing us your knots.
- ⬜ We are now a Healing Institute. Thank you for bringing us your knots.

## Mishaps, as each is announced, starts and ends (`MISHAPS` in `src/core/data/mishaps.ts`)

- ✅ The power company will be working on the lines this week. Expect a power cut.
- ✅ The power is out. Anything with a plug is now a very expensive ornament.
- ⬜ The power is back. Please stop meditating by candlelight.
- ✅ A storm is coming in off the sea later this week. Batten down the hatches.
- ✅ The storm has arrived. Please keep away from the windows... and Brent.
- ✅ The storm has passed. The seagulls are back, and so are the guests.
- ⬜ A big freeze is forecast later this week. The pipes are nervous.
- ⬜ The pipes have frozen. Please hold on, in every sense.
- ⬜ The pipes have thawed. Normal flushing is resumed.
- ⬜ It is harvest week in the orchards, and the wasps have noticed.
- ⬜ Wasps have found the snacks. Please walk calmly and do not wave your arms.
- ⬜ The wasps have gone back to the orchards.
