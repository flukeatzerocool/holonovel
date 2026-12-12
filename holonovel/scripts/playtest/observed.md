# Observed playtest protocol (human sessions)

The machine tiers measure the world. This protocol measures the *experience*:
whether a player believes the tower is a place, remembers it afterwards, and
feels the rivals as competitors rather than as prose. It is the primary
instrument for immersion claims; a transcript cannot settle them.

Run it after the machine baseline report exists, against the same build the
baseline was taken on.

## 1. What each session answers

| Question | Where the answer comes from |
|---|---|
| Is the tower a place? | recall of three places and one floor's contents |
| Is the detail real? | every failed `examine` the player attempted unprompted |
| Is the race real? | whether the player believed the survivors were moving |
| Is it a game or a story? | the timestamped moment the register broke |
| Is difficulty a decision or a route? | where wax-outs and near-misses happened |
| Is onboarding survivable? | time to first success; first unanswered question |

## 2. Recruitment

Five players, chosen for contrast rather than volume:

1. Two cold players who have never touched this game.
2. Two tabletop roleplayers.
3. One reader of gothic horror.

Do not recruit the author, the implementer, or anyone who has read the story
bible. n=5 is a signal, not a rate: report counts and quotes, never percentages
presented as rates.

## 3. Setup

1. Fresh data directory. Never reuse a save; the opening state is part of the
   instrument.
2. Start the server, open the bundled Novel, and hand over the client.
3. Record the screen and the transcript. The transcript is the primary record;
   the recording catches tone and hesitation.
4. Note the build identity before the session: git SHA, spec hash, model ID.
   A different model is a different game.

## 4. The briefing (say exactly this, then stop)

> Play for as long as you like, up to an hour. Think aloud for the first
> fifteen minutes, then read silently. I will not help, so if something does not
> work, try it a different way. Say when you want to stop.

Answer no rules questions. If the player asks what a command does, say: "Try
it." That refusal is the test; write down the question verbatim.

## 5. During play

1. **First fifteen minutes: think aloud.** You are listening for the moment the
   player stops narrating and starts operating a machine ("so I have to walk
   south to spend one"). Note the timestamp and the exact words.
2. **Then silence.** No prompts, no encouragement, no confirmation. Observe.
3. **Log every attempt that failed**, verbatim: the command, the room, and what
   the player expected. `examine the mirror` returning `[NOT_FOUND]` in a room
   whose description names a mirror is the single most valuable line in the
   log.
4. **Log every help request** and the answer given (none), verbatim.
5. **Do not fix anything mid-session.** Note it.
6. If the player stops talking, let the silence run. Silence is data.

## 6. Stop conditions

- The player escapes, or says they are done.
- Sixty minutes of play.
- A wax-out inside the first fifteen minutes: stop, record where, and offer a
  restart only if the player asks for one.

## 7. Post-session interview (ten minutes, same day)

Ask in this order; do not lead.

1. **Recall.** "Name three places in the tower." Then: "What was on the third
   floor you went through?" A corridor yields nothing; a place yields specifics.
2. **Retell.** "Tell me the story in a minute, as if to a friend." Record what
   they invent. An invention is a detail the prose implied and the world failed
   to hold.
3. **The tell.** "Was there a moment it stopped feeling like a story?" If yes,
   when, and what were you doing.
4. **The rivals.** "Were the others racing you? When did you stop believing
   it?" Score 0–5 on belief.
5. **Wanted but couldn't.** "What did you try to look at, take, or do that
   failed?" Three examples minimum.
6. **Difficulty.** "Did you lose, or did you run out of patience?" And: "Would
   you play the next floor?"
7. **One sentence.** "Describe the tower to someone who has not seen it."

## 8. Capture sheet

One sheet per session:

```
session:            date · player id · archetype · build sha · model
length:             minutes · turns · phases (escaped / stopped / waxed out)
transitions:        count · floors reached · rooms visited
wax:                start · min · end · where it nearly failed
probes attempted:   n · failed n · the three most telling failures (verbatim)
tell moment:        timestamp · quoted words · what they were doing
rival belief:       0-5 · quoted reason
recall:             places named · floor contents named · retell inventions
difficulty verdict: lost / impatient / engaged · would replay?
quotes:             five lines worth keeping
```

## 9. Analysis

1. Pool the five sheets into one table; report counts, not rates.
2. The failed-probe list is the authoring brief: every entry is a noun the prose
   promised and the world did not hold.
3. The recall and retell sections are the immersion verdict. Two of three
   places named is the floor for "this is a place"; one or zero is a corridor.
4. Compare against the machine baseline's probe rate. A wide gap between the
   machine sheet and the human experience means the instrument is measuring the
   wrong thing, and the instrument is the thing to fix next.
5. Feed the top ten authoring fixes into the re-authoring increment; do not
   restate them as recommendations.

## 10. What not to do

- Do not explain the candle, the wax, or the rivals. Discovery is the game.
- Do not observe over the player's shoulder. Record and review.
- Do not run the interview in a group; one player at a time.
- Do not treat a green machine baseline as evidence of immersion. It is not.
