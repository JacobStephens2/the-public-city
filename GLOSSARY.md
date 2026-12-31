# The Public City: A Sociological Atlas of Philadelphia

A multi-era sociological city-building and civic-governance simulation grounded in Philadelphia's history and geography, from ~1682 to the near future.

## Language

**Steward**:
Philadelphia's evolving civic authority—spanning from colonial Proprietorship through municipal consolidation to modern governance—whose available actions are constrained by institutional inertia and the legitimacy of the city's **Cohorts** and **Factions**.
_Avoid_: God-Mode Player, Architect, Mayor (as the player's permanent role)

**District**:
One of ~15–25 historically named Philadelphia territories anchored to real Delaware and Schuylkill geography (such as Old City, Southwark, Kensington, or Germantown), acting as both a lived neighborhood and a political ward.
_Avoid_: Ward (as a separate polygon layer), Census Tract, Tile, Parcel

**Cohort**:
A composite group of residents within a single **District** sharing intersecting class, origin, religion or worldview, and civic ideology attributes, acting as the atomic unit of the sociological simulation.
_Avoid_: Pop, People Group, Ethnic Bloc, Citizen

**Civic Institution**:
A local mediating organization within a **District**—such as a church, mutual-aid society, guild, union, school, or ward club—that anchors social solidarity, buffers **Anomie**, sustains **Plausibility Structures**, and channels **Cohort** power.
_Avoid_: Building, Facility, Amenity

**Faction**:
An organized political or social coalition that aggregates power from **Cohorts** and **Civic Institutions** to contest municipal legitimacy, policy, and resources.
_Avoid_: Interest Group, Party (exclusively)

**Transit Corridor**:
A river, rail, streetcar, or arterial link connecting **Districts** that shapes commute access, commercial exchange, and cross-neighborhood social contact.
_Avoid_: Road, Street Segment, Highway

**Anomie**:
A breakdown of shared social norms and expectations within a **District** triggered when rapid demographic turnover or economic shock outpaces its **Civic Institutions**.
_Avoid_: Unrest, Unhappiness, Crime Rate

**Plausibility Structure**:
The web of **Civic Institutions**, shared narratives, and everyday practices that makes a social order feel legitimate and natural to its **Cohorts**.
_Avoid_: Propaganda, Morale, Public Opinion

**Era**:
A distinct historical phase of Philadelphia's evolution (~1682 to ~2050) that shifts available **Civic Institutions**, economic technologies, and macro-migration pressures.
_Avoid_: Level, Stage, Chapter

**Historical Current**:
An exogenous national or global force—such as the American Revolution, the Erie Canal, European famine migration, or industrial shifts—that acts upon Philadelphia from outside while leaving the city's internal trajectory open to alternate history.
_Avoid_: Global Timeline, Scripted Rail

**Inflection Point**:
A major historical or emergent civic crisis through which Philadelphia's trajectory branches systemically into alternate histories rather than following a fixed script.
_Avoid_: Scripted Event, Cutscene

**Sociological Lens**:
An inspectable view over the city that exposes the underlying social forces—such as class and spatial rent, solidarity and **Plausibility Structures**, institutional power, or spatial sorting—driving civic outcomes.
_Avoid_: Debug View, Cheat Overlay

**Street Voice**:
A context-sensitive quote or broadside attributed to a specific **Cohort** reacting to lived changes in its **District**, either generated dynamically or drawn from period-grounded templates.
_Avoid_: Flavor Text, Bark, Notification

**Sources Codex**:
The in-game primary-source bibliography linking every **Sociological Lens**, **Historical Current**, **Inflection Point**, and **Human Flourishing** metric to the historical records and sociological theories behind it.
_Avoid_: Wiki, Help Menu, Credits

**Human Flourishing**:
The multi-dimensional humanist evaluation of how well **Cohorts** can live—spanning material and bodily security, social belonging, dignity free from exclusionary closure, civic voice, and cultural vitality—measured both city-wide and across **Cohorts** to expose inequality.
_Avoid_: Score, Happiness, GDP, Approval

**District Petition**
A request to raise Bodily Health, Civic Voice, or Social Belonging for the least-served **Cohort** in a **District**. The first success in each District earns its seal for the current **Era**. Ordinary petitions can be passed over freely. Pledging gives the **Steward** up to two turns to meet the target.

**Urgent Petition**
When the Equity Floor is below 50 and a local need is below 40, residents can set a shared deadline for one or two Districts. The Steward must meet one target within two turns or lose Legitimacy. An unpledged Atlas project can satisfy either request. A pledge commits the Steward to the chosen District.

**Law**
A rule the **Steward** wrote in their own words and signed. It stands across **Eras** until it is repealed, struck down or ignored to death.
_Avoid_: Policy Card, Decree (unless signed against majority support), Buff

**Reading**
What a reader understood a **Law** to say: one to five clauses, each an **Instrument** with a direction, a reach and a scope. Saved with the Law, so replays never ask again.
_Avoid_: Interpretation, Prompt Result, Parse

**Instrument**
A kind of rule the city knows how to carry out, such as rent limits, the vote or quarantine. The engine defines what each one does and who pays for it.
_Avoid_: Lever, Modifier, Effect

**Compliance**
How much of a **Law** people actually obey, from 0 to 100. Resistance wears it down; enforcement and habit build it up.

**Household**
A named family living through the whole game. Its members are born, work, move, remember **Laws** and die. One per **District**.
_Avoid_: NPC, Citizen, Character
