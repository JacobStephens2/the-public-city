# Player-Written Laws Run as Rules, Not as Numbers

A Steward may write any law in plain words. A **reader** turns the words into a **Reading**: one to five clauses, each naming an **Instrument** (a kind of rule, such as `rent-limits` or `voting`), which way it pushes, how hard, on whom, where and when. The engine owns what every Instrument does. A reader never sets a wage, a rent or a Flourishing score.

There are two adapters at this seam: a live language model (server-side, or the host page's) and the **clerk**, a pure rule-based reader that ships with the game and works with no connection. Both return the same `LawReading`, checked by the same `normalizeReading`. The accepted Reading is saved in `GameState`, so the same save, law and seed always give the same city.

A law then has a life. Cohorts who lose by it resist, those who gain defend it, and compliance rises and falls. A law can be softened, enforced, repealed or struck down, and it stays in force across Eras.

## Considered options

- **The model writes the effects.** Rejected: ADR 0003 keeps models away from the numbers, and similar laws would do different things.
- **Choose from a list of policies.** Reliable, but it is every other city game.
- **Words to Instruments to mechanisms (chosen).** Any sentence works, and two people who write the same law in different words get the same city.

## Consequences

- An Instrument earns its place by having a mechanism with a cost to someone. No Instrument is free.
- A law outside every Instrument is read as `symbol`: it has a mood and a burden, and little else. The Reading says plainly what the city cannot carry out.
- Cruel laws work as cruel laws work. They are not refused; the people they hurt answer, and the city shows the harm.
- Trade-offs are game balance informed by history, not forecasts of real policy.
