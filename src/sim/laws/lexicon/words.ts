/** Plain word data: how people really spell, and words the clerk must leave alone. */

/** Slang, text-speak, contractions, old and British spellings. Left side is lower case with no apostrophes. */
export const RESPELL: Record<string, string> = Object.fromEntries(
  `goe=go doe=do smoak=smoke smoaking=smoking yeares=years publick=public shew=show gaol=jail gaols=jails oxen=ox musick=music chuse=choose compleat=complete encrease=increase antient=ancient u=you ur=your r=are pls=please plz=please ppl=people peeps=people every1=everyone everybodys=everyone any1=anyone some1=someone no1=nobody noone=nobody
  2day=today 2nite=tonight b4=before cuz=because coz=because cos=because bc=because bcuz=because becuz=because thru=through tho=though gonna=will wanna=want gotta=must hafta=must
  lemme=let gimme=give_me dont=do_not don't=do_not doesnt=does_not doesn't=does_not didnt=did_not cant=can_not can't=can_not cannot=can_not wont=will_not won't=will_not
  shouldnt=should_not shouldn't=should_not mustnt=must_not mustn't=must_not isnt=is_not isn't=is_not arent=are_not aren't=are_not aint=is_not ain't=is_not wasnt=was_not
  shan't=shall_not shant=shall_not needn't=need_not neednt=need_not couldnt=could_not couldn't=could_not wouldnt=would_not wouldn't=would_not havent=have_not haven't=have_not hasnt=has_not hasn't=has_not
  there's=there_is theres=there_is it's=it_is let's=let_us lets=let i'm=i_am im=i_am i'll=i_will they're=they_are theyre=they_are we're=we_are who's=who_is whos=who_is that's=that_is thats=that_is you're=you_are youre=you_are everyone's=everyone's
  w=with wo=without w/o=without w/=with &=and +=and n=and nd=and @=at yr=year yrs=years hr=hour hrs=hours wk=week govt=government gov=government gov't=government dept=department bldg=building bldgs=buildings blvd=boulevard rec=recreation strait=straight apt=apartment apts=apartments
  labour=labor labourer=laborer labourers=laborers labouring=laboring neighbour=neighbor neighbours=neighbors neighbourhood=neighborhood neighbourhoods=neighborhoods colour=color coloured=colored colours=colors
  theatre=theater theatres=theaters centre=center centres=centers licence=license licences=licenses defence=defense offence=offense favour=favor honour=honor rumour=rumor harbour=harbor humour=humor
  tyre=tire kerb=curb plough=plow gaol=jail gaols=jails programme=program cheque=check grey=gray organise=organize organised=organized organisation=organization nationalise=nationalize nationalised=nationalized privatise=privatize privatised=privatized
  legalise=legalize legalised=legalized criminalise=criminalize decriminalise=decriminalize subsidise=subsidize subsidised=subsidized subsidising=subsidizing pasteurise=pasteurize pasteurised=pasteurized recognise=recognize penalise=penalize fertiliser=fertilizer
  vaccinate=vaccinate mom=mother moms=mothers mum=mother mums=mothers mommy=mother dad=father dads=fathers kiddo=child kiddos=children kid=child kids=children kidz=children youngster=child youngsters=children bairn=child bairns=children tot=child tots=children teen=teenager teens=teenagers youth=teenagers youths=teenagers
  cop=police cops=police copper=police coppers=police bobby=police bobbies=police fuzz=police feds=police pigs=pigs
  hood=neighborhood hoods=neighborhoods crib=house digs=house pad=apartment lodgings=lodging
  booze=alcohol grog=alcohol hooch=alcohol tipple=alcohol pot=weed ganja=weed reefer=weed dope=drugs smack=heroin crack=cocaine crank=drugs ciggies=cigarettes ciggy=cigarette smokes=smoke cig=cigarette cigs=cigarettes fags=cigarettes baccy=tobacco
  veggies=vegetables grub=food nosh=food chow=food vittles=food victuals=food provender=food viands=food
  automobile=car automobiles=cars auto=car autos=cars motorcar=car motorcars=cars lorry=truck lorries=trucks tram=streetcar trams=streetcars trolley=streetcar trolleys=streetcars omnibus=bus omnibuses=buses buss=bus busses=buses tube=subway
  dough=money cash=money bucks=dollars quid=pounds moolah=money coin=money coins=money bob=shillings
  hath=has doth=does ye=you thou=you thee=you thy=your thine=your whosoever=whoever whomsoever=whoever whomever=whoever nay=no aye=yes 'tis=it_is tis=it_is wherefore=because henceforth=now hereafter=now hereby= heretofore= thereof= therein= thereto= hereof= aforesaid= forthwith=now
  publick=public musick=music physick=medicine ye=the olde=old towne=town shoppe=shop gaole=jail tyme=time negroe=negro negroes=negroes oxen=ox
  slav=slave slavs=slaves emancipate=emancipate manumit=manumit indian=indian indians=indians
  skool=school skools=schools skul=school scool=school shcool=school scholl=school schoool=school rly=really defo=definitely tbh= lol= lmao= omg= fr= ngl= bruh= bro= smh= plss=please frfr= haha= lolz= idk= imo= imho= xd= btw=
  freeee=free moar=more tix=tickets vax=vaccine vaxx=vaccine vaxxed=vaccinated jab=vaccine jabs=vaccines shots=vaccines doc=doctor docs=doctors meds=medicine docter=doctor
  ur=your mayer=mayor stewards=stewards philly=philadelphia phila=philadelphia phillies=philadelphia
  temprary=temporary goverment=government enviroment=environment libary=library libarys=libraries libaries=libraries seperate=separate segragate=segregate
  payed=paid sould=should shoud=should shud=should shld=should cud=could wud=would woud=would peple=people poeple=people pepole=people peaple=people hav=have hve=have evry=every evryone=everyone everone=everyone evrybody=everyone everbody=everyone wimmin=women womens=women's womans=women's mens=men's childrens=children's
  thier=their thay=they teh=the hte=the taht=that waht=what alot=lots untill=until wich=which wont=will_not foriegn=foreign foriegner=foreigner recieve=receive beleive=believe freind=friend nieghbor=neighbor neibor=neighbor
  hrs=hours mins=minutes min=minimum max=maximum km=miles mph=mph pct=percent %=percent`
    .split(/\s+/)
    .map((pair) => {
      const at = pair.indexOf('=', 1);
      return [pair.slice(0, at), pair.slice(at + 1)];
    }),
);

