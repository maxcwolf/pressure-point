// The announcer: each press of the button reads out the next line, as the PA does in the game. The recordings are
// copies of the game's own, from src/sounds/announcer, and each line is word for word what is said in it.
const LINES: readonly (readonly [file: string, line: string])[] = [
  ['red-aura', 'Would the owner of a red aura please move it from the fire exit.'],
  ['do-not-tip', 'Please do not tip the therapists. They fall over.'],
  [
    'healing-center-open-4',
    'The healing center is now open. Management requests that you leave your negative energy... and your lawyer, at the door.',
  ],
  ['herbal-tea', 'The herbal tea is herbal. That is all we are prepared to say.'],
  ['emergency-yoga', 'Emergency incoming! A yoga retreat attempted a group pose and it went badly.'],
  ['screaming-into-void', 'Reminder: Screaming into the void is permitted only between the hours of two and four PM.'],
  ['health-inspector', 'The health inspector is on the way. Hide the sage.'],
  ['please-breathe-in', 'Please breathe in. Further instructions will follow.'],
  [
    'qi-gong-starting-2',
    'Qi Gong is now starting. If you cannot feel the invisible ball of energy between your hands, please simulate one for the comfort of others.',
  ],
  [
    'stop-using-singing-bowls',
    'Staff are requested to stop using the singing bowls to mix their salad in the breakroom.',
  ],
  ['power-out', 'The power is out. Anything with a plug is now a very expensive ornament.'],
  ['clothing-mandatory', 'Guests are reminded that clothing is mandatory in the hallways.'],
  ['sweat-shop-open', 'The sweat shop... I mean, sweat lodge, is now open.'],
  [
    'mercury-not-in-retrograde',
    'A polite reminder: Mercury is no longer in retrograde, so you have absolutely no excuse for your behavior.',
  ],
  ['emergency-all-hands', 'Emergency incoming! An all-hands meeting ran three hours over with no chairs.'],
  ['relaxation-is-mandatory', 'A reminder that relaxation is mandatory.'],
  ['storm-started', 'The storm has arrived. Please keep away from the windows... and Brent.'],
  ['sighing-not-breathwork', 'Visitors are reminded that sighing heavily does not count as breathwork.'],
  ['caretaker-needed', 'Caretaker needed. The corridors are getting gross.'],
  [
    'emotional-baggage',
    'Would the guest who left their emotional baggage in the hallway please return and retrieve it.',
  ],
  [
    'healing-center-open-1',
    'The healing center is now open. Please form an orderly line in order of your aura’s color code.',
  ],
  ['emergency-fun-run', 'Emergency incoming! The city fun run turned out to be an unfun run.'],
  [
    'walls-not-melting',
    'Would the naked guest running through the lobby please note that the walls are not, in fact, melting.',
  ],
  ['face-shaped-marks', 'Guests leaving face-shaped marks on the towels will be charged.'],
  ['vip-visiting', 'A VIP will be visiting in five days. Look busy.'],
  [
    'qi-gong-starting',
    'Qi Gong is starting in the studio. Come cultivate your inner energy, because your outer energy is frankly exhausting.',
  ],
  [
    'welcome-seekers',
    'Welcome, seekers. We remind you that enlightenment is a journey, and our gift shop accepts all major credit cards.',
  ],
  ['storm-incoming', 'A storm is coming in off the sea later this week. Batten down the hatches.'],
  [
    'remove-pants-urinal',
    'Attention male visitors, please do not completely remove your pants while using the urinal.',
  ],
  ['emergency-furniture', 'Emergency incoming! A furniture store ran a build-it-yourself weekend.'],
  [
    'healing-center-open-3',
    'The healing center is now open. Please align your chakras, empty your wallets, and form an orderly line.',
  ],
  ['chakras-aligned', 'Please keep your chakras aligned and your belongings with you.'],
  ['spring-sprung', 'Spring has sprung! The first day-trippers are back in town.'],
  ['storm-ended', 'The storm has passed. The seagulls are back, and so are the guests.'],
  ['healing-center-open-2', 'The healing center is now open. Praise Rang!'],
  ['winter-is-here', 'Winter is here. The promenade is empty, so watch the budget until spring.'],
  ['power-out-soon', 'The power company will be working on the lines this week. Expect a power cut.'],
];

const button = document.querySelector<HTMLButtonElement>('#announce')!;
const line = document.querySelector<HTMLElement>('#line')!;
const banner = line.closest<HTMLElement>('.banner')!;
const audio = new Audio();
let next = 0;

/** Show whether the PA is speaking, on the banner. */
const speaking = (on: boolean) => banner.classList.toggle('speaking', on);
audio.addEventListener('playing', () => speaking(true));
audio.addEventListener('ended', () => speaking(false));
audio.addEventListener('error', () => speaking(false));

button.addEventListener('click', () => {
  const [file, words] = LINES[next]!;
  next = (next + 1) % LINES.length;
  line.textContent = words;
  button.textContent = 'Play another';
  audio.src = `/pa/${file}.m4a`;
  // pressing again before a recording has loaded gives up on that one, which is no fault
  audio.play().catch(() => speaking(false));
});
