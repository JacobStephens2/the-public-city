/** What people remember about Laws on homes and land. All speakers are fictional. See `lines.ts` for the notation. */
export const HOMES = {
  'rent-limits': {
    more: `
+ renter * g The rent man counted it twice, looking for the raise he was not allowed to ask. I gave him a cup of water. I felt I could.
+ renter * h I had the extra put by in a jar for the new rent, and the new rent did not come. I bought blue curtains. We had been there six years without curtains.
+ c.renter * g My mother did not count the money that night. She just put it in the cup and sat down. I had not known she could sit down.
+ c.renter * g We were supposed to move again and we didn't. I was {age}. I carved my name under the windowsill, because now it was worth doing.
+ o.renter * g At my age you do not want new stairs. I know where these ones creak. Let me keep my stairs, I said, and it seems somebody heard.
- boss * a I have a roof on {street} that wants mending and a rent that will not mend it. So it leaks. They blame me when it rains.
- boss.o * w My father left me four houses so I should never have to ask anyone for anything. Now I ask the city what I may charge for a room.
- newc * w Nobody gives up a cheap room. We walked {street} from end to end, and every door had somebody behind it who was staying put.
- y * w I wanted a place of my own when I married. There was none to be had at the fair price, and a man in a doorway who knew of one at the other price.
= * * w The Millers next door paid what they always paid, and their ceiling came down on the bed. Both of those were the law.
= owner * w We own ours, so it was nothing to us. But I noticed the same faces on the block, year after year, and I had not known I would like that.
= c * w The landlord's boy stopped bringing sweets to school. He said it was because of the law. I said I was sorry, and I was, about the sweets.
`,
    less: `
- renter * a He put the new rent on a slip of paper and slid it under the door. He was still standing there. I could see his shoes.
- renter * w We gave up the front room first. Then we gave up the back room and kept the front. That was the whole of that year.
- c.renter * s I was {age}. They told me to pick what would fit in the wagon. I picked the cat, and the cat did not fit.
- c.renter 1910- s We moved in the night so nobody would see. Everybody saw. A lady held the door for the mattress.
- o.renter * s Thirty-one years on {street}. I know which board to step over in the dark. I still step over it, in the new place, where there is no board.
- hand.renter * w I did the sum on the wall in pencil. Bread, coal, rent. However I put them down, rent came first and the coal fell off the end.
+ boss * g I asked what the rooms were worth, and somebody paid it. I had the whole front painted green. I do not see the crime in it.
+ boss * w I got my price. It was a young pair with no children, and very quiet. The old tenant's boy used to wave to me from that window.
= owner * w New people on the block every spring. I stopped learning the names, and then I was ashamed and started again.
= * * w The furniture stood on the pavement on {street} all day. By evening people had put a cloth over it, for the rain. It was all they could think to do.
= c * s My best friend's house was empty one morning. There was a clean square on the wall where their clock was. I looked at it through the window.
`,
  },
  'tenant-security': {
    more: `
+ renter * p He said out by Friday, and I said show me the paper. I had never said such a thing to a man in a good coat. He did not have the paper.
+ renter * g I planted beans along the back wall. You do not plant beans when you may be gone by August. I had not planted anything in nine years.
+ c.renter * g A man knocked and told us to go, and my mother read him the law through the door. She read it slowly. I think she liked reading it.
+ o.renter * g They may carry me out, I said, but now they must ask a judge first, and he is slow, and I am old. We shall see who finishes first.
+ renter.parent * h My youngest finished a whole year at the same school. She brought home a paper that said so, and I cried over the paper, and she thought it was bad news.
- boss * a He owed me five months. I had my own debts. The court gave him the winter, and nobody asked who was giving me mine.
- boss * w I ask three questions more than I used to before I let a room. I do not like the questions. I ask them all the same.
- newc * w Every landlord wanted a letter from the last landlord. The last landlord was across an ocean, and he had burned the house.
= * * w The constable came to {street} with his paper and went away again with his paper. We all stood on the steps and watched him go. Nobody cheered till he turned the corner.
= owner * w There is a man at number nine who has not paid since spring, and there is a widow at eleven who is only there because of the same rule. I could not write you a law that sees the difference.
= c * g They were going to put Mr. Hobbs out and then they didn't. He gave every child on the street a penny, and he did not have many pennies.
`,
    less: `
- renter * s They set our bed in the street with the blankets still on it. My wife made it. She smoothed it down and made it, right there on {street}.
- renter * a Ten days. I have had colds that lasted longer than ten days.
- c.renter * s I was {age}, and I came home from my lesson and our door had a new lock. My shoes were inside. I could see them.
- c.renter * w We lived in four places that year. When the teacher asked where I lived I told her the one with the tree.
- o.renter * s I left the key in the door for whoever was next. It sticks. You have to lift it a little. I hope somebody told them.
- renter.parent * a You learn to keep everything in boxes. My daughter thought that was what boxes were, she thought they were furniture.
+ boss * g The man had broken two windows and a door and paid for none. I had him out by the end of the month, and I slept that night like a child.
+ boss * w It is quicker now. I signed four in one morning. I did not read the names, and I noticed that I did not.
= owner * w You could tell the first of the month by the furniture on the pavement.
= * * a A chair sat outside number twenty for a week. Nobody took it. It is a good chair. Nobody wanted to be the one who took it.
`,
  },
  'home-building': {
    more: `
+ renter * g New walls smell of lime and sawdust. I stood in the middle of my own kitchen and turned around once with my arms out, and touched nothing.
+ build * p I have carried brick for that whole row. My son will walk by it when I am dead and say, my father did that, and he will be right.
+ hand * h Forty houses went up past {street} before the frost. For once the houses were looking for people and not the other way about.
+ c * g Two rooms for seven of us, and then four rooms. I was {age}. I went and stood in the room with nobody in it, just to hear it.
+ y.renter * h We got a door with a number on it. I had been a lodger all my life. I went out and came in again, and went out and came in.
- owner * a They built so close I can hear the neighbor's spoon in his cup. I have never met him. I know he takes two sugars.
- owner * w There was a pear tree at the back where the new row stands. It was not my tree. I only looked at it for twenty-six years.
- farm * s They paid me fair for the low field. I went by after. There was a man hanging out shirts where I used to turn the plow.
- o * s I went for a walk and got lost four streets from where I was born. It was all doors. I had to ask a child the way.
= * * w All day it was hammers. Then one Sunday it was quiet, and I missed them, and I thought, well, that is how you know you live in a city.
= c * g We played in the houses before the people came. I was {age}. I was always the lady of the one on the end.
`,
    less: `
- renter * a No more houses, they said, it is full enough. We were nine in three rooms. I wanted to know which of us was the enough.
- renter 1945-1985 s The letter called our street a blight. I looked the word up. It is a thing that happens to potatoes.
- owner 1945-1985 s They gave us four thousand dollars and ninety days. My mother washed the front steps the morning the machine came. She would not have it said.
- build * w No permits, no work. I sharpened every tool I own, twice, and then I sharpened the kitchen knives, and then I started on the neighbors' knives.
- c.renter * s They pulled down the row across from us. You could see the wallpaper of every room, all the way up. I was {age}. One had ducks on it.
- y * w Four of us shared the one room on {street}, and slept in turns. The bed was never cold. I will say that for it.
+ owner * g They wanted to put a tall building where I get my sun. Now they cannot. I sat in my yard with my face up like a cat.
+ boss * g What I own, nobody can make more of. My lawyer explained it to me, and I bought him lunch.
= * * w The street stayed just as it was, pretty as a plate. Then I noticed all the young ones were gone and nobody had said goodbye.
= o * w I was glad of the quiet at first. After a while I would have given a good deal for one crying baby.
`,
  },
  'home-ownership': {
    more: `
+ renter * p They let us keep the house. My wife went round and touched each wall, as you would touch a horse you had just bought.
+ hand * p I signed my name four times. My hand shook so, they are four different names. The house does not mind.
+ c * g They let us keep the house we built. I was {age}. My father picked me up and let me pull the bell, and it was our bell.
+ owner * g Paid in full. I keep the paper in the bread box, because if there is a fire that is the thing I would save, and after it the bread.
+ barred * p My grandfather was not let own the ground he slept on. I planted a rosebush by the step, right at the edge, where everybody has to walk around it.
+ o * h I have told my children for years there would be nothing to leave them. I will have to stop saying it. I was rather used to it.
- boss * a They took a tract that has been in my family since the first survey and cut it up like a pie. I was thanked. In a letter.
- boss * w The city wanted my nine empty lots for people with no houses. I had been meaning to do something with them. I had been meaning to for eleven years.
= renter * w The people across {street} bought theirs, and the first thing they did was fix the gutter. We could hear the rain go down it properly. I lay there and listened.
= c * w Everyone at our end was painting doors. I asked my mother when we could paint ours, and she said, when it is ours, baby.
`,
    less: `
- owner * s I built that house. I do not mean I paid for it. I mean I can tell you which nail is bent.
- owner * a The man said it was for the good of the city. I asked him which part of the city I was.
- c.owner * s I was {age} when they took the house. I had a tooth hidden in the wall there. I suppose somebody lives with my tooth.
- hand * w We were two payments from the end. Two. My husband still does the subtraction when he cannot sleep.
- o.owner * s My wife is buried from that house. I do not know how to say it better than that. They want me to say what it is worth.
- renter * w There was a time we thought we would buy. Now one man owns from the corner to the church, and he has never once walked down it.
+ boss.owner * p I own the whole of the south side now. I drove past it slowly with my son and he asked who all those people were.
+ boss * w It was cheap, and it was legal, and there was a doll on the stairs. I had the stairs swept.
= * * w Our street used to have eleven names on eleven doors. Now all the envelopes go to one office.
= y * a They told us all our lives to save up and buy. So we saved, and then they changed what you could buy.
`,
  },
  'housing-standards': {
    more: `
+ renter * g The inspector put his fist through our wall, not in anger, only to show the landlord he could. In a week we had a new wall.
+ renter 1850- g There was one privy for sixty of us, and then there were four. You may laugh. You have never stood in that line in January.
+ c.renter * g They made him cut us a window. I was {age} and had never woken up from the light before. I thought something had gone wrong.
+ parent.renter * h I had stopped telling my daughter not to lean on the rail, since there was no rail. Now there is a rail, and I tell her not to lean on it.
+ o.renter * g I am {age} and I have just had my first dry winter. My knees do not know what to make of it.
- boss * a Three coats of paint, a second stair and a bucket on every landing. For people who burn the banisters to keep warm.
- boss * w I fixed all of it. Then I had to put up the rent to pay for it, and the ones who had asked for the window could not stay to look out of it.
- poor.renter * s They nailed a board across our door and said it was not fit to live in. We knew that. We were living in it.
= * * w On {street} they shut the worst house and fixed the second worst. So then there was a new worst house, and everyone looked at it.
= build * w Sound work, that rule asks for. I have been doing sound work for years at half the price of the fellow who does not. It is nice to be asked.
= c * g A man with a little hammer went down the street tapping all the houses, like a doctor. Ours was well.
`,
    less: `
- renter * s The stair had been bad since autumn. I had told him twice. My neighbor was a small woman, and it held everyone but her.
- renter * a I pushed a rag in the wall and the wall came away with the rag.
- c.renter * s There was a fire on the next street. I was {age}. A lady passed her baby out of the window, and a man I knew caught it. I dream about when he drops it, but he did not drop it.
- parent.renter * w We put the crib legs in tin cups of water, so the bugs would drown before they got to her.
- o.renter * w I wear my coat to bed, and my hat. My wife says I look like a man waiting for a coach.
+ boss * g No more little men with notebooks. I put six rooms where there had been three and every one was let by Sunday.
+ build * w He said make it cheap, and there was no rule any more to hide behind. I made it cheap. I would not let my own cousin live there.
= * * w You could smell the new row before you could see it. That was sewage, and it was the new row.
= owner * w Ours is sound, my husband saw to it. But we share a wall with the house next door, and I lie there and listen to it settle.
`,
  },
  'land-tax': {
    more: `
+ renter * g The lot on {street} had sat empty all my life, waiting to be worth more. That year somebody built on it. I moved into the waiting.
+ hand * g The lord of nine empty acres paid for once. My pay was the same on Friday as it was on Thursday. I had to look at it to be sure.
+ c * g They had to do something with the big empty lot, so for one summer they let us have it. I was {age}. I was first base.
- owner * w The house has not changed. I have not changed. But the ground under us got dearer, so now I owe money for standing still.
- o.owner * s I have the house and I have nothing else. They sent a bill for the house. I offered the man a chair and told him to take his pick of the rooms.
- boss * a My grandfather had the foresight to buy when it was mud. I am being fined for my grandfather.
- farm * w They tax my beans as if there was a shop standing on them.
= * * w The big estate past {street} sold off its orchard to pay. We walked in and ate the last apples. They were not even good, and we took bags of them.
= build * g When it costs money to let a lot sit, the telephone rings for a man with a hod. I mean in a manner of speaking. My boots wore out that year from the walking.
`,
    less: `
- renter * a The church pays none, the college pays none, the big house pays none. I pay when I buy soap.
- hand * w The lot across from us is worth a fortune, they say. It has a dead dog in it and a fence.
- parent * w They let the great houses off, and the school shut its top floor. My girl has her lessons on the stairs.
+ boss * g I am holding the corner of {street} for my grandsons. It costs me nothing to hold. That is the beauty of ground.
+ owner * g They took the tax off the house, and I went and bought a second pig. I called him the Assessor.
+ o.owner * g I had made up my mind to sell. Then the tax came off, and I unpacked the one box I had packed. It was only spoons.
= * * w They said it would bring in building. I have walked past the same hole in the ground for eight years, and I could draw it for you.
= c * w I asked my father why nobody lived in the big field with the wall round it. He said somebody owned it. I said, but where are they?
`,
  },
};