/** Word forms the plain suffix rules would get wrong. */
export const IRREGULAR: Record<string, string> = Object.fromEntries(
  `added=add adding=add landed=landed landing=landing boiling=boiling men=man women=woman children=child childs=child people=people persons=person feet=foot teeth=tooth mice=rat mouse=rat geese=goose wolves=wolf knives=knife lives=life wives=wife halves=half loaves=loaf thieves=thief shelves=shelf leaves=leaf
  sold=sell bought=buy built=build kept=keep held=hold taught=teach caught=catch paid=pay made=make given=give gave=give taken=take took=take driven=drive drove=drive drank=drink drunk=drunk drunken=drunk drunkards=drunk drunkard=drunk eaten=eat ate=eat
  hung=hang hanged=hang hanging=hang struck=strike thrown=throw threw=throw worn=wear wore=wear born=born borne=born frozen=freeze froze=freeze shut=shut spoken=speak spoke=speak sung=sing found=find bound=bind fed=feed led=lead sent=send spent=spend lent=lend left=left lost=lose
  fought=fight brought=bring burnt=burn stolen=steal stole=steal forbidden=forbid forbade=forbid forgiven=forgive forgave=forgive hidden=hide chosen=choose written=write torn=tear swept=sweep risen=rise rose=rise raised=raise raising=raise cared=care caring=care
  using=use used=use has=have had=have does=do done=do did=do goes=go gone=gone went=go is=is was=be were=be been=be being=be are=are dying=die died=die dies=die lying=lie lies=lies tying=tie
  better=better best=best worse=worse worst=worst less=less fewer=fewer
  building=building buildings=building housing=housing dwelling=dwelling dwellings=dwelling meeting=meeting meetings=meeting parking=parking training=training clothing=cloth clothes=cloth clothed=cloth evening=evening morning=morning mornings=morning wedding=wedding weddings=wedding
  thing=thing things=thing nothing=nothing anything=anything everything=everything something=something king=king kings=king ring=ring spring=spring springs=spring string=string wing=wing being=being during=during ceiling=ceiling ceilings=ceiling sing=sing singing=sing bring=bring swing=swing swings=swing sting=sting shilling=shilling shillings=shilling
  smoking=smoking smoker=smoker smokers=smoker smoke=smoke smoked=smoke smokes=smoke drinking=drink dancing=dance painting=painting paintings=painting hearing=hearing outing=outing living=live crossing=crossing crossings=crossing
  hiring=hire hired=hire firing=fire fired=fire hated=hate hating=hate named=name naming=name owed=owe owing=owe owes=owe tied=tie dyed=dye lied=lies
  goods=goods news=news always=always gas=gas gases=gas buses=bus bus=bus christmas=christmas christmases=christmas jesus=jesus texas=texas its=its his=his this=this us=us yes=yes plus=plus thus=thus as=as arms=arms taxes=tax taxing=tax taxed=tax axes=axe
  police=police fares=fare fare=fare rates=rate rated=rate wages=wage waged=wage ages=age aged=aged wed=wed red=red bed=bed beds=bed need=need needs=need needed=need speed=speed speeding=speed weed=weed seed=seed feed=feed freed=free freeing=free agreed=agree indeed=indeed shed=shed sheds=shed bleed=bleed breed=breed breeding=breed greed=greed creed=creed
  hundred=hundred sacred=sacred coloured=colored colored=colored elderly=elder elders=elder blacks=black whites=white jews=jew poorest=poor richest=rich wealthiest=rich
  curfews=curfew series=series species=species movies=movie zombies=zombie pies=pie selfies=selfie
  nurses=nurse nursing=nursing horses=horse horse=horse houses=house housed=house house=house cases=case case=case purses=purse causes=cause bases=base clauses=clause
  bathing=bathe cycling=cycle biking=bike racing=race driving=drive riding=ride voting=vote voted=vote dumping=dump littering=litter evicting=evict striking=strike hiking=hike
  permitted=permit admitted=admit committed=commit spitting=spit cutting=cut cuts=cut putting=put letting=let betting=bet betted=bet running=run begging=beg shopping=shop shops=shop stopped=stop planned=plan
  controlled=control controlling=control patrolled=patrol patrolling=patrol cancelled=cancel canceled=cancel cancelling=cancel labelled=label labeled=label expelled=expel expelling=expel compelled=compel
  selling=sell telling=tell killing=kill killed=kill spelling=spell filled=fill filling=fill pulled=pull pulling=pull called=call calling=call billed=bill rolled=roll polling=poll walled=wall swelling=swell
  passed=pass passing=pass missed=miss dressed=dress dressing=dress crossed=cross blessed=bless pressed=press possessed=possess
  managed=manage merged=merge merging=merge judged=judge charged=charge charging=charge changed=change changing=change
  told=tell said=say came=come got=get gotten=get knew=know known=know grew=grow grown=grow flew=fly saw=see seen=see thought=think heard=hear felt=feel met=meet stood=stand understood=understand won=win wrote=write ran=run sat=sit laid=lay began=begin begun=begin swam=swim sank=sink sunk=sink blew=blow blown=blow drew=draw drawn=draw forgot=forget forgotten=forget woke=wake woken=wake
  slept=sleep swore=swear sworn=swear beaten=beat bitten=bite dug=dig fallen=fall fell=fall lit=light rang=ring rung=ring shone=shine slid=slide spun=spin stuck=stick stung=sting tore=tear wept=weep rode=ride ridden=ride broke=break broken=break shown=show showed=show shot=shoot shaken=shake mistaken=mistake
  sugary=sugar lenapes=lenape quakers=quaker`
    .split(/\s+/)
    .map((pair) => pair.split('=') as [string, string]),
);

