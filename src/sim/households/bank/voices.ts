/** What the head of a family says about life now, in the present tense. All speakers are fictional. See `lines.ts`. */
export const VOICES = {
  bound: `
= slave * w I am up before the fire is, since I am the one who lights it. That half hour is mine. I stand in the dark and I am nobody's.
= slave * a They tell visitors that I am one of the family. I have a family.
= slave.parent * s I teach my children two ways of saying everything, one for the kitchen and one for the front room.
= slave * h I hear things, carrying plates. I heard a word last night that I have been turning over all day like a coin.
= bound * h I have {years} to go, by the marks on the door post. After that he may fetch his own wood.
= slave * a She lost a spoon and we were all stood in a line. It was in her own apron. Nobody said sorry to the line.
= slave.o * w I have raised three of theirs. They call me by a name that I did not choose, and they cry on me just the same.
= slave * p There is a place by the river where we meet on a Sunday. For two hours everybody there has the name they came with.
= slave.w * w I sleep on a mat outside her door, in case she wants a glass of water. She has never once wanted a glass of water.
= bound * w He owns my hands until the paper runs out. I do my thinking on my own time.
`,
  free: `
= * * p I sleep till I wake up. I have done it twice now. I do not know how people bear it, all that ceiling.
= * * w Nobody tells me when to come in out of the rain. So I stood in it. Then I came in.
= * * h I am learning to write our name. It is a good deal longer than the mark I used to make.
= * * p I have my paper in my coat, and my coat on the chair, and the chair by the bed.
= * * w I went by the old house, and I stood across from it. I could see that they had let the brass go.
= parent * h {child} has never once been told to stand up when they come in. I watch {child} go on sitting there. It is the best thing in this room.
= * * w Being free is mostly rent. But I pay it, and I shut the door, and I am the one who shut it.
`,
  rent: `
= renter * w The rent is the first thing I think of in the morning. My husband says good morning. I say eleven days.
= renter * w We have let the back room to two brothers who work nights. They are very clean. I do not know which is which.
= renter * a I am a {work}. I help to hold this city up, and I cannot afford to stand in it.
= renter.parent * w My children do their lessons on the stairs, for the light. We pay for the stairs. Not for the light.
= renter 2000- w Somebody put a plant in the window across {street}, and I thought, there it goes. First the plant, then the rent.
= renter -1900 w There are four families to this pump and two to this stove. I know what everyone had for supper, and what they had to say about it.
= renter * a He says the roof is my lookout, and the rent is his. I would trade him.
= renter 1870- w We are up under the roof. In August you could bake a loaf in here. In January you could keep the fish.
= renter * w I know the landlord's step. The children know it too. It is the only game where they are all quiet.
= renter 1950- w It went up again. The letter began, Dear Valued. I did not read past Valued for a while.
= renter.o * w I have paid for this house four times over by now. I worked it out. I wish I had not.
= renter * h There is a house on {street} with a blue door. I am not saying anything. I only walk home that way.
= renter 1985- w My lease is up in the spring. I have not hung the pictures. They lean, and look at me.
= renter.hand -1900 w A bed, a table, two chairs, and a nail each. We are neat, because there is nowhere to be anything else.
= renter * g We have the ground floor, so we have the yard, so we have the cat, so we have everybody else's children.
= renter 1920- w The landlord painted over the crack. The crack has come through the paint. I am on the side of the crack.
= renter.parent * w {child} asked me if we own this wall. I said, no. This floor? No. I said that we own the table. {child} went and sat under it.
= renter * w Every month I count it out on the table, and every month I count it again, as if it might have had young.
= renter * g The woman below us bangs on her ceiling when we dance. Last night she was banging in time.
= renter.o * w I have moved nine times and I have never once moved up a stair that was easier than the last.
= renter -1930 w We share the pump, the privy, the line and the cough.
= renter * w They tell me it was one family had this whole house, once. I try to think what they did with the other rooms.
`,
  shutOut: `
= barred * a I have been in this city {here} years, and I am still asked where I am from. {street}, I say. They do not like that answer.
= barred * w I keep a list in my head of the shops that say good morning. It is a good list. I would like it to be longer.
= barred.parent * a I wash them and I iron them and I send them out as neat as pins, and I know to a man who on {street} will see only the one thing.
= out * w There is always one more paper that they need. I have started bringing them papers that they have not thought of.
= barred * p We have our own hall and our own band and our own burying fund. I will tell you what we have not got. We have not got anybody else's leave.
= barred 1900- a I called about the room and it was free. I came about the room and it was taken. It is six minutes' walk.
= barred.w * w I bring my own cup to work. Nobody told me to. Somebody only looked, the once.
= barred.o * w They have stopped crossing the street. Now they smile, very wide, as if I were a baby or a dog.
= barred * h Our church has a new roof. Four hundred people and one ladder. You should have seen it.
= out * a I fill in the form. There is a box for what I am. It is not a very big box.
= barred * g My barber is my bank and my lawyer and my newspaper, and he does not do a bad haircut.
= barred * p When one of us gets a house, or a prize, or a baby, the whole street eats. You ought to live on a street like that.
= barred * a They ask me what my people think. I had supper with my people last night. We could not agree about the salt.
= barred.w * w I have a face for the shop and a face for the street. I hang them both up by the door when I come in.
= out * w I am always the one they ask to open the bag.
`,
  sick: `
= * -1910 w There is fever at number six and number nine. We are number seven. I do not care for the arithmetic.
= parent * w {child} has had a cough since the leaves came down. I listen for it. When it stops I go in and check.
= * 1910- w You wait till it is bad and then you wait till it is your turn. I took my knitting. I have very nearly made a whole sweater of it.
= o * w My knees tell me about the rain, and my chest tells me about the works, and nobody asks me about anything else.
= * -1930 w The baker's boy leaves the bread at the end of the street now. That is how we know that it is on our street.
= o * w I take something for my heart, and then something for what that does. I rattle.
= parent * w {child} was hot in the night. I sat with my hand there until it was morning, as if I could draw it out.
= * 1880- w The works lets go at about four in the morning, when they think we are asleep. We are awake. We are coughing.
= * -1900 w We boil it, and we let it stand, and we hold it up to the light. Then we say grace and drink it.
= hand 1970- w I have the bad back, from the job. The job says I had it when I came.
`,
  unsafe: `
= * * w I walk with my keys out. I do not know what I think I would do with a key.
= parent * w I count them in at night. I do not lock the door until I have counted.
= shop * w I have a bell on the door, and I used to like the sound of it.
= barred * a We keep out of the way of the thieves and then we keep out of the way of the men who are after the thieves. It is a lot of keeping.
= o * w They broke the lamp again. I have asked them for a new one. I have asked nicely, in three different hands.
= * 1970- w We know the difference between that and fireworks. Even the dog knows.
= w * w I walk home in the middle of the street. If anybody wants me they will have to come out to where the light is.
= * -1850 w The watchman calls that all is well. He calls it from the far end, where he can run.
= o * a I will not be frightened out of my own front step. I am frightened, but I am out here.
= shop 1960- w I have had the glass put back three times. The glass man sends me a card at Christmas.
`,
  noVoice: `
= * * a They decide it in a room, and then we find out about it on {street}, when we trip over it.
= w * a I pay the tax and I bury the dead and I raise the men who vote.
= novote * w I have a good many opinions. I tell them to the bread.
= barred.novote * a They count me when they want to say how big the city is.
= hand * w Somebody came round to ask what we wanted. He wrote it all down. He had beautiful handwriting.
= * * w I went to the meeting. They let us talk at the end, when they had their coats on.
= o * a I have asked for a crossing at that corner since my hair was brown.
= novote.w * a I can tell you the price of everything in this city, and who set it, and where he lives. I cannot tell him so on paper.
= * * w There is a new law. There is always a new law. I look to see if it has us in it.
`,
  poor: `
= * * w I turned the collar, and then I turned the cuffs. There is no more of that coat to turn.
= parent * w {child} asked what was for supper, and I said, guess. It is a good game. It takes up time.
= hand * w I am a {work}. By Friday it is all spoken for, and by Saturday it is spoken to.
= hand * h I have put by a little in a tin. It is not enough for anything yet. I shake it, now and then, for company.
= parent * w I told them I had eaten. They have started telling me the same thing. We are a family of liars.
= * * w I walk past the baker's at closing, not fast.
= hand * a I work all the hours there are, and a few that there are not.
= w * w You can make one hen last until Thursday. By Thursday it is more of a memory.
= * 1935- w I put things back, at the till. I do it cheerfully, as if I had just remembered I did not like peaches.
= o * w It is not being cold that I mind. It is doing the sum about it.
= poor * h My neighbor had too much soup, she says. She has had too much soup every Tuesday since the winter.
`,
  proud: `
= owner * p I did the step this morning, on my knees, with a brush. I like to do the step. It is my step.
= owner * g It is only thirteen feet across, but it goes all the way back, and there is a yard at the end of it with a chair in it, and that is me in the chair.
= owner * p There is a mark on the door frame for every child, every birthday, going back to before I was one of the marks.
= owner.barred * p My name is on the deed. I take it out, some evenings, just to see that they spelled it right.
= owner * g The roof leaks in one place and I know the place, and we have named the bucket.
= owner.parent * h I am teaching {child} where the nails are kept. One day it will be useful to be the one who knows.
= owner -1900 g I have a plum tree by the back wall. The boys take the plums. I took them too, when it was my neighbor's.
= owner * w The tax is due and the gutter is down. But it is my gutter that is down.
= owner 1900- g We painted the door green. There was some talk. Now there are three green doors.
= owner.o * p I can go from the bed to the kettle in the dark, and never put a hand out. That is what a house is.
= owner * h I put in a rose bush last fall, though at my age it is mostly for the next person.
`,
  work: `
= shop * g I know them all by what they buy. I could tell you some things about {street}, only I would not.
= mill * w You feel it in your teeth when you lie down. My wife says that I hum in my sleep, one note.
= build * p When I walk through town I look up. My wife says, watch where you are going. I say, I am, I built it.
= care * w I have held more hands than anyone on {street}. You would be surprised how many of them say sorry.
= teach * g There is always one who looks out of the window. I try to find out what is out there.
= farm * w The city gets a little closer every year. I can hear it from the bean rows, clearing its throat.
= cart * g I know this city by its bumps.
= food * g Hungry people are all the same for about five minutes. Then they are full, and they start being different from each other again.
= house * w I know where everything is in that house, down to the letters she thinks are hidden. I dust round them.
= desk * w It all comes across my desk. A whole street, some days, in one envelope, and I have to remember that it is a street.
= iron * p It goes in as a lump and it comes out as a thing. I have been at it for years, and I still like the minute when it turns into the thing.
= dock * w The tide does not care if you were up late.
= shop * w It is slow. I have dusted everything twice, and rearranged the string.
= mill * a They count our stitches, or our yards, or whatever they have thought of now. Nobody has counted the stairs.
= build * w I put up a good wall this week, and I will never see the inside of it again. That is the trade.
= care * w I wash my hands forty times a day. At home they say that I smell like a clean floor.
= teach * w I have thirty-one of them. On a wet day it is more like sixty.
= farm * g The first peas are up. I have said nothing to anyone. I do not want them to hear.
= cart * w Everybody wants it moved, and nobody wants to be behind me.
= food * w I have fed about four hundred people since Monday, and I ate standing up.
= house * a She says there is a trick to getting the glass clean. I know. It is me.
= desk * w I went in to write one letter, and now it is dark.
= iron * w My ears ring all of Sunday. It is how I know that it is Sunday.
= dock * g I can say thank you in nine languages and drop it in eleven.
= y * h I am a {work}, or I will be, when I can do it without looking.
= hand * w I am a {work}, the same as last year. My hands have started to do it in my sleep.
`,
  family: `
= parent * g {child} is {childAge}, and has asked me why the river never gets full. I said I would find out. I have been asking people all week.
= parent * w I say things to {child} and I hear my own mother. She has been waiting years for me to notice.
= * * g We are {count} at the table, when everyone is speaking.
= o * g I have outlived two doctors and a good many hats.
= * * w It is a quiet house now. I talk to the kettle, and it does have a way of answering.
= o.parent * h They think that I am asleep in this chair. It is how I find things out.
= parent * w {child} has outgrown the shoes. That is the third pair of feet this year, and they are all the same child.
= parent * g {child} told me a joke today. It did not have an end. I laughed at where the end would be.
= * * w I set one place too many, some nights. I do not take it away. Somebody might come.
= parent * h {child} can read the signs along {street} out loud now, and does, all of them, every time.
= o * w I go to more funerals than weddings. The food is about the same.
= a * g We had words at supper, all of us at once. Then somebody passed the potatoes, and that was that.
= o * h I am teaching the little ones to whistle. Their mother has asked me to stop.
= a * w My father's cough comes out of my own mouth now. I turned round to see who it was.
`,
  steady: `
= * * g It is an ordinary sort of day on {street}. I have lived long enough to be suspicious of it, and to like it anyway.
= * * g Somebody is frying onions, and somebody is practicing the same four notes. If you took all that away I do not think that I could sleep.
= * * h I have started on a quilt. It is a big one. You do not start on a big one unless you think you will be here.
= * * w Nothing much is wrong. I keep looking for it.
= * * g The boy next door brought back my bucket. He had mended it. I did not tell him it was his mother's bucket.
= newc.tongue * h I dreamed in English last night. I did not say anything very interesting, but I said it.
= * * g The cat has had her kittens in the wash basket. So we are none of us changing our clothes.
= * * w I have been meaning to write to my sister. I have so little to tell her that I am rather proud of it.
= * * g It rained in the night and I lay and listened to it land on somebody else's roof as well as mine.
= o * g I sit out on {street} after supper. Everybody stops. I never get anything done, and I never meant to.
= * * h I planted something in a pot. I have forgotten what. We are all waiting to see.
= * 1930- g The fellow across the way sings in the bath. He is getting better.
= * * w The clock stopped on Tuesday, and it was Thursday before anyone minded.
= * -1880 g The first strawberries came over on the ferry this morning. I stood in the road and ate mine out of my hat.
= hand * g Friday. I have been thinking about Friday since Monday, and here it is, and it knows me.
= * * w I went out for thread and I came home with a pumpkin. That is the most that has happened to us since the spring.
= * * g The bells go at one end of the city a little before the other end. I like to stand here in the gap.
= a * w I had a great plan for today. I have now had a cup of something, and looked at it from both sides, and it was not so great.
= * 1960- g There is a boy on the corner who can make a ball stay up on one finger. I have seen grown men miss the bus for it.
`,
  notYet: `
= * * h The loom is in the crate and the crate is by the door. We sail in the summer. I have told the neighbors that we will write.
`,
};
