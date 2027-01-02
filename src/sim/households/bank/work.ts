/** What people remember about Laws on work. All speakers are fictional. See `lines.ts` for the notation. */
export const WORK = {
  'fair-pay': {
    more: `
+ hand * g The first full pay, I walked past the house and round the corner so I could come home again with it.
+ hand * p I asked for nothing on credit that Saturday. The grocer had his pencil out already, and he had to put it back behind his ear.
+ poor * h I bought meat and I bought it on a Tuesday. There was no birthday. It was only Tuesday.
+ c * g My father came home before dark with a fish wrapped in paper and danced with it. I was {age}. The fish was dancing too.
+ w.hand * p Now I bring home as much as the man at the next bench. He does not mind as much as he thought he would. He asked me how I tie my thread.
- boss * a I paid what the work was worth. Now I pay what the law says it is worth, and I have let two go, and I should like someone to come and tell them why.
- shop * w I pay the boy more than I pay myself. He bought me a coffee out of it. I could have wept into it.
- y * w They used to take on beginners. Now it is all, can you do it already? I could do it already if they would let me begin.
= artisan * w The girl at the bakery stopped working nights at the other place. She looks about ten years younger. The rolls went up a penny.
= * * w My brother got the raise. My other brother got the sack. They had the same boss and the same mother, and dinner was very quiet.
`,
    less: `
- hand * a Same loom, same hours, same coat. They took a tenth off, and the foreman said we were all in it together. He said it from the stairs.
- hand * w We cut the coffee, then the paper, then the church plate, then the coal. It is surprising what order you find you put things in.
- poor.parent * s I cut my dress down for my daughter, and she looked so fine in it. I told her it was too small for me. It was not too small for me.
- c * w My father gave my mother his pay and she counted it, and then she turned the envelope over and tapped it. I was {age}. I can hear that tap.
- o.hand * a Fifty years, and I am paid less than when I began. I am better at it than when I began, too. I just want that written down somewhere.
+ boss * g The order was going to go to New York, and it stayed here. I kept every man on. A smaller loaf, but they all had one.
+ boss * w I saved enough that year to give the men a dinner. They came, and they ate it, and nobody talked.
= artisan * w Half {street} took to buying their boots mended instead of new. I mended them. You can tell a good deal about a year from the heels.
= * * w There was a man on our row who took a second job, and then a third. His little boy asked mine if fathers were allowed to be awake.
`,
  },
  'shorter-hours': {
    more: `
+ hand * g The whistle went and there was still sun. We all stood in {street} squinting at each other. I had worked beside some of those men for years and never seen the color of their eyes.
+ hand.parent * g I had only ever seen my children asleep. The little one asked my wife who I was, and then he showed me his frog.
+ c * g My father was home while it was still light. I was {age}. He did not know what to do. He asked if I wanted to see him walk on his hands.
+ hand * p Sunday, and then another one a week later. I took off my boots and looked at my feet, and told them so.
+ o * g I sat on the step for an hour, doing nothing. I was {age} years old. I had to be shown how.
- boss * a I pay for a day and I am sent most of a day. The machines do not get tired. I walked around them by myself at six o'clock, all quiet.
- shop * w Closed by law, and the whole street walking past my door with money in its pocket.
- poor * w Fewer hours is a fine thing if they pay you the same. They did not pay me the same. I spent my evening off worrying about it.
= * * w People took up the oddest things. A man on {street} learned the cornet. We all had to learn it with him.
= artisan * g I have always kept my own hours, which is to say all of them. But the fellows from the works came by to talk, now, and I found I liked talking.
= * * w Half the city was free at the same time. I had never seen the river bank so full of people looking at the river.
= artisan * w They ask when I close. I say, when it is done. My wife has cut out the notice about the new hours and put it under my plate.
- boss -1830 w The men put their tools down at the bell, in the middle of a board. I stood and looked at that board.
`,
    less: `
- hand * w I leave in the dark and I come back in the dark. I asked my wife what color we had painted the door.
- hand * a They stopped the clock in the shop so we could not see it. But you know. Your back knows.
- hand.parent * s My girl took her first step at four in the afternoon. My mother told me about it, and showed me where on the floor.
- c * w I was {age} and I took my father his dinner, and he fell asleep with the spoon in his mouth. I waited. Then I took it out, like you do for a baby.
- slave * a He has found another hour in the day and put me in it.
- y * s The boy next to me nodded off standing up. It was the belt that caught him. It was past ten at night.
+ boss * g We filled the order and we filled the next one. I had not seen the stockroom empty since my father's day.
+ boss * w They finished it in the time I asked for. I went down to say thank you, and I could not find one of them who was looking up.
= * * w You could set your clock by the feet on {street}, going out before the birds. Then it was so early it was no use setting a clock by.
`,
  },
  'child-labor-ban': {
    more: `
+ c.big * g I handed in my apron. I was {age}. The next morning I woke up at five anyway, and I lay there, and lay there, and nobody came.
+ c.big * g I can read now. I practiced on the sign at the mill, the one I used to walk under. It says No Loitering.
+ parent * g His hands are getting soft. I look at them when he is asleep. I never saw a boy's hands on a boy before, not on one of mine.
+ parent.hand * h We went short that year without her pay. She reads to us out of the primer after supper. It is about a dog. We are all very taken with the dog.
+ o * s I went into the works at eight years old. They stopped it when I was {age}. I was glad, and I went out in the yard for a while.
- poor.parent * w The law said she was too small to work. It did not say what she was the right size to eat.
- boss * a They crawl under where a man cannot. I did it at their age. I have the scar, and I am none the worse, and I own the place.
- c.poor * a I was the only one of us who had a job, and they sent me home with a book. I was {age}. I threw it on the roof. I got it down the next day.
= * * w The street was full of children in the middle of the day. I had honestly not known there were that many.
= teach * w Forty new ones on Monday. Some of them fell asleep by ten. I let them. I read to the ones who were awake, quietly.
+ o * g My wrists never grew right, from the work. I hold my grandchildren's wrists sometimes. They think it is a game.
`,
    less: `
- c * w They gave me a stool so I could reach. I was {age}. I was proud of the stool for about an hour.
- c 1800- s The girl at the next frame had long hair, and she forgot to tie it. I was {age}. I tie mine even to sleep.
- parent * s I carried my boy to the gate on my back, because he was still sleeping. I put him down and he walked in. He did not look round. He was being big for me.
- parent.hand * a They pay him a third of what they paid me, and then they let me go. So he keeps me. He is nine. He gives me my tobacco money.
- o * a I thought we had finished with this. I stood on {street} at six in the morning and watched them go by, little caps, and I knew how each one's feet felt.
+ boss * g Small hands, quick eyes. I have never understood the fuss. They sing, you know. I have heard them singing.
+ poor.parent * w It is four coins every Friday. She puts them in my palm one at a time, and she watches my face. I have to be careful about my face.
= teach * w There are nineteen names in my book and seven in the room. I still call all nineteen. It seems the least I can do.
= * * w There was a boy who sold matches at the corner of {street}, and he could do any sum you gave him. In his head. He charged a penny for it.
= * -1800 w The boy who blows the fire at the smith's is about seven. He told me he was the man of the house. I said I was pleased to meet him.
`,
  },
  unions: {
    more: `
+ hand * p We walked in together, forty of us, with our hats on. The foreman looked at the hats, and then he got up and found us some chairs.
+ hand * g I had a card with my name on it. I kept it in my shirt. My wife washed the shirt, and so I have a card with nobody's name on it, and I still have it.
+ artisan * p I have been a {work} for years, and all that time I thought I was the only one who was angry about the lamps.
+ w.hand 1830- p They laughed when the girls walked out. Then they had to eat their dinner and there was no one to bring it, and wear their shirts, and there was no one to make them.
+ c * p My father put me up on his shoulders for the march. I was {age}. I had a sign. I could not read it, so I shouted what everybody was shouting.
- boss * a I knew every man there by his first name. Now I am to speak with a committee. I asked the committee how its baby was and it said that was not on the list.
- boss * w Six weeks shut. I sat in the empty shop with the books. In the fourth week I found myself talking to the big press.
- newc * a They said the union was for every working man. Then I asked for the paper to sign and they said, not that kind of every.
= * * w There was a line of them outside the gate on {street} for five weeks, in the rain. I did not know who was right. I brought out soup.
= shop * w I let them have flour on trust till the strike was over. I am still owed for nine sacks. Best thing I ever lost money on, my wife says. I say it was flour.
`,
    less: `
- hand * a Five of us had talked in Nolan's kitchen, only talked. On Monday, five lockers were empty and Nolan would not meet my eye.
- hand * s They brought the horses down {street}. We had linked arms, because somebody said that horses will not step on people. That is mostly true.
- artisan * w I was put on a list. You never see the list. You only see the man's face change, when you tell him your name.
- c * s My father came home from the meeting with his head tied up in his shirt. I was {age}. He told me he had walked into a door. My mother said, yes, a door with a badge.
- o.hand * w Three times in my life I have seen it built up, and three times knocked down. I still have the banner. My daughter uses it to keep the dust off the good table.
+ boss * g The gates opened at six and they came in. Not one of them said good morning, but they came in.
+ newc * w They were hiring, and I had four mouths at home. I did not know why they were hiring. A woman spat on my coat to explain it.
= * * w They took down the hall on {street} and I got a door out of it, a good one. It has a slot in it at eye level. I never did fill it in.
= shop * w I sold more whiskey and less meat that month.
`,
  },
  'safe-work': {
    more: `
+ hand * g They put a cage over the belt. It cost them about two dollars. I knew four men who would have liked it sooner.
+ hand * w I lost two fingers, and they paid me for two fingers. It used to be you lost the fingers and the job, and were billed for the mess.
+ iron * g The whistle blew to say something was wrong, and everyone stopped, and it was nothing. I stood there thinking, look at that. We stopped.
+ parent * h My son goes up on the high work in a harness now. He complains of it. I tell him it is the finest coat he owns.
+ c * g My father had all his fingers and I thought that was usual. Then I met the other fathers. I was {age}.
- boss * a I have a man here now whose whole trade is to stand and look at my ladders.
- boss * w One accident, and it took the profit of a whole year. I went to see the widow. She gave me tea. I would sooner have paid it twice.
- shop * w They want a rail, a sign and a bucket of sand. There are two of us here, and one is my mother.
= * * w You used to see so many men on {street} with a sleeve pinned up. I noticed the children had stopped playing at it.
= care * g We kept a bed ready for the works every Monday. That year it was empty so often we started hanging our coats on it.
+ artisan.parent * h My daughter wants to learn my trade. I used to say no. Then they made it so you have to be fixed to something when you are up there. So I said, we shall see.
+ a * g There is a rail there now. I put my hand on it every day, and I think about who it was that they put it up for.
`,
    less: `
- hand * a They took off the guards because they slowed the wheel. Well, it does not slow for anything now.
- hand * s They sent a boy to tell her. They always send a boy. He stood at the door on {street} turning his cap around, and she knew by the cap.
- iron * w I was hurt on a Thursday. On Friday there was a man standing in my place, in my gloves.
- parent * s My son said it was only his hand, Mama, it was only the left. He was comforting me.
- c * s The men were carrying my uncle home on a door. I was {age}. I ran ahead to open ours, and I felt important. I have been sorry about that ever since.
+ boss * g No more forms, no more little men with chalk. We ran at full speed all summer, and I bought a carriage with a green stripe.
+ boss * w Quicker, yes. I stopped going down on the floor, somewhere around then. I told myself it was the stairs.
= care * a I sew them up and send them back. I have started to recognize the machine by the wound.
= * * w At the works they put sawdust down and carry on. My cousin told me that. He said it is very good sawdust.
= * -1830 w A man fell from the frame of the new house and by noon there was another man up there, whistling. I crossed over to the other side of {street}.
`,
  },
  training: {
    more: `
+ y * h The master took me on and never asked where I was from. He asked me to draw a circle by hand. So I drew it, and he measured it, and he said, start Monday.
+ barred * p I was the first one of us they ever let hold the tools. I held them as if they were eggs. An old fellow said, son, they are for hitting things.
+ barred.parent * p My son has a trade, with a paper to show for it. I hung it in the front window, facing out.
+ hand * g I was {age} and I went back to learn a new job, in a room full of boys. They called me Grandfather. I beat every one of them at the test.
+ c * h They let us watch the glassblower. I was {age}. He made a horse. I have wanted only one thing since.
- artisan * a I kept that trade good for thirty years by not letting in every boy with a mother. Now look at that joint. You could put your hat through it.
- artisan * w There are three of us now for the work of two. They are nice young men. I taught them. I wish I had taught them slower.
= * * w There was a sign up on {street} for a year saying hands wanted, all welcome. I walked by it so often that when it was gone I nearly walked into the wall.
= boss * w I took six on because they paid me to. Two were useless and three were adequate. One of them runs the place now.
`,
    less: `
- barred * a I could do the work. I did the work, for him, at night, and he put his name on it. By day I was not allowed through the door.
- y * w They want seven years, and a fee, and an uncle. I have got seven years.
- barred.parent * s My boy built a little chest, with corners like a cabinetmaker. The master turned it over and over. Then he asked who it belonged to.
- hand * w They closed the training shop, and they gave us the calendars off the wall.
- c * s I wanted to be a builder of ships. I was {age}. The man was not unkind. He said, not you, and gave me a wood shaving to take home.
+ artisan * g It is a proper trade again. You know a man's master, and his master's master. I can tell you who planed that board by looking at it.
+ artisan * w Only sons of members now. My son does not want it, he wants to go to sea. The best boy I ever saw lives on {street}, and his name is wrong.
= * * w All the shops on the good side wanted a letter from somebody. I noticed it was the same six somebodies.
= o * w I was let in by luck, years ago, when a man was short-handed. I have thought about that every day of my life. There are plenty without the luck.
- hand * w I asked could I learn the next job up. He said that we did not do that here. I asked what we did do here. He said I was doing it.
- o * w I know how to do four things, and nobody will take me on to do any of them, since I never had the paper. I have never known a shelf to ask for the paper.
`,
  },
};