const UNITS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');

export const NUMBER_WORDS: Record<string, number> = {
  ...Object.fromEntries(UNITS.map((w, i) => [w, i])),
  ...Object.fromEntries(TENS.map((w, i) => [w, (i + 2) * 10])),
  fourty: 40,
  dozen: 12,
  hundred: 100,
  thousand: 1000,
  million: 1000000,
  billion: 1000000000,
};

/** Common words with no rule of their own. Spelling repair never turns one of these into something else. */
export const PLAIN_WORDS: readonly string[] = `strikers striker labs pamphlet plaque apology traitors traitor looms loom deputize busybody interferes furniture platinum payments lodger clergyman moral character sundown noon infirm sacked footage meddling hides nickel straw jailer mansion mansions quota quotas mention mentions robbing bodies robber robbers daily weekly noisy noise parts part walnut parted lodged swine wagon wagons wagoner wagoners housekeeper housekeepers householder householders bellman watchman watchmen gaming locomotive tanning gutts guts offal horns antenna circumference omnibus tariff lobby lobbies examiner examiners examination examinations applicant blackout blackouts warden wardens phonograph extinguished commonwealth conductor conductors aggrieved mediation arbitration hereof thereof whereof therein thereto thereon hereafter hereby herein notwithstanding whereas henceforth aforesaid provided provision provisions subpoena legible fluid ounce beverages dedicated pledged affirmative ancillary footprint encroached unmarried typewriter alone waltz race races racing wager wagers pilot pilots laden ship ships surplus scarcity monopolizer monopolizers rope dancing dawn noon butter eggs flour salt pail pails steam conveyed raised wooden yard yards remembrance memory idle device destroyed compensate compensated event vests reflective intersection intersections intersect gutter curb curbs residence worship placement algorithm algorithms audited audit automated disclosed disparate impact ceases cease disconnect disconnects utilities ratification attained irrespective share dividend citizenship singly replacement ground higher context node hash parse format filename source attribute call helper snapshot cache component automatically click byte generator interaction header explicitly usually later decode workload indent likely bracket screenshot prefix digits whitespace baseline offset edit contributors connection comparison whereabouts greater correctly info historical development beta keyword manually combat yourself benchmark overflow handler exactly reset login lite framework readable portable payload behaviour separator overwrite compilation possibly fallback photo override download difference dependency helpers underlying simulation pretend downloads coverage assignment transformation optionally keywords jest inline downstream alternative noun overall authorship audio alongside addition abort reproduction internally directive terminate intercept grow callbacks agreement potentially necessarily mechanism critical creed convenience compression typing logger worldwide supplier highlight globally disk deeply consume compliant bugs precision intro into forth conditional concept timeouts standalone reuse meaningless lifetime essentially compact became become basis reflection emit electronic defer dedicated accidentally muse institutional highly herein helpful graceful firewall expressly exclusion complexity chore ascending allowlist upload trademark tier silently respective neon layout informational inclusive homepage font dashboard cultural contributor virtual typo threshold logical iteration derive curly controller clipboard caller angle additions acme wildcard somehow scheme reliably processor precisely narrative natively mostly marketplace magical lint lightweight landscape infinity infer individually ideas feedback edits consistency composition colon closer chose broker acceptable workaround viewer verbal timeline retried overview overlapping originally newline meaningful incidental importer historically grossly functional flex finally expansion endpoints customary conventions compute coalition closely clearly cleanly areas area stoppage studio sizes separable repeatedly rapidly prose payloads offline navigator median mechanical locally intent inference harmless goodwill formerly extensive evaluation differently convention contrast consisting blocker apple flee fled flees fleeing undercut undercuts middleman middlemen crosstown lasts lasted loft notary squat squats squatting vacant vacants chargers charger rider riders ferry ferries dialysis retool sewing hoard hoarded hoards shoemaker ropewalk privates housewife housewives tannery tanneries baker bakes baked bake chimney roofs flyer adjunct adjuncts aide aides seamstress creek meter readers mortar sheriff heeler heelers trust dime stripe scan reality total twice asleep awake dawn dusk bury buried deed deeds dead belong belongs breathe breathed lung lungs shade shaded shady wing wings hatch heron herons marsh havana naples durban straight oranges coffee sugar tea cocoa orchard orchards closest cook cooks spelling spring summer autumn draw drawn drew hats names named naming signed graded paper papers boiler plumbers deduct deducts leave leaves left beds bed mri dentist dentists accordion painters actors motorman motormen seniority depositor depositors lawsuit lawsuits lawful wherever nowhere somewhere someone something everything a abolished about above playstation xbox nintendo videogame abroad absent abuse accept access account ache achieve acid acorn acquire acre acres across act actor actual actually adapt
add addict addicts address adjust admiral admire adult advance advantage adventure advice advise affair affect afford afraid afternoon afternoons
afterward afterwards again against age agency agent ago agree ahead aid aim air alarm album alert alike alive all alley allies allowed almost alone
along alphabetical already also alternate although always amaze amber ambition america american amid among amongst amount an anchor ancient and angel
angry animal ankle announce annoy annual annually another answer anthem anxious any anybody anymore anyone anything anyway anywhere apart apartments
apologize appeal appear applicant apply appoint appointed approach approved april apron arch archer area argue arguments arise arm army around arrange
arrival arrive arrow article as ash aside ask asleep aspect assign assistant assume assure at athlete attach attack attempt attend attendance attic
attorney attract auction august aunt author automatic autumn available average avoid await awake award aware away awful awkward axe baby back backyard
bacon bad badly bag baggage bait bake bakery balance balcony ball bamboo band bang banner bar barber bare barely bargain bark barn baron barrel
barrier barrow bartender base basement basic basically basin basket bat batch bathroom battery battle be beach beam bean bear beard beast beat beaten
beautiful because become bed bedding bedroom bee beef beetle before beforehand beggars begin behalf behave behavior behind believe bell belong below
belt bend beneath beneficial benefit berry beside best betray better between beware beyond bible bicycle bid big bigger biggest bill billing bind
binding birch bird birth birthday birthplace biscuit bishop bit bite bitter black blade blame blank blanket blast blaze bleach blend bless blind blink
block blocks blogger blood bloom blouse blow blue blunt blur board boarding boast boat body boil bolt bomb bond bone bonnet bonus book bookkeeping
boot booth border bore bored born borough boroughs borrow boss both bother bottle bottled bottom bounce bound boundary bounty bow bowl bowls box boy
brace braid brain brake branch brand brands brass brave bread break breakfast breakup breath breathe breed breeze bribe brick bride bridge brief
brigade bright bring broad broadcast broom broth brother brown bruise bruises brush brutal bubble bucket buckle budget buffalo bugle build bulb bulk
bull bullet bully bump bunch bunk burden burglar buried burn burst bury bus bush bushel business busy but butcher butter button buy buzz by cabbage
cabin cabinet cable cage cake calendar calf call calm calorie calories came camel camera camp campaign campus can canal canary cancel cancelled
candidate candle candy cane canoe canvas cap capable capital captain capture carbon card cardboard care career careful carefully caretaker cargo
carnival carol carpet carriage carrot carry cart carve case cashier cashless castle casual catalog catch cathedral cattle cause cautious cave cease
celebrate cell cellar cement cemetery census center central century ceremony certain certificate certified chain chair chairman chalk challenge
champion chance change channel chaos chapel chapter character charge charged charity charm chart charter chase chat cheap cheat check checkers checks
cheek cheer chef cherry chess chest chestnut chick chicken chief child childhood chimney chin chip chisel choice choices choir choose chop chorus
chunk church churchyard cinder circle circus citation cities citizen citizens city citywide civic civil civilians claim clash clasp class classic
classroom claw clay clean cleaner clear clerk clever clients cliff climate climb climbing cling cloak clock close closet closing cloth clothing cloud
clover clown club clue clumsy coach coal coarse coast coastal coat cobble cocoa coconut code codes coffee cold collar colleague collect collective
college colonel colonial colonies colonist colonists colony color column comb combat combine come comedy comet comfort comfortable command comment
commerce commercial commission commit committee common communities commuter companion company compare compel compensation compete complain complaint
complete complex compose compost compound compromise conceal concern concerning concert conclude concrete condition conditions conduct conference
confess confident confined confirm confuse congress connect connected conquer conscious consecutive consent consider consistent console constant
consult consumer consumers contact contain content contest continental continue contract contractor contractors contribute control convenient convent
conventional convert convey convict convince cook cool cooperate copper copy coral cord cork corner corporate correct correction corridor cosmetic
cost costs costume cottage cotton couch cough could council counsel count counter country county couple coupon courage course court courthouse courts
cousin cousins cover covered cow cowboy crab cradle craft crane crash crate crawl crayon crazy cream create creative creature credit creek creep crest
crew cricket cripple crisis crisp criteria critic crocodile crooked crop cross crossing crow crowd crowded crown crude cruel cruise crumb crumbs crush
crust crutch cry cube cucumber cuddle cult culture cup cupboard curb curbs cure curious curl currency current currently curse curtain curve cushion
custom customer customers cut cute cycle cylinder daily dairy daisy dam damage damn damp dance danger dangerously dare dark dash data date daughter
daughters dawn day dead deaf deal dealers dealing dealt dear death debate debts decade decay december decent decide decision decisions deck declare
decline decorate decrease deductible deed deem deep deer default defeat defect defend define degree degrees delay delegate delicate delight deliver
demand demands demon denial dense dental depart depend dependents deposit depot depth deputy derby descend descendant descendants describe desert
deserve design designated desire desk despair despite dessert destroy detail detailed detect determine detour develop developing device devices devil
devote dew dialect diamond diary dictate did die diet different difficult dig digest digital dim dine dinner dinosaur dip diploma direct direction
directly director dirt dirty disabled disagree disappear disaster discharge disciple discipline disclosed discover discuss discussion disease disguise
disgust dish dismiss display disposal dispose dispute dissolve distance distant distinct distribute distributed district disturb ditch dive divide
divine division dizzy do dock doctrine document documents dog doll dollars dolphin domain domestic dominate donate donated done donkey doom door dose
dot double doubt dove down downhill downstairs dozen draft drag dragon drain drama draw drawer dread dream dress drift drill drink drip drive driven
driveway drop drum dry duck due duke dull dumb dump dungeon duplicate during dusk dust duties duty dwarf dwell dwellers dye dynasty each eager eagle
ear early earn earned earners earnings earth easel east easy eat echo eclipse economy edge edition editor education eel effect efficient effort egg
eight eighteen eighth either elastic elbow elect elections electric elegant element elephant elevate elevation eliminate elm else elsewhere embassy
embrace emerald emerge emergency emotion emperor emphasis employ employed employee employer employers employment empty enable encounter encourage end
endless endure enemies enemy energy enforce engage engine engineer enjoy enlarge enormous enough enroll enrollment ensure enter entering enterprise
entertain entertainment enthusiasm entire entitle entrance entry envelope environment envy epidemic episode equal equip equipment equity errand error
escape especially essay essential establish estate estimate etc eternal evaluate even evening event events eventually ever every everybody everyone
everything everywhere evident evil exact exam examine example exceed exceeding excellent except excess exchange excite exclude excuse execute exempt
exercise exhaust exhibit exile exist existing exits expand expect expense expensive experience expert experts expire explain explicit explode explore
export expose exposed express expressed extend extended extension extent external extinct extra extreme eye eyebrow fable fabric face facilities
facility fact factor factory faculty fade fail failed failing failure faint fair fairy faith fake falcon fall false fame familiar families family
famous fan fancy fang far fare farewell farm farmer farmers farther fashion fast fasten faster fat fatal fate father fatigue fault favor favorite
favors fear feast feather feature features february federal fee feeble feed feel feelings feet fellow fellows female fence ferry fertile festival
fetch fever few fiber fiction fiddle field fierce fifteen fifth fig fight figure filed filing fill filled films filter final finance find findings
fine finger finish fire firefighter fireman firm firms first fiscal fish fisherman fist fit five fix fixed flag flags flame flash flashlight flat
flavor flea fleet flesh flexible flight flip float flock flood floor floors flour flow flower flu fluid flush flute fly foam focus focused fog foil
fold folder folk folks follow fond food foods fool foolish foot football footwear for forbid force forecast forehead foreign foreman forest forever
forge forget forgive fork form formal formally formed former fort fortress fortunate fortune forty forward foster foul found foundation founder
founders fountain four fourth fox fraction fragile frame fraud free freedom freeze freight frequent frequently fresh friction friday fridge friend
friendship fright fringe frog from front frost frown fruit fruitful frustrate fuel fulfil full fully fun function functioning fund funding funds
funeral funny fur furnace furnish furnished furniture further fuse fuss future gadget gain gains gallery gallon gallop gamble game gang gap garage
garbage gardener garlic garment gate gates gather gathering gaze gear gem gender gene general generally generate generation gentle gentleman genuine
germ gesture get ghost giant gift gifts ginger girl give glad glance glare glass gleam glide glimpse glitter globe gloom glory glove glow glue go
goals goat god gold gone good goods goose gorilla gossip got govern governor gown grab grace grade gradual gradually graduate grain grammar grand
grandchild grandchildren grandfather grandkids grandmother grandparent grant granted grape grapefruit graph grasp grass grateful grave gravel
graveyard gravity gravy graze grease great greedy green greet grief grill grim grin grind grip groan grocery groom gross ground grounds group groups
grove grow growing growl grownup grownups grudge guarantee guard guardian guess guest guidance guide guilt guilty guitar gulf gum gun gutter gym habit
habitat habits hail hair half halfway hall hallway halt ham hammer hamster hand handful handkerchief handle handling handmade handy hang happen
happens happier happy harbor hard hardly hardware harm harness harsh harvest hasty hat hatch hate hats haul haunt have haven hawk hay hazard he head
headache headline headlines headquarters heal health healthy heap hear hearing heart heat heating heaven heavily heavy hedge heel height heir
helicopter hello helmet help helpless hen her herald herb herd here heritage hero herself hesitate hide high highchair higher highest hike hill
hillside him himself hinder hint hip hire hired his history hit hobby hockey hold holder holds hole holiday hollow holy home homeowner hometown
homework honest honey honor honorable honored hood hook hop hope horizon horn horrible horse hose hospital host hostage hosted hostel hostile hosting
hot hotel hound hour hours house household housewife hover how however huge hum human humans humble hundred hunger hungry hunt hunters hurricane hurry
hurt husband hush hut hymn i ice icing idea ideal identical identify identity idle idol if ignorant ignore ill illness illustrate images imagine
imitate immediate immediately immense immigrant impact imperial implement imply import importance important impose impress improve impulse in
inability incense inch inches incident incline include including income incoming increase increases indeed independent indicate individual individuals
indoor industrial industries industry infant infect inferior influence inform informed ingredient inhabitants inherit initial initially inject injure
injury ink inland inmate inmates inn inner innings innocent inquiry insect insert inside inspect inspected inspector inspire install installed
instance instant instead institution institutions instruct instruction instrument insult insurance insure intelligent intend intended intense interest
interested interior internal international interpret interrupt interval interview into introduce invade invasion invent invest investigate invisible
invite involve involved inward iron is island issue it item items its itself ivory ivy jacket jail jam janitor january jar jaw jazz jealous jeans
jelly jewel jewelry job join joke jokes journal journey joy judge judges judgment jug juice july jump jumping junction june jungle junior junk jury
just justice keep keeper keeping kennel kernel kettle key kick kill kind kinder kindness king kingdom kiss kit kitchen knee kneel knife knit knives
knock knot know knowing knowledge label labor lace lack lacking ladder lady lake lamb lamp land landing landlady lane language lantern lap large
largely laser last lasting late lately latter laugh launched laundry lavender law lawn lawyer lay layer lazy lead leader leaders leading leaf league
leak lean leap learn learning lease leash least leather leave leaving lecture lectures left leg legal legally legend legislature leisure lemon lend
lender lenders length lengths lens leopard less lesson let letter letters lettuce level levels liability liberty librarian license lick lid lie life
lift light lighthouse lights like lily limb lime limit limited limp line linen linger link links lion lip liquid list listed listen listening listing
lists literacy literally literature litter little live liver living lizard load loader loads loaf loan loans lobby lobster local locals locate located
location lock locker lodge lodger lodging log logic logs lonely long longer longest longing look looked loop loose lord lose loss losses lot lots
lottery loud lounge love lovely low lower lowest loyal luck lumber lump lunch lunches lung luxury lying machine machines mad magazine magic magnet
maid mail mailbox mailed mailman main mainland mainly maintain majesty major majority make maker makers making male mammal man manage management
manager managing mandatory manner mansion mantle manual manufacture many map maple marble march margin marine mark market markets marriage married
marry marsh mask mason massacre massive mast master match mate material materials math matter matters mattress maximum may maybe mayor maze me meadow
meal mean means meantime meanwhile measure measures meat mechanic medal medicine medium meet meetings melody melon melt member members memory mend
mental mention mentioned mentor menu merchant mercy mere merely merit merry mess message metal meter method microscope mid midday middle midnight
midwife might mighty mild mile miles military militia milk mill mimic mind mine miner mineral minimum minister ministers minor minority mint minute
minutes miracle mirror mischief miser misery miss missing mission mist mistake mitten mix moan mob mobile mobs mock model models moderately modern
modest moist mold mole moment moments monday money monitor monitored monitoring monk monkey monster month monthly monument mood moon moor mop moral
morale more morning mosquito moss most motel moth mother motion motive motor mount mountain mourn mouse mouth move movement movers moves moving mr mrs
much mud mug mule multiply mumble mural murder murmur muscle museum mushroom music musician must mustard mutter mutual muzzle my myself mystery nail
naked name nap napkin naps narrative narrow nasty nation national native nature naughty navy near nearby nearly neat necessary necessity neck need
needle needy neglect negotiate neighbor neighborhoods neighborly neither nephew nephews nerve nervous nest net network networks neutral never new
newcomer newer newest news newspaper next nice nickel niece night nightly nightmare nights nineteen ninth no noble nobles nobody nod noise none
nonprofit nonsense noodle nook noon nor normal normally north nose not notch note noted nothing notice notified notify notion novel novels november
now nowhere nuisance numb number numbers numerous nun nurse nursery nurses nut nylon oak oar oat oath oats obey object objection obligation oblige
observe obstacle obtain obtained obtaining obvious occasion occupancy occupation occupied occupy occur ocean october odd odor of off offend offer
offered offering offers office officer officers offices official officially often oil old older oldest omit on once one onion online only onto open
opening operate operated operating operation operator operators opinion opponent opportunity oppose opposed opposite optimist option or oral orange
orbit orchard orchestra order orders ordinary organ organic organized origin orphan other others otherwise ought ounce ounces our ours out outcome
outdoor outdoors outfit outlaw outline output outrage outside outstanding oval oven over overall overcome overhead overlook overseer overseers
oversight overtake overtime owe owl own owner owners ownership oxygen oyster pace pack packages pad paddle page pain paint pair pajamas palace pale
palm pan panel panels panic pants paper paperwork parade paragraph parallel paralyze parcel pardon parent parish park parliament parlor parrot part
participate particle parties partly partner partners parts party pass passenger passengers passes passing past pasta paste pastor pasture patch patent
path patience patient patients patriot patrol pattern pause pave paw pay paying payment payments payroll pea peace peach peak peanut pear pearl
peasant pebble peck peculiar pedal peddlers pedestrian peel peep peer pen penalty pencil penguin pennsylvania penny pension people pepper per percent
perch perfect perform performance performed perfume perhaps peril period permanent permanently permission permit permits permitting persist person
personal personnel persons persuade pest pet petal petition petty pharmacy phase philadelphia philosophy phones photo photos phrase physical
physically piano pick pickle picnic picture piece pier pig pigeon pile pilgrim pill pillar pillow pillows pilot pin pinch pine pink pint pioneer pipe
pirate pistol pit pitch pity place placed places plain plan planet plank planner planners planning plans plant planting plants plaster plastic plate
plateau plates platform play played player players playful plead pleasant please pleasing pleasure pledge plenty plot plow pluck plug plum plumber
plump plunge plural plus pocket pockets poem poetry point points poison polar pole police policeman policemen policies policy polish polite politics
poll polls pollute pond ponder pony pool pools poor popular population porch pore pork porridge port porter portion portrait pose position positive
possess possession possible post postage postcard poster posters postman pot potato potential pottery poultry pound pounds pour poverty powder power
practice prairie praise pray precede precious precise predict preface prefer pregnant prejudice premier premium prepare prescription presence present
presented presenting preserve president presidents pressure pretend pretty prevent preventing prevention previously prey price prices pride priest
primarily primary prime primitive prince princess principal principle print printed printing prior priorities priority prison prisoner private
privately privilege prize prizes probably problem problems procedure proceed process processes processing procession proclaim produce producers
products profession professional professor profile profit profits program programs progress prohibit prohibited project projects prominent promise
promises promote promoting prompt promptly pronounce proof prop propel propeller proper properly property prophet proportion proposal propose proposed
prosecution prospect prosper protect protected protecting protection protein proud prove proven provide provided providers providing province
provinces provision provisions prune psalm public publicly publish pudding puddle puff pull pulse pump punch punctual punish pupil pupils puppet puppy
purchase pure purple purpose purse pursue pursuit push put puzzle pyramid quack quaint quake qualified qualify quality quarrel quarry quart quarter
quarterly quarters queen queens queer quench quest question questions queue quick quickly quiet quilt quite quiver quiz quota quote quotes rabbit race
rack radar radiant radiator radical radio radish raft rag rage raid rail railing rain raise raising rally ram ranch random range ranging rank ranks
rapid rare rarely rascal rash raspberry rat rate rates rather ratio rattle ravine raw ray razor reach reached reaching read reader readers ready real
realize really realm rear reason reasonable reasons rebel rebuild rebuilt recall receipt receive received recent recently recipe recipient recipients
recite reckless recognize recognized recommend recommended record recorded records recover recovery recreation recruit rectangle recycle red reduce
reduced reduction reef refer referred reflect reform refrain refugee refund refuse regard regarding regardless region register registered registration
regret regular regularly regulate regulations rehearse reign reindeer reject rejoice relate related relating relation relations relative relatives
relax release released relevant reliable relief religion reluctant rely relying remain remained remaining remains remark remedy remember remind
reminded remote removal remove removed render renew renounce renovate renovation rent rental renters repair repaired repairs repay repeat repeated
replace replaced replacement replies reply report reporting reports represent representative represented reptile republic reputation request requested
requests require required requirement requirements requires rescue research resemble reserve reside residence residency resident residential residents
resign resist resolution resolve resort resource resources respect respectively respond responding response responsibility responsible responsibly
rest restaurant restoration restore restrict restricted restriction restroom result resulting results resume retail retain retained retire retired
retirement retreat return returned returning returns reveal revenge revenue revenues review reviewed revise revolt revolution revolve reward rhyme
rhythm rib ribbon rice rich richer ride riders rifle right rights rigid rim ring ringing riot ripe ripple rise risk rival river road roar roast rob
robin robot rock rocket rod rogue role roll roller romance roof rooftop room roommates rooms root rope rose rot rotate rotating rotation rotten rough
roughly round rounds routes routine row royal royalty rub rubber rubbish rude rug ruin rule rulers rules rumble rumor run runners running rural rush
rust ruthless sack sacrifice sad saddle safe safely safer sail sailor saint salad salaries salary sales salmon salt salute same sample samples sand
sandal sandwich sane sanitary satellite satin satisfied satisfy saturday sauce saucer sausage savage save saved savings saw say scaffold scale scandal
scar scarce scare scarf scarlet scatter scene scent schedule scheduled schedules scheme scholar scholars school science scientific scientist
scientists scissors scold scoop scope score scorn scout scramble scrap scrape scratch scream screen screens scribble script scrub sculpture sea seal
seam search seaside season seasons seat seated seats seaweed second secondary seconds secret secretary section sections sector secure see seed seek
seekers seeking seem segment seize seldom select selected selection selfish sell sellers semester senate senator send sending senior seniors sense
sensible sentence separate separated separately september series serious sermon servant servants serve served service services serving session
sessions set settings settle settled settlement settlers settling seven seventeen seventh seventy several sew sewage shabby shack shade shadow shaft
shake shall shallow shame shampoo shape shaped share shared sharing sharp shatter shave shawl she shed sheep sheer sheet sheets shelf shell shelter
shelves shepherd shield shift shifts shilling shillings shine ship shipped shipping ships shirt shiver shock shoe shoot shop shopkeeper shopping shops
shore short shortage shorter shortly shorts should shoulder shout shovel show shower showing shown shred shriek shrimp shrink shrub shrug shuffle shut
shutter shuttle sick side sides sidewalk sigh sight sign signal signature signed signing signs silence silk sill silly silver similar simmer simple
simply sin since sincere sing singer singers singing single sink sir siren sister sit site sites sitting situation six sixteen sixth sixty size skate
skeleton sketch ski skid skill skilled skills skin skirt skull skunk sky slab slack slam slang slap slaughter slave sled sleep sleeping sleeve slender
slice slide slight slightly slim slip slipper slit slogan slope slot slow slower slowly slum slumber sly small smaller smallest smart smash smear
smell smile smith smog smoke smooth smoother smoothly smuggle snack snail snake snap snare snatch sneak sneeze sniff snob snooze snore snout snow so
soak soap soar sob sober social socially society sock soda sofa soft software soil soldier soldiers sole solely solemn solid solution solve some
somebody someone something sometimes somewhat somewhere son song soon sore sorry sort sorting sought soul sound sounds soup sour source sources south
southern sow space spade spare spark sparrow speak speaker speakers speaking spear special specialist species specific specifically specified specimen
spectacle speech speed spell spend spending sphere spice spider spike spill spin spine spiral spirit spite splash splendid splinter split spoil sponge
sponsor sponsored spook spoon spot spots spouse spray spread spreadsheet spring sprinkle sprout spy squad square squash squeak squeeze squid squirrel
stab stability stable stack stadium staff staffed staffing stage stages stagger stain stair stairs stake stalk stall stallion stammer stamp stand
standard standards standing staple star stare start starter startle starts starve state stated statement states statewide static station stations
statistics statue status stay stays steady steal stealing steam steel steep steer stem step steps stereo stern stew steward stick sticker stickers
sticks sticky stiff still stimulate sting stingy stir stitch stock stockings stomach stone stool stoop stop storage store stores stories stork storm
story stove straight strain strand strange stranger strangers strap strategies strategy straw strawberry stray streak stream street streets strength
stretch strict stride strike strikes string strip stripe stroke stroll strong stronger strongly structure structures struggle stubborn student
students studies studio study studying stuff stumble stump stun stunt stupid sturdy style subject subjects submarine submit submitted subsidies
subsidy substance substantial substitute subtle suburb succeed success successful such suck sudden sue suede suffer sufficient suffocate sugar suggest
suggested suit suitable suite sulk sum summer summit summon sun sunday sunrise sunset sunshine superior superstition supervise supervised supervision
supervisor supper supplement supplied supplies supply supplying support supported supporters supporting suppose supreme sure surely surf surface
surgeon surgery surplus surprise surrender surround surrounding survey survival survive survivors suspect suspects suspend suspicious sustain swallow
swamp swan swap swarm sway swear sweat sweater sweep sweet swell swerve swift swim swing swirl switch switches sword syllable symbol sympathy symphony
symptom syrup system systems table tables tablet tack tackle tactics tail tailor take takes taking tale talent talk talking tall tame tan tangle tank
tap tape tar target targets tart task tasks taste tavern tax taxi taxpayer taxpayers tea teach teaching team teams tear tease teaspoon technical
technology tedious teenager telephone tell temper temperature temple temporarily temporary tempt ten tenant tenants tend tender tennis tense tension
tent tenth term terms terrace terrain terrible terrify territory terror test testing textile texts texture than thank thanks that the theft their them
theme themes themselves then theory therapy there thereby therefore thermometer these they thick thief thigh thin thing think third thirsty thirteen
thirty this thorn thorough those though thousand thread threat threaten threatened threats three thrift thrill thrive throat throb throne throttle
through throw thrown thumb thump thunder thursday thus tick ticket tickets tickle tide tidy tie tied tiger tight tightly tile till tilt timber time
timely timid tin tint tiny tiptoe tired tissue title titles to toad toast tobacco today toddlers toe together toil toilet token tokens tolerate toll
tomato tomb tomorrow ton tone tongs tongue tonight tons too tool tools tooth top topic topics torch torment tornado torpedo tortoise torture toss
total totally touch touched tough tour tourism tournament tours tow toward towards towel tower towers town towns toy trace track tracking tracks
tractor trade traders trading tradition traditional traffic tragedy trail train trained trainer trainers trains trait traitor tramp transfer
transferred transform transit translate transmit transparent transport trap trash travel traveled travelers traveling tray treason treasure treasurer
treasury treat treated treating treatment treats treaty tree trees tremble tremendous trench trend trends trial triangle tribe tribute trick tried
tries trigger trim trio trip trips triumph trolley troop troops trophy tropical trot trouble trousers trout truck true trumpet trunk trust truth try
tub tuck tuesday tug tulip tumble tuna tune tunnel tunnels turkey turn turned turnip turns turtle tutor tweed twelve twenty twice twin twins twist
tycoon tying type typical typically tyrant ugly umbrella umpire unable unanimous uncertain unclaimed uncle under undergo underground understand
understanding undertake undertaken undo uneasy unemployed unfold unfortunate unhappy uniform uniforms union unique unit unite united units universal
universe university unknown unless unlike unlikely unlimited unload unloading unlock unnecessary unpaid unpleasant untidy until unusual up upcoming
updated updates upkeep upon upper upright uproar upset upside upstairs upward urban urge urgent usage use useful useless users uses usher usual
utensil utilities utmost utter vacant vacation vaccine vacuum vague vain valid valley valuable value valued values valve van vandal vanilla vanish
vans vapor varied variety various vary varying vase vast vault vegetable vehicle vehicles veil vein velvet vending vendors vengeance venture venue
venues verb verdict verified verify verse version versus vertical very vessel vessels vest vests veteran veterans veto via vibrate victim victims
victory video videos view viewing views vigorous village villagers villages villain vine vinegar vineyard violations violence violent violet violets
violin virtue virus visible vision visit visited visiting visitor visitors visits visual vital vivid vocabulary vocal voice voices volcano volume
volumes volunteer volunteers vomit vote voted voters voyage vulture waffle wag wage wages wagon wail waist wait waited waiting waitress wake walk
walked walkers walking wall walls wand wander want wanted wants war ward wardrobe warehouse warm warn warned warning warrant warrants warrior wary
wash washing wasp waste watch watched watches watching water watering watt wave waving wax way ways we weak wealth wealthy weapon wear wearing weary
weather weave web wednesday weed week weekday weekdays weekend weekends weekly weep weigh weighed weighing weight weights weird welcome welcomed weld
welfare well west western wet whale whales what whatever wheat wheel when whenever where wherever whether which while whip whirl whisk whisker whisper
whistle white who whoever whole wholesale wholesome whom whose why wicked wide widely widow width wife wig wild wilderness will willing willow wilt
win wind windmill window windows windy wine wink winners winning winter wipe wiped wire wires wisdom wise wish wishes wishing wit witch with withdrawn
wither within without witness witnesses wives wizard wolf woman wonder wondering wood wooden wool word work workday worked worker workers working
workplace workplaces works workshop workshops world worm worn worried worry worse worship worst worth worthless worthy would wound wrap wreath wreck
wrench wrestle wring wrinkle wrist write writer writers writing written wrong yacht yard yards yarn yawn year yearly yearn yeast yell yellow yelp yes
yesterday yet yield yogurt yolk you young your yours youth zealous zebra zero zigzag zinc zip zone zones zoo`
  .split(/\s+/)
  .filter(Boolean);
