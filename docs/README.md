# Docs

Everything about the game beyond the [README](../README.md), by what it is for. The guide and the docs under `dev/` describe the game as it is and are kept up to date; the plans, audits and research are dated records of a decision or a review, kept for the reasoning, with their items ticked off as they are built.

## Playing

- [guide.md](guide.md): the player's guide. How a center works, every treatment and what it needs, the campaign, settings, controls and saves.

## Working on the game

- [dev/development.md](dev/development.md): running the game from source, the tests and checks, and where the code lives.
- [dev/architecture.md](dev/architecture.md): how the pieces fit together.
- [dev/styling.md](dev/styling.md): how the interface is styled, the theme's colors and tokens, and how to add to them.
- [dev/releasing.md](dev/releasing.md): publishing a release, and the changelog that becomes its notes.
- [../site/](../site/README.md): the game's page, pressure-point.waxwolf.co, and how to put it live.
- [dev/analytics.md](dev/analytics.md): the play statistics sent to PostHog, and what is still to add.
- [dev/announcements.md](dev/announcements.md): every line the PA announcer can say, and how to record one.

## Balance

- [balance/harness.md](balance/harness.md): the playtest bot, `yarn balance` and how to read its report.
- [balance/log.md](balance/log.md): what was found off in how the game plays, how it was measured and what was done, newest first.

## Planning

- [planning/todo.md](planning/todo.md): work planned for the game.
- [planning/known-issues.md](planning/known-issues.md): bugs and risks found and left open, with a way to fix each.
- [planning/roadmap.md](planning/roadmap.md): the order the Two Point gaps were built in, release by release.
- [planning/ideas.md](planning/ideas.md), [planning/item-ideas.md](planning/item-ideas.md) and [planning/machine-ideas.md](planning/machine-ideas.md): ideas nobody has decided on yet.
- [planning/fun/](planning/fun/README.md): ideas for making the game more fun and more its own, ranked against where the fun sags, with design docs for the top ideas, two new centers and the parked ones, a review of the ideas for their mechanics, and [whats-going-around.md](planning/fun/whats-going-around.md), the plan for ailments going around. Its options pages show the choices put to Max for each idea built: [staff quirks](planning/fun/options/staff/index.html), [symptoms you can see](planning/fun/options/symptoms/index.html), [the research drip](planning/fun/options/research-drip/index.html) and [accidents on the floor](planning/fun/options/accidents/index.html). From it came the quirks, the symptom models and the first ailments going around in 0.35.0, and the town paper and accidents in 0.36.0; the README there says what has shipped.

## Plans

Design plans for features, each with the decisions made. Most are built; each says how far it got.

- [plans/campaign.md](plans/campaign.md): the campaign of centers, and the sandbox.
- [plans/land.md](plans/land.md): buying land the Two Point way.
- [plans/wall-items.md](plans/wall-items.md): wall items, and better windows.
- [plans/machines.md](plans/machines.md): big treatment machines.
- [plans/tutorial.md](plans/tutorial.md): the tutorial mode.
- [plans/pencil-in.md](plans/pencil-in.md): pencilling rooms in, to lay a center out before it can be paid for.
- [plans/release-0.35.0-review.md](plans/release-0.35.0-review.md): closing out the review of 0.35.0 before it was tagged.
- [plans/next-pass.md](plans/next-pass.md): advice that can be followed, prices that bite, side income in proportion, demand that grows.
- [plans/polish-pass.md](plans/polish-pass.md): the October features up to Two Point's bar.
- [plans/people-pass.md](plans/people-pass.md): the clay people, moving as they should.

## Audits

Reviews of the game at a point in time. The findings describe the game as it was then; the status of each is marked where it was followed up.

- [audits/two-point-gaps.md](audits/two-point-gaps.md): what Two Point has that we don't (14 October 2026).
- [audits/balance-audit.md](audits/balance-audit.md): pace, difficulty and flow (15 October 2026).
- [audits/gameplay-audit.md](audits/gameplay-audit.md): bugs and gameplay problems (19 October 2026).
- [audits/deep-dive-audit.md](audits/deep-dive-audit.md): a second pass by subsystem (20 October 2026).
- [audits/visual-audit.md](audits/visual-audit.md) and [audits/visual-audit-2.md](audits/visual-audit-2.md): how the game looks and reads (21 and 22 October 2026).
- [audits/two-point-fun-gaps.md](audits/two-point-fun-gaps.md): a fresh look at what makes Two Point fun that the game lacks, made without reading the earlier audits or plans (27 October 2026).

## Research

- [research/fair-challenge.md](research/fair-challenge.md): fair sims warn twice before they punish. The summary of the notes below, and what it means for this game.
- [research/two-point-and-theme-hospital.md](research/two-point-and-theme-hospital.md): how the Two Point games and Theme Hospital were designed and tuned.
- [research/difficulty-fairness-theory.md](research/difficulty-fairness-theory.md): what design writing says about challenge that feels fair.
- [research/failure-states-and-economies.md](research/failure-states-and-economies.md): failure, money and demand in management sims.
- [research/pacing-and-progression.md](research/pacing-and-progression.md): pacing and progression in builder campaigns.
- [research/balancing-methods.md](research/balancing-methods.md): how studios balance and test sims: bots, telemetry, directors and difficulty options.

The pictures the README uses are in `assets/`.
