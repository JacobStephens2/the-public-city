/**
 * How a story is handed down. {who} becomes "my grandmother Hannah" and so on; the old words follow in “ ”.
 * near: parent or grandparent. far: anyone further back, when nobody alive heard it said. See `lines.ts`.
 */
export const TOLD_NEAR = `
= * * w {who} told it the same way every time, down to the pause.
= * * w {who} only told me once, on the back step, shelling peas.
= * * w When the lamp was out, {who} would say it into the dark.
= * * w I asked {who} what the worst of it was, or the best, and got this.
= * * w {who} said I was to remember it, so I have.
= * 1790- w I found it in the back of the Bible, in {whose} writing.
= * * w {who} used to stop at the corner of {street} and say it, out loud, whoever was by.
= * * w {who} had been ill, and wanted to be sure somebody had it.
= * * g We used to groan when {who} started on it. I would give a good deal to groan now.
= parent * w Now that I have children I hear {who} saying it.
= * * w {who} never told the others. I do not know why it was me.
= * * w It was the last long thing {who} said to me.
= a 1790- w I was looking for something else in the drawer, and it was {whose} hand.
= * * w We were washing up. {who} said it to the plate, not to me.
= * * w {who} would tell it to anybody, even the man who came about the roof.
= * * w I have {whose} chair, and I have this, which came with it.
= * * w {who} left it out for years. Then one night, with no reason, it came out whole.
= * * w It is a strange thing to be left. But {who} left it to me.
= a * w I tell it wrong, my brother says. This is the way {who} had it.
= * * w If you got {who} on to the old days there was always a silence first, and then this.
= * * w {who} said it as you would tell somebody the time.
= * * w At the burying three people came up to me, and each of them had been told it. {who} had thought that I was the only one.
= a * w I was cross with {who} the day I heard it. I am sorry about that now. I did listen.
= * 1925- w {who} did not like to be asked. You had to be doing something with your hands, and the radio on.
= * 1985- w I have {who} on a tape. You can hear a spoon going round in a cup, and then this.
= * 2010- w It is on my phone. {who} is holding it too close, so it is mostly chin.
= * -1850 w {who} could not write, and so it had to be learned, like a song.
= a.w * w {who} told me while I was having my hair pinned up for a wedding. I forget whose wedding it was. I have not forgotten this.
= parent * w My children asked what {who} was like. I thought about it, and I told them this.
= * * s There were things {who} would laugh at, and there was this.
= c * w I sat under the table where they forget you are there. That is how I have it from {who}.
= c * w {who} told me, and said I was the smallest and so I would have it the longest.
= c * s {who} told me a secret, and it was not even a bad one. It was only sad.
= c * w I know what {who} said. I say it in bed to see if I still have all of it.
`;
export const TOLD_FAR = `
= * * w It has come down to us from {first}, {far}. Nobody alive ever heard {first} say it, and we all know how it goes.
= * * w My mother had it from hers, and so on back to {first}, {far}.
= * 1850- w {first} was {far}. There is no picture. There is this.
= * * w We say it at the table once a year, for {first}, {far}.
= parent * w My children can say it by heart, and I never taught them. It is from {first}, {far}.
= * * w There is a paper in the tin box, copied out three times by three different hands. {first} said it, {far}.
= a * p I said it to a stranger on {street}, and found I was proud. It was {first}, {far}, who said it first.
= a * w You will hear people say that nothing lasts. {first} was {far}.
= a * w I have {first}'s nose, they say. How would they know? {first} was {far}. But I do have the words.
= a * w Somebody dropped a line of it once, and somebody else put it back. It is {first}'s, {far}.
= a * w I do not know what {first} looked like, or was afraid of. {far} is a long way to see. I know one thing that {first} said.
= * 1995- w My cousin looked us all up on the computer, back to {first}, {far}. It had the dates. It did not have this.
= y 1880- w They asked us at school to bring something old. I brought this. It is from {first}, {far}.
= a * w We have lost the house, twice, and the clock, and the good spoons. We still have what {first} said, {far}.
= a * w I used to think {first} was somebody my mother knew. It was {far}. She only talked as if she did.
= parent * w I told it to my children in the dark, and one of them asked was {first} nice. It was {far}. I said yes. I decided.
= * * w It has worn quite smooth by now. It was {first} who said it, {far}.
= c * w You have to say it without laughing, and look at the door, because {first} did. {first} was {far}.
= c * w I am the one who says it this year. It is what {first} said, {far}, and I got all of it right.
= c * p My teacher said to write about somebody brave. I picked {first}. It was {far}, so nobody can say I am wrong.
`;

/** Ways of hearing that a law had come, by year, with the player's own words quoted. */
export const NEWS: [from: number, to: number, words: string][] = [
  [1682, 1770, 'The bellman read it out on {street}: ‘{law}’'],
  [1682, 1790, 'It was nailed to the tavern door. ‘{law}’'],
  [1682, 1840, 'A boy who could read said it to those of us who could not: ‘{law}’'],
  [1760, 1920, 'They pasted it up all along {street}. ‘{law}’'],
  [1840, 1960, 'It was on the front of the paper, in the big letters: ‘{law}’'],
  [1870, 1950, 'The boy on the corner was shouting it. ‘{law}’'],
  [1925, 1970, 'We had it off the radio, all of us standing up: ‘{law}’'],
  [1955, 2015, 'They said it on the television, at six. ‘{law}’'],
  [1980, 2050, 'Somebody had taped it up in the laundromat. ‘{law}’'],
  [2010, 2050, 'My cousin sent it to me with no message, only the words. ‘{law}’'],
  [1682, 2050, 'I had to hear it twice. ‘{law}’'],
];
