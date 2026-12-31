/**
 * Things that happen to a family whether or not anyone passes a Law.
 * All speakers are fictional. Every row uses `=`: there is no side to take. See `lines.ts` for the notation.
 */
export const LIFE = {
  married: `
= * -1860 g We were married in my mother's kitchen, and the cat walked through in the middle of it, and nobody dared to laugh until I did.
= m * g I asked her on {street}, in the rain. She said, ask me again under that roof. So I did.
= w * g He had practiced a speech. I could see his lips going. I said yes before he got to the end of it, and he finished it all the same.
= * 1900- g Her family sat on one side and mine on the other, and no one spoke. Then both the grandmothers went for the same chair, and after that it was all right.
= * 1965- g We got married at City Hall on our lunch hour. The clerk was eating a sandwich. She cried on it.
= w -1900 w My mother gave me her good pan and told me three things about husbands. The first two turned out to be true.
= m.shop * g She came in for thread four days running. Nobody needs that much thread. On the fifth day I asked her what she was sewing, and she said, nothing.
= w.mill 1815-1950 g He could not make himself heard over the looms, so he wrote it on the wall in chalk. I wrote yes underneath, and the foreman wiped it off, both parts.
= * -1900 g We had a goose, a fiddle and nine people. The fiddle gave out first.
= newc * g His people and mine had no words in common, so everybody just kept filling up everybody's plate.
= * 1920- g We ran for the last car in our wedding clothes, and the whole car stood up and made us sit.
= barred 1790-1870 p We stood up in our own church in front of our own people, and he wrote it in the book, her name and mine. Nobody can say now that it did not happen.
= pair 2004- g Thirty people in the yard and a cake that leaned. My father-in-law had to learn a new sentence for it. He practiced it on the bus.
= * 1850-1930 g We had our picture made, standing next to a paper garden. You had to hold still for so long that we look as if we had been told bad news.
= w 1890-1950 g He won me a doll at the church fair, and then he carried it home for me through the entire neighborhood, past all of his friends.
= m 1942-1953 w We had a three day pass and a borrowed ring. My wife says that she married the uniform and had to wait two years to see who was in it.
= * 1945-1985 g The hall was over a garage. When the band stopped you could hear somebody fixing a muffler, and we danced to that.
= * 1995- g We met on the wrong bus. We were both on it by mistake. We rode it to the end.
= * 2012- g We met on a telephone, like everyone. I had said that I was taller. It turned out that we had both said that.
= * 2021- g Eleven people in masks and ninety on a screen. My aunt had herself upside down for the whole of it.
= a -1850 w I had a house and no wife, and she had a cow and no house. We were very polite for a year. Then one day the cow got into the parlor.
`,
  born: `
= m * g They put {child} in my arms, and I forgot how to stand. My wife told me from the bed, bend your knees, you fool.
= w * g {child} came at sunrise with one fist up, like someone hailing a boat.
= m * h I went out on the step after {child} was born, and told a man who was passing. I did not know him. He shook my hand for a long time.
= w * w I counted {child}'s fingers and then I counted them again in the night, in case.
= w * h The first thing {child} ever did was sneeze. I said God bless you. It was the first thing I ever said to my own child, and I thought, yes, that will do.
= m * p I made the cradle for {child} out of a crate. You can still read it if you turn it over. It says This Side Up.
= w -1920 g The midwife held {child} up to the window, and said, there, that is {street}, it is not much but it is yours.
= m 1950- g They let me hold {child} at the hospital, and I walked up and down saying the names of the streets, in order, up to where we live.
= w * w {child} would only sleep on my left arm. I learned to do nearly everything with the right.
= m * w I had forty dollars or so to my name the day that {child} was born, and I went out and spent some of it on a hat for a person with no hair.
= w * h I whispered something to {child} before I let the others in. I am not going to tell you what it was.
= m 1900-1960 w They kept me in the hall with the other fathers. Nobody spoke. We had all smoked the same cigarette by the end.
= w 1920-1965 h They had put me to sleep for it. I woke up and asked whose baby that was.
= * 1985- g We had seen a picture of {child} already, all gray, like weather. Then there was the actual weather.
= w 2010- w {child} was born at four in the morning and I was back at work in six weeks. I kept a picture in the supply closet.
= * 1850-1910 h We put {child} in a drawer by the stove, with the drawer open. I say that because people ask.
= w 1800-1900 w I went back to work on the ninth day. I could hear {child} from there, or I thought I could, through two walls and a street.
= * 2028- h {child} came in the hot week, when the lights were out. The midwife did it by a phone. The first thing {child} saw was a phone, held up like a star.
`,
  childDied: `
= * -1925 s We had {name} for {years}. I do not say lost. I know just where the grave is.
= w -1935 s I had just let down the hem on {name}'s good dress. I left the pins in. They are in it yet.
= m * s I made the box myself. I would not let anyone else. It was the best joint I ever cut, and I hope I never cut another like it.
= w * s People said there would be others. There was a {name}, and there was one of {name}, and I would thank them to remember it.
= * 1935- s The doctor did everything there was. I want to be fair. The room was so clean, and there was a balloon.
= c -1935 s They put a sheet over the looking glass. I was {age}. I had {name}'s half of the bed, and I kept to my half.
= * -1935 s It was the fever that went down the row that summer. It took {name}, and next door it took nobody, and she and I could not look at each other over the fence.
= w * s I kept one thing of {name}'s, and I will not tell even my husband which.
= m -1935 s I walked to work the next day as I always do, and the fellows took off their hats, all down the line, without a word. That was {name}'s funeral, as far as I am concerned.
= * -1935 s We gave the next one the same name. People do. But I never once called the new one in without the other one looking up, too, wherever that is.
= * 1935- s The school sent home {name}'s desk things in a bag. There was half a sandwich drawn on the back of the sums.
= c * s {name} was always the one who went first into the cold water. I was {age}. Now I have to go first.
= * 1850-1930 s We had the photograph man in, after. It is the only picture we have of {name}. People think that {name} is asleep in it, and I let them.
= w 1800-1930 s It was the summer sickness, that takes the babies. The doctor said to give {name} good milk. He did not say where that was.
= m 1860-1896 s The box was so small I carried it on my lap, on the horsecar. I do not remember the street. I remember that a man gave me his seat.
= * 1950- s They have a room for it, with a sofa, and a box of tissues, and a painting of a boat. I could draw you that boat.
`,
  widowed: `
= w * s I still cook for two. I cannot seem to learn how to make less.
= m * s She did the talking for both of us. I stand in the shop and people wait, and I do not know what to say about the weather.
= w * s His boots were by the door. I walked around them till the spring.
= m * s I found her list in the flour. Salt, thread, ask him about the step. I fixed the step.
= w * w They all came with pies. After a week they stopped coming, and I had eleven dishes to give back. It got me out of the house. I think that is what the dishes are for.
= m * s I reach over. That is all. I still reach over.
= w * a People tell me that he is in a better place. This was a good place. He had just fixed the roof.
= m -1950 s I did not know that the bread had to be started the night before. All those years. I thought that it was just there in the morning.
= m.a 1978-2025 s Her voice is on the machine still. I ring the house from work. I know nobody is going to pick up.
= w * w I sleep in the middle now. It took me two years to get to the middle.
= m * w I wear the scarf she made. It is a terrible scarf. She knew it was.
= w * s I had one more thing to tell him. It was only about the neighbor's dog.
= w 1850- s I wore his coat to the market all that winter. I kept finding things in the pockets. A nail. A peppermint.
= m 1870- w My daughters had a meeting about me. I listened from the stairs. I am to have Sundays at one and Wednesdays at the other.
= w 1935- a There is a form where you have to say that you are a widow. There is a little square for it. I went over the edges.
= * 1990- s I still pay for the other phone. I do not call it. I only like to know that it could ring.
= m 1800- s I have had to learn which are her cups. All of them, it turns out.
= w 1900- w Forty people came back to the house, and I washed forty cups, and I would not let anybody help, because after that there was nothing.
`,
  orphaned: `
= * * s I went to tell my father the news and I was in the doorway before I remembered. The news was about the funeral.
= * * s I have my mother's hands. I noticed it on the bread. I had to stop and wash them.
= * * w He left me his razor, his debts and the way he clears his throat. My wife says I do it at the exact same time of night.
= c * s The house was full of people's coats. I was {age}. I hid in under them because one of them smelled right.
= * * s She had put money by for the burying, in a stocking, with a note that said, do not let them talk you into brass handles.
= * * w I found that I was the oldest one in the family. I was at the sink. I had to stand up straighter, I do not know why.
= * * s My mother's garden came up the next spring, in rows, just as if she had only gone in to answer the door.
= * -1930 w We divided it up. I had the clock. My brother had the good chair. Neither one of us can stand to look at the other's house.
= * 1950- s My father kept every key he ever had. There were forty-one, in a coffee can. I tried them all. I do not know what I thought was going to open.
= * * s I knew it was the last time and I talked about the price of fish. That is what we did, he and I. I think it was all right.
= m 1850- s He taught me to shave by letting me shave him first. I did my own this morning, and I held my chin up for him.
= * 1870- w We found every letter we had ever sent, tied up with a bootlace, and one to us, not sent. It was about the weather.
= w 1900- s I have her recipe for it. It says, flour, enough. It says, cook till done.
= * 1980- w I had to ring up and stop the newspaper, the gas, the milk, the whole of it. They all said that they were sorry for my loss, and was there anything else.
= * 1800-1900 s My father signed with a mark, and I have it, on one paper. It is a very careful mark.
`,
  cameHome: `
= y * w I had said that I would never live on {street} again. My old hook by the door was empty. They had not put anything on it.
= a.mum * w I came back to look after them. My mother met me at the door and told me I looked thin, and gave me a list.
= o * g {name} has come home. I went and aired the bed, and I was so slow about it that I was still there when it got dark.
= o * g I heard {name} on the step. You know a foot. I had my face all ready to be cross.
= a.dad * h My father could not manage the stairs any more. We did not talk about that. We talked about how good the front room was for sleeping in.
= a.w.dad * g I came back with one bag and a child on my hip. My father looked at the two of us, and got down another cup.
= o * w {name} says it is only until spring. That was some springs ago. I do not bring it up.
= a.mum * w My mother had started to call me by my uncle's name. I answered to it. It is a perfectly good name.
= a 1900- w I had a room in New York, and a plant. The plant has settled in better than I have.
= a 1980- w I am {age}, and I am in the bunk bed. I hit my head on the same place.
= o 1945- g {name} has come home, with a car full of boxes and a cat we were not told about. I have told the cat that it is only for a visit. It has my chair.
= a 1800-1900 w I had been out to Pittsburgh, to make my fortune. My mother asked to see it. I showed her my boots.
`,
  firstVote: `
= * * p I voted today. It took about as long as buying a stamp. I walked round the block after to make it last.
= barred * p I put on my father's good hat to vote in. He never got to wear it there.
= w 1920- p My grandmother gave me her pin to wear. She had carried it in a drawer since before it was allowed.
= newc 1790- p I have been a citizen for nine days, and I was the first one there. The man was still looking for the key.
= y * w I had waited all my life to vote, and then I got in there and did not know who half of them were. I voted for the one whose name I could say.
= m -1870 p I had my hands washed and my mind made up. Then the fellow at the table said my name out loud to the entire room, and how I had voted. I had not known they did that.
= y 1971- w It was in the school gym. I voted under the very basket where I missed the shot.
= y 1880- p My father walked me to the polls and waited outside, holding my hat, as if I had gone in to be baptized.
= w 1920-1930 p I am older than the man who told me where to sign. I had waited for longer than he had been alive. I told him so.
= black 1870-1880 p We went down in a body, forty of us, in our good coats, at seven in the morning. There were men there to stop us. We had brought our wives.
= newc 1890- p The judge had us say it all together, a hundred of us, and you never heard such accents. Now I vote on everything. I vote on the dog catcher.
`,
  drafted: `
= m.y 1862-1865 s They drew my name out of a wheel on a Tuesday. You could buy your way out for three hundred dollars. I had eleven.
= m.y 1917-1919 w They gave me boots, the first new ones I ever had. I walked up and down in the barracks to hear them.
= m.y 1941-1946 w My mother ironed my shirt for the train. I told her, Ma, they are going to give me another shirt. She went right on ironing.
= m.y 1950-1954 s It was so cold there that the ink froze. I wrote home in pencil and said it was mild.
= m.y 1964-1973 a My birthday came up third. I had always liked my birthday.
= m.y.black 1863-1866 p They gave me a blue coat with an eagle on the button. A man who had once owned my cousin had to get off the walk, to let forty of us by.
= m.y 1755-1783 w We had two muskets for five of us, and a drum. I was the drum.
= * 1862-1865 s He wrote that the food was bad and the boots were good, and not to worry. It came in the same post as the other letter. I read his first.
= m 1941-1945 w They asked could I swim, and I said no, so they put me in the Navy.
= m 1965-1973 a The numbers came up on the television, like bingo. We were all in the front room. My mother got up and started to do the dishes, and they were clean.
`,
  hired: `
= y * h I start Monday. My mother has told the entire street.
= y * p My first wages. I bought my mother a comb and my father some tobacco, and I had enough left over for a bun. I sat on a wall and ate it.
= y.poor * w The first day they send you for a bucket of steam or a left-handed hammer. I went to four shops. They were all very sorry to be out.
= y * g I am to be a {work}. I told the mirror. The mirror said, stand up straight.
= y * p They gave me an apron that was made for a bigger man. I told them to wait.
= y * w My first day, and I was so afraid of being late that I got there while the night watch was still asleep. We frightened each other very badly.
= y.w * p I counted my wages on the stairs before I went in, so as to have it to myself for a minute.
= y 1950- g They spelled my name wrong on the badge. I was a {work} for a month before I told them.
= y 1850-1950 w I said that I was sixteen. The foreman said I was the third sixteen he had seen that week who had to jump to reach the hook.
= y 1900- p I am to be a {work}. My uncle asked to hear it again. You would think that I had said the Queen of Spain.
= y.w 1890-1960 p I had a hat, and a lunch in a bag, and I went in at the same door as the men, because I had not been told that there was another one.
= y 1980- w I had two interviews and a test to be a {work}, and they gave me a video to watch about lifting. I have lifted my brother for years.
= y 2025- h The machine does the hard part, and I tell it when it is wrong. They call that the easy part. It is not.
`,
  jobGone: `
= a.mill * s The last loom went out through the wall on a rope. They had to take out the windows. We stood on {street} and watched it swing.
= a * w They do not need a {work} any more. They were nice about it. They said I could keep the cap.
= o * s I knew one thing, and I knew it better than anyone on {street}, and one morning it was not a thing.
= a.iron * a They shut the place on a Friday and by Monday somebody had put a chain on it, as if we might break in and make something.
= a.dock * w They have a box now that does what forty of us did. It comes off the ship already packed. I watched one swing over, and I took off my hat.
= a * h So I am learning again, at my age. The boy who teaches me calls me sir, and moves my hand to where it ought to be.
= a * w I went on getting up at the same time, and putting my boots on. My wife let me. After about a month she handed me a broom.
= a * a They had a new man in my place, and he was a machine. I went to have a look at him. He does not sing.
= o * w Nobody was unkind about it. They had a cake. I took my mug home on my lap.
= a.food * s The last day we cooked everything that was left, and we gave it away at the back door till it was gone, and then we sat on the counter and ate the last pie with our hands.
= a.cart * s They sold the horses first. I would sooner they had sold me first. I walked down with them, as far as they would let me.
= a 1870-1960 a They have a thing now that does in an hour what I did in a week. I asked what I should do with the rest of the week.
= a 1930-1995 s The gate was locked. We stood about. Somebody had brought doughnuts, and nobody wanted to be the first to have one, or the first to go home.
= a 1975- w They told us all at once, by letter, and then they had a man come and teach us how to write a letter.
= a 2015- w It learned the job off me. It sat there for six months, being polite, and it watched how I did it.
= o 1820-1900 a I wore a dip in that bench with my own elbow. They sold the bench too. I saw it in a window with a fern on it.
`,
  strike: `
= hand 1835-1940 p Out for five weeks. My wife made a soup from an onion and the memory of a bone. We went back in with a penny an hour more, and I have never been so proud of a penny.
= hand 1790- a We lost it. We went back in the way we came out, by the same gate, and the foreman held it open. I would rather he had not held it.
= w.mill 1830- p There were two hundred of us girls, singing, in the snow. I do not have any sort of voice. I found that it did not matter how you sang if there were two hundred of you.
= hand 1860- w I stood on the line in {street} with a sign and a cold. A lady gave me a cough drop. A man gave me something else.
= hand 1850-1950 a They sent men in to do our work, on wagons, with the shades down. One of them put up his shade and looked at me. He was about sixteen. He looked hungrier than I was.
= hand 1880- g Somebody's grandmother brought us a pot, and somebody else brought an accordion. The fourth day of it was the best party I was ever at.
= w.hand 1880- p I had never raised my voice in that place in nine years. I stood up on the table. It turned out that I had been saving it.
= hand 1830-1870 p Ten hours, we said, from six to six, with two for meals. We walked behind a fife and a drum, and the coal men came, and the cooks, and I had never seen so many of us on our feet in the daylight.
= hand 1900-1950 w My wife fed eleven strikers out of one pot, and one of them was a fellow she had not spoken to since her sister's wedding.
= hand 1935-1985 a We were out nineteen weeks. We got nine cents, and a clock on the wall that told the right time. The old one had always been slow, at our end.
= w.hand 1905-1940 a The policeman's horse stood on my foot. I looked at him, and I looked at the horse. I was sorrier for the horse.
= hand 2015- h They had never had a union in a place like that. We passed the cards round inside a birthday card. She was not even having a birthday.
`,
  march: `
= barred 1838- p We walked twelve across down Broad Street and I had my good shoes on. By the end of it I was carrying them.
= barred.o 1950- p I am too old to march, so I took a kitchen chair down to the curb, and marched sitting down.
= * 1765- h I had never shouted in the street before. My voice came out so high that a man turned round to look for the child.
= c.small 1900- g I was {age}. I went on my mother's hip and then on my uncle's neck. All I saw was hats.
= y 1967- a They told us to go back to class. So we went out by the other door.
= barred * p We carried the names of the ones who could not be there. Mine was heavy. I would not let anyone help me with it.
= * 1965- h It rained, and the signs ran, so in the end we were a great many people carrying blue paper. Everybody knew what it had said.
= barred.parent 1950-1975 w I let my boy go. I ironed his shirt, and I told him, if they turn the hoses on, you take hold of the biggest man you can find.
= o * w I marched for the very same thing when I was twenty. I should have kept the sign.
= w 1912-1920 p We marched for the vote in white, and it had rained. I sent my skirt to the wash, and the woman at the laundry would not take my money.
= barred 1838-1870 w We met upstairs, with the lamp low. Someone kept the door. I made the coffee, and I counted the cups before and after, so I would know if we had company.
= * 1982- g My sign had a word spelled wrong. I was on the news with it. My son has it framed in the bathroom.
= y 2016- a We lay down in the road for as long as it had taken him to die. It is a very long time. You hear birds.
= c.small 1955- g I rode on my father's shoulders the whole way. I was {age}. I could see everybody's hats, and then all the way down to the river.
= lenape 1970- h We walked with a drum from the river to City Hall, and a man in a delivery van stopped in the road and got out and took his cap off. I do not know what he knew. He knew something.
`,
  arrested: `
= barred * a They said I fitted the description. I asked what the description was, and he looked at me and wrote it down.
= poor * w I slept in a doorway and I woke up in a cell. The cell was warmer. I did not tell them that.
= y * w It was a hat, and I was drunk, and it was not even a good hat. Two nights. My father came to get me and did not say one word the whole length of {street}.
= hand * p They took nine of us for singing outside the works. We sang all night in there, too. By the morning they wanted us out more than we did.
= barred.y 1865-1968 w They locked me up for sitting in the wrong chair and would not give me a chair.
= barred.y * a I counted the ceiling. My mother had told me, if it ever happens, count something, and say yes sir, and come home.
= y.m 1870-1960 w The sergeant had been at school with my father, and so he hit me the once and sent me home.
= y 1980- a They had the wrong one. It took them nine days to say so, and they did not say it, they just gave me back my belt.
= y 1920-1933 w I was only carrying it up the stairs. I told the judge I had thought it was vinegar. He said that by the taste of it I was not far wrong.
`,
  sick: `
= a * w I was in bed for three weeks. You find out who your people are. One of them was the coal man.
= a * w It has settled in my chest, the doctor says, as if it had taken a lease.
= o * w I fell on the ice on {street} and I lay there looking up at a very nice sky. I thought, well, somebody will be along.
= y * h I was not supposed to get up again, they told my mother so. I heard them. I think it was the being told that did it.
= a * w I had a cough all winter and I went to work with it, and the man next to me had one too. We were a sort of a band.
= a.w * w I was laid up, and I heard my family trying to find the salt. I let them look.
= o * g They all came and stood about the bed looking solemn. So I got better. I could not bear it.
= hand.m 1800- w The doctor said rest. I asked him if he would put that in writing, for the foreman.
= y 1755- s I had a friend in the next bed. We were going to go and see the sea when we got out. I went to see it. I told him about it.
= * 1850-1940 w They sent me out of the city for my lungs, to lie on a porch, in a row, under a blanket. We were not to laugh. You cannot imagine how funny things got.
= hand 1880-1980 w My finger went in with the cloth. It was the little one. I can still feel it when it is going to snow.
= a 1950- w I had the operation. They showed me the thing they took out. I had thought it would look angrier.
= o 1965- g They have put a new hip in me. It is the youngest thing in the house.
= * 1995- w The pill is forty dollars. I cut them in two. I am half well.
= c 1900-1956 s I was {age}, and I had an iron on my leg, and the others would run up to the wall and then run back to tell me what was over it.
= c 1850- g I had the measles, and I was {age}, and my mother read to me till she had no voice. Then she did the people with just her hands.
`,
  bought: `
= renter * p We bought it. It is thirteen feet wide. I lay down on the front room floor to see how much of it I could cover.
= * * p They gave us one key between us and we both held it. The neighbors must have thought that we were praying, or fighting.
= * * g The first night in our own house we slept on the boards. My wife said, listen. I said I do not hear anything. She said, that's right.
= barred * p The man said that there was no house for sale on {street}. So a friend bought it for us, on a Friday, and on the Saturday he sold it to us for a dollar and his dinner.
= * 1770- p It has a crooked floor and a door that sticks and a good deal of somebody else's wallpaper. I have been grinning at it for a week.
= parent * h My children ran from room to room shouting out what each one was. This is the kitchen. This is the stairs. This is the kitchen again.
= hand * p My mother had cleaned that house. She used to do the windows, on that very step. I had her walk in at the front, on my arm, and sit down.
= * 1950- w The bank owns the front half, I say, and we own the sink. By the time it is paid we will have worked our way out to the yard.
= * 1850-1930 p Two up, two down and a stoop. We paid the building society every Saturday for eleven years. The man there shook my hand, and then he shook my wife's hand. She had been the one who saved it.
= * 1945-1975 p We signed forty times. My hand hurt. The man said congratulations, you owe us eleven thousand dollars, and we kissed him.
= * 1995- p We got a house nobody wanted. There was a tree growing in the bath. We have kept a cutting.
= barred 1950- p Four banks said no, and each one said it so nicely. The fifth one was a room over a church. It was our own money, really, going round.
= mum 2024- h It sits up on six feet of brick, on account of the river. My mother calls it the pulpit. She has to be helped up to it, and then she will not come down.
`,
  lostHome: `
= * 1810- s I swept it before we left. It was the bank's floor by then. I swept it all the same.
= * * w The man was nice about it. He let us take the doorknobs. I have one in my coat, I hold it sometimes, on the way to work.
= c * s I was {age}. We went past our house after, and there was another boy's bicycle on the step. I mean to say, it was my step.
= parent * s My daughter asked if we could take the tree. I said that you can't take a tree. She put some of the dirt in her pocket.
= * * a Fourteen years we paid them. We missed four months. I have done the sum both ways, and the fourteen years does not seem to be in it.
= o * s I had planned to be carried out of that house. I had not thought that I would have to walk.
= * 1850-1935 a They put it all out on the pavement, bed first. It is a strange thing to see your bed in the sun. A woman I did not know sat down on it by me.
= * 2008-2014 a They sold the loan, and then the ones who bought it sold it. I never could find out who it was that wanted my house. They did not either, it turns out. It is still empty.
= parent 1930- s I told the children that it was like camping. The oldest one looked at me. Then the oldest one told them so too.
`,
  moved: `
= * * w Everything we have went over to {street} on one load. It seemed like more when it was in the house.
= * * h It is a better street. There is a tree. I am trying not to let on to the others that I miss the old noise.
= c * w I was {age}. I had just got the last street learned.
= o * w You should not move an old woman or an old tree. That is what I told them. I have put out one leaf since.
= * * w The rent was less, and so was the light, and so was everything. The people were more, though. Somebody had left a pot of beans on the step.
= * * w We put the bed up first. Whatever else is in boxes, my mother said, put the bed up and make some tea, and you live there.
= parent * w {street} already has three boys my son's size. They looked at each other for an hour. Then somebody had a ball.
= * * h You can see the river from the back window if you lean. I lean.
= * 1850-1940 w We moved at night, with the handcart, and my grandmother on top, holding the lamp. She waved to people.
= * 1950- w I was carrying the lamp up the steps when a woman came across the road with a plate. I had no hand to take it with. So she put a piece of it straight in my mouth.
= c 1900- w I was {age}. I had to leave my friend, and we agreed to look at the moon at eight o'clock. She was not allowed up until eight.
`,
  crowded: `
= renter * w There are six of us and two beds. My daughter asked if other people's feet are always so cold.
= renter * w I paid the rent, and I had a coin left. I put it on the table and we all had a look at it.
= c.renter * w I slept in the bottom drawer till I was too long for it. I was {age} before I had a bed with sides I could not touch.
= renter * a He raised it again. He says it is the times. I notice that the times never come round and lower it.
= renter.parent * w We play a game where everyone has to breathe in at once, so that the door will open.
= renter * w You can hear the family upstairs say grace. We have begun waiting for them, before we start.
= renter * w The stove smokes and the roof leaks, and when we have both at once we have weather.
= renter.hand 1700-1905 a He came for the rent in a new carriage. I have a good look at it every time. I believe that the left back wheel is mine.
= renter.hand 1912- a He came for the rent in a new car. I have a good look at it every time. I believe that the left back wheel is mine.
= renter 1850-1935 w There is a boarder in the bed all day who works nights, and I have the bed all night. I have never seen the man's face. I know he likes onions.
= renter 1960- a I put a bowl under it, and called him, and I put down a bigger bowl, and I called him. I have run out of bowls.
= renter.parent 1990- w We made my daughter a room out of the closet, with a lamp, and stars on the ceiling. She thinks that we did it for the stars.
= renter 1880-1930 w The privy is for nine families. You learn the knock of everyone. You learn who sings.
`,
  plenty: `
= * * g It was a good year. I did not know it while it was going on. There was fruit in a bowl, and nobody counted it.
= parent * g We went down to the river on {street} side, all of us, and ate cherries, and the children had a contest with the stones. My wife won.
= hand * g I got the coat out of pawn for good, and the ticket I burned. It burned blue.
= * * g All of us at one table, and everybody well at the same time. I looked round and I counted, and I told myself, now, remember this one.
= o * g I am {age} and I had two helpings.
= c * g I found a real pearl in an oyster. I was {age}. It was as big as a crumb. We gave it to my mother and she wears it in a locket, so you cannot see it.
= * * g I mended the gate. It had been going to be mended since I was married.
= hand * g They paid us on Friday and it rained all Saturday, and there was nothing on earth that I had to do. I listened to it.
= a * g Four of us played cards till the lamp was low, and I lost, and I laughed so hard that I had to go and stand outside.
= o * g My grandchildren think I was born old. I showed them that I can still whistle through my fingers. The dog next door came over the fence.
= c * g I learned to swim, all of a sudden. I was {age}. One minute I was drowning, and then I was just doing it slower.
= parent * g My daughter sang in front of people. I had to hold on to the chair in front of me. The man in the chair was very decent about it.
= * -1900 g The shad came up the river so thick that spring you could have walked on them. We ate shad till we were ashamed of ourselves.
= * 1900-1960 g We had a day at Willow Grove, with the band and the lake and all. My wife won a china dog. It is the ugliest thing I ever saw and it sits on the mantel.
= * 1950- g It snowed so hard that nobody could go anywhere. The whole block came out and dug each other's steps, and then we dug the bus out, and nobody was on it.
= farm * g The beans came up, every one. I went out after supper, just to stand there and be seen with them.
= w * g I bought myself a book, and I read it straight through, and the supper burned, and we ate it.
= m * g I taught my son to tie the knot my father taught me. My hands knew it. I had to do it fast and then look.
= * 1876-1877 g We went out to the Centennial, and saw the great engine turning, and ate a banana, out of a paper, with a fork. It cost ten cents. I would do it again.
= * 1880-1950 g We took the excursion train to Atlantic City, and my mother went into the sea in all of her clothes, holding on to a rope, and screamed for an hour. She said that it was very nice.
= c.small 1870-1940 g They opened up the hydrant, or somebody did, and I was {age}, and I sat down in the gutter in my drawers like the Queen of Egypt.
= * 1925-1950 g The Philadelphia Orchestra was coming out of the barber's window, off the radio, and there were eleven of us stood on the pavement with our groceries. Nobody's ice cream lasted.
= * 1945-1946 g It was over. I kissed a trolley driver. He kept on ringing the bell. I could hear bells going right out to the edge of the city.
= * 1950-1960 g Our street got a television. I mean that the street did. It was at number twelve. We brought our own chairs.
= * 1976-1977 g There was a cake for the country's birthday, as big as a house. I never got a piece. I got a flag, and I got lost, and I had a wonderful time.
= hand 1950- g I took the family to the shore for one week. I sat in the sand with my shoes on. I did not know how you start.
= * 1980- g We blew out the candles, and the power went off in the whole street, and my grandson has never been so proud of anything.
= * 2008-2009 g They won the World Series, and strangers were climbing the light poles, and an old man handed me his cane so that he could dance.
= o 1995- g My granddaughter has shown me how to see my old village from the air, on her computer. There is the well. There is somebody's washing.
= * 2030- g The river was clean enough to swim in, they said, and nobody would be first. Then an old lady in a red cap walked straight down the steps.
= * 2035- g It rained, at last, and everybody on {street} came out and stood in it with their mouths open, like a lot of birds.
= c 1950- g I had a loose tooth, a dog and a dollar. I was {age}. I do not think that it has been as good as that since, and I am nearly a year older.
= * 1800-1870 g They let the gas into the lamps on {street} and we all walked up and down in it, looking at one another's faces.
= lenape -1800 g The first shad came up on the full moon, the way my grandmother always said, and the water was so thick with them that it looked like something turning over in bed.
= lenape * g I took the little ones to the place by the river and I showed them which plant you can eat. They ate all of it. I had only wanted them to have the one leaf.
= lenape 1970- p There were eleven of us at the language class, and one was nine years old, and she was the best. She corrected me. I have never been so glad to be wrong.
= lenape 2000- p They asked me to say a few words by the river, for the ceremony. So I said a few words, and I did not tell them what they meant until after.
= faith * g Our holy day fell on the same day as somebody else's, and so both the houses had their doors open, and the children went in and out of both and ate twice.
= tongue 1880- g My mother had an argument with the fish man, each of them in their own language. It went on for ten minutes. They both came away very pleased.
`,
  shutOut: `
= barred * a They had a place, and then they saw me, and then they did not have a place. I could see it over his shoulder. It had a window.
= barred * w I have learned to telephone first and then go. On the telephone I have had some very nice conversations.
= out * w I know the work. I asked eleven men for it. The eleventh one said that he was sorry, and he was, I could see it, and it was no use to either of us.
= barred.c * s A lady at the counter put the change down so as not to touch my hand. I was {age}. I washed it when I got home. I was not sure which of us was dirty.
= barred.parent * a The teacher told my son he would do well with his hands. He was reading her a poem at the time.
= barred * a I paid my money down and the man gave me half of what I had paid for, and he looked at me. It was the look I had paid for.
= barred.shop * w I put a white fellow I know behind the counter on Mondays, just to see. Mondays are very good.
= barred.y * a I got the highest mark, so they gave the test again.
= barred * w I held the door for a lady, and she waited until I had let go of it.
= barred.c * w A boy told me what I was. I was {age}. I went home and asked my mother if it was true, and she stopped the wash and sat me down on the basket, and we were there a long time.
= barred 1865-1960 a The hotel had my name in the book until I walked in. Then it was somebody else's name. The clerk and I both looked at the book.
= barred 1900-1968 w I tried the hat on, and so I had to buy the hat. That was the rule for us. It was not even a nice hat.
= barred 1935-1970 a There was a map, with our street in red. I saw it years after, in a library. It was a very well drawn map.
= barred 1980- w I got in a taxi, and he locked the doors. Then he turned the radio on. I tipped him. I have thought about that tip.
= black.parent 1970- s I had to give my son the talk. My father gave it to me. I had hoped that it would have gone out of use, like a hat.
= black 1800-1865 a I stop at the corner and I look first, for the men who catch people. I have my paper on me. I look all the same.
= barred.newc 1880- w I have three words that I can say so well that nobody asks me anything. I get through whole days on those three.
= black 1840-1900 w They would not have us inside the car, but I might stand out on the front with the driver, in the rain. The driver moved over. He did not look at me, but he moved over.
= lenape 1737-1760 a They said the land went as far as a man could walk in a day and a half. Then they brought runners. My uncle went along to see, and he sat down on a log, and he said, you are not walking.
= lenape 1700-1800 w A man told me that he had bought the creek. I looked at the creek. I asked him, which part?
= lenape 1764-1830 a They want to know why we are still here. I say that I am waiting for them to finish.
= lenape 1800-1920 w We tell people that we are something else. It is easier for the rent. In the kitchen, with the door shut, my mother calls the bread by its right name.
= lenape 1880-1960 a They had us in the school play about Penn and the elm. I was given a feather and told to stand at the back. I was the only one there who had a part in it.
= lenape 1900- w The lady at the museum asked me please not to lean on the glass. It was my family's canoe, or somebody's like us. I told her that I was only saying hello to it.
= lenape 1960- a I put it on the form, and the man said, no, I mean now.
`,
  sold: `
= slave * s They sold {name} on a Tuesday in March. He had a hole in his stocking, and I had meant to see to it. I think of that hole.
= slave * s I do not know where {name} is. I know which way the wagon turned.
= slave * a The master had a debt, and he had {name}. So then he did not have a debt.
= slave.parent * s They said that {name} would be well looked after, in Virginia. I asked if I might send a coat. They said that it was warm there.
= slave * s I had taught {name} the way home from every street in this city. I had not taught the way home from Baltimore.
`,
  freed: `
= slave * p I asked what I would be called, on the paper. I had thought about it for thirty years. I told him, and I watched him write it down.
= slave * p I had made shirts at night for eleven years, to sell. I put the money down in front of him in rows. He counted it twice. I had counted it more than that.
= slave * w I was free on a Monday. On the Tuesday I needed a place to sleep. But I will tell you about the Monday.
= slave.parent * p My children were free before I was, by law. Then I was. We had to walk home at the pace of the smallest one, and I did not mind it at all.
= slave * p He asked me where I would go. I said, out. He asked me again, as if I had not answered.
= slave.w * p The first thing I bought was a lock, for my own door. I sat inside and I turned it. I turned it both ways.
= slave.parent * h I told my children, you can look at anybody you like, right in the face. We practiced on each other. We kept laughing.
`,
  served: `
= bound * g Four years, three months and nine days. He gave me a suit of clothes and a hoe, as the law says. I left him the hoe.
= bound * p My time was up at noon. At five minutes to, he asked me to bring in some wood. I sat down on the woodpile and I waited.
`,
  fever1793: `
= * 1793-1794 s All that August the bells rang till the city told them to stop, because the sick could hear them and were counting. Then it was only wheels.
= black 1793-1794 p They said that our people could not catch it, and asked would we nurse the rest. We caught it like anyone. We went on nursing.
= c 1793-1794 s They told us to chew garlic and stay off {street}. I was {age}. My father walked down the middle of the road with a sponge of vinegar on his nose. He looked so funny. That was the last time I saw him laugh, or anyone.
`,
  flu1918: `
= * 1918-1919 s We went to the big parade on Broad Street because everyone did. I can tell you what tune they were playing.
= c 1918-1919 s My aunt laid us all across the one bed with an onion apiece. I was {age}. Out of the window I could see the boxes on the porch across the way, a big one and two small.
= care 1918-1919 w There were not enough of us. I had one candle, and thirty-four beds. I used to stop at the end and look back, to see who was still moving.
`,
  crash1930: `
= * 1930-1935 w The bank had a big brass door. We all stood in front of it, very polite, about two hundred of us, with our little books.
= a.m 1930-1935 w I sold apples on Broad Street in the suit I got married in. My old foreman bought one. He did not have a job either. We split it.
= c 1930-1936 w We burned the stairs from the empty house next door. I was {age}. We started from the top.
`,
  covid2020: `
= * 2020-2021 s We said goodbye to her on a telephone that a nurse was holding. You could see the nurse's thumb. It was shaking. I would like to thank that thumb.
= c 2020-2021 w I had first grade in the kitchen. I was {age}. My whole class was the size of a cracker.
= care 2020-2021 w People came out at seven and beat on pots for us. I would sit in the car and listen till it was over. Then I would go in.
= o 2020-2021 w My grandson stood on the pavement and I stood in the window, and we both put our hands on the glass, only mine was on it and his was on the air.
`,
  riot1844: `
= irish 1844-1845 s They burned the church on a Wednesday. My mother had gone back for the altar cloth. She came out with it wrapped round her like a shawl, and walked straight through them.
= * 1844-1845 w There was a cannon at the end of {street}, pointing up our own road. I had sold that sergeant a pie.
`,
  bomb1985: `
= * 1985-1986 s Sixty-one houses. From our roof you could see it was not going out. We kept saying, somebody must be going to put it out.
`,
  heat: `
= o 2027- w It was a hundred and three at midnight. They sent a van around for us old ones, and we sat in the library in our nightgowns, and somebody read to us.
= * 2027- w The river came up {street} as far as the third step. My neighbor marked it on the wall with a pencil, and wrote, so far.
= c 2027- g I was {age}, and they let us sleep on the roof for the heat. I counted nine kinds of quiet.
= build 2027- p I laid the top stone on the river wall. I scratched my daughter's name on the side that faces the water. Let it read that.
`,
};

/** When an Incident reaches a family, matched on words in its id. */
export const INCIDENT_LINES: [pattern: RegExp, block: string][] = [
  [/fire|blaze|burn/, `
= * * w We made a chain from the river, hand to hand, all of {street}. I never saw the face of the woman beside me. I would know her hands.
= c * s I was {age}, and I was carried out in a blanket, and I was angry because they would not go back for my shoes. There was no back to go to.
= * * s It took the front of the house off as neat as a doll's house. You could see our table was still set.
`],
  [/fever|flu|cholera|pox|plague|sick|epidemic/, `
= * * s They chalked a mark on every third door. I scrubbed ours off, and in the morning it was back.
= parent * h I sat up with my daughter eleven nights. On the twelfth she asked for a pear. I have never moved so fast in all my life.
= * * w We left soup on each other's steps and knocked and ran away, like bad children.
`],
  [/riot|mob|brawl|tension/, `
= * * s They came down {street} with torches and I knew some of the voices. One of them had borrowed my ladder.
= shop * w I put the shutters up and I sat behind them, and listened to them trying the doors, one, two, three. We are number five.
= c * w We got under the bed, all of us. I was {age}. My mother told us a story about a goat, in just the same voice she always used.
`],
  [/strike|walkout|picket|union/, `
= hand * p We stood outside in the cold and passed around one pair of gloves. You got them for the count of a hundred.
= shop * w I wrote bread on trust in the book for half of {street}. I ran out of pages, and I started on the cover.
`],
  [/flood|storm|hurricane|ice|snow|heat|freeze/, `
= * * w The water came in at the front and politely went out at the back, and took the rug with it.
= * * w We went around {street} afterwards in a rowboat and knocked on people's upstairs windows. They asked us in.
= o * w I have seen worse. I say that every time. It is getting less true.
`],
  [/hunger|bread|famine|price|panic|bank|crash/, `
= * * w There was a line outside the bakery before the oven was even lit. Nobody pushed. I think if one person had pushed we would all have gone.
= parent * w I cut the loaf by eye. My children watched the knife like men at a card table.
`],
  [/fair|parade|feast|festival|game|match|circus|visit|comet|bell/, `
= c * g I was {age}. I sat up on a barrel and saw the whole thing, over everybody's hats.
= * * g I had only gone out for thread. I came home at midnight with a paper flag and no thread.
`],
  [/murder|theft|robbery|crime|shooting|killing/, `
= * * s It happened just by our step. My wife took out a bucket and washed the stones, and then she stayed out there, on her knees, with nothing left to wash.
= shop * w He was more frightened than I was. I keep going over that. I gave him the money and he said thank you.
`],
];

/** What people say when a Law they had lived under is taken away. `+` had gained by it, `-` had lost. */
export const ENDED = `
+ * * a They took it down off the door at City Hall, and left the nail. I looked at the nail for some time.
+ * * s It was only a law. But I had got used to standing up straight in it.
+ o * w I have watched a good many things given and taken back. This one I had told my grandchildren about.
+ parent * a I had told my children, this is how it is now. So then I had to go home and tell them something else.
+ hand * w Nobody read it out when they ended it. The foreman just started doing things the old way, on a Wednesday, and looked at us to see.
+ c * s My mother said the law was over. I was {age}. I had not known that they could be over.
+ * * a I cut the piece out of the paper when they passed it, and I cut out the piece when they stopped it. I keep them together in the one envelope.
+ * * w The next morning looked just the same. That is what I could not get over. The same milk, and the same bells.
- * * g I heard it was gone from a man on {street} who was shouting it, and I put down my basket, in the road, and I let it lie there.
- * * h They took it off the books. My husband wanted to know what we should do first. I said, let us just sit here a minute and not have it.
- * * g It was over. We burned our copy in the stove, and boiled an egg on it.
- o * w They have ended it. Well. I am {age}. They might have ended it on the way here.
- hand * g The foreman read out that it was finished, and folded the paper up small, and somebody at the back began to sing.
- c * g I was {age}. My father picked up my mother and turned her round in the kitchen, and her shoe came off. She said it was about time. She did not mean the shoe.
- shop * g I took the notice out of my window and washed the glass. It let in a surprising amount of light.
- barred * w They said that it was finished. I waited about a year, to see. I still keep the paper in my coat.
= * * w They changed the law back. I had only just learned how to spell it.
= * * w One lot cheered and one lot went home. I have been on this street long enough to know that they take turns.
`;
