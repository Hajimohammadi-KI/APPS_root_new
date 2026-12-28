import type { WritingLanguage } from "./local-writing-model";
import { unresolvedGerman } from "./common-misspellings";

// Correct words that the word list does not hold and that stand one letter
// away from a common word: a wicket is not wicked, a livelong day is not
// lifelong, gleichseitig is not gleichzeitig. They are never a misspelling.
const list = (words: string) => new Set(words.split(/\s+/u));
// A name may be typed in lowercase. Neither that nor the less frequent
// adjective "solidary" licenses a new word with a different meaning.
const en = list(`
  sukh solidary accessorise accessorised accessorising
  materiel neatest firmer deletable blankest direst cornier decertification
  conservatoire conservatoires extrema florescent furbished instal instals kitting
  noetic whosever provene peens gabler explantation centrer centrers cremates
  mandarine laxest predicable contemn contemned coper bogies bushiness leaser
  leasers liquidus luminaires meeter revaluate resectable retractive spirt spirted
  squeeing teeing plusses focusses biasses targetting wicket protist goanna livelong impassible venturi continua continuum
  pointe fenland chough cuttle surjective surjection bijection conic interlay
  relator turnable parse parsed parses parser parsing phage masque orang clasp
  crease cardoon smock smocked smocking doff doffed doffing outride trimeter
  preceptive saltation flacon freshet bindle infeed baht sere cron deft defter
  deftest bolide rabbet childe discretely emphases plaice savoir swifty clout
  clouts malted meld melded melding mounded grubbed grub momenta monopole
  tibia tibias tappet missus artiste locale locales queueing sitar sitars spurt
  spurts spurting planer perk perking perks stein steins covet coveted coveting
  griped gripe griping hatful regally remand remanded remands saltness backlash
  whippet burgher navvy canter canters dragoon dragoons dualled liven livens
  livened inbreed swards sward tittle gapes gaped gaping rabidly septically
  aversely coed coeds cremes darknet darknets subsect manioc thrips exaptation
  fundraise fundraises tuck tucks tucked sift sifts sifted cluck clucked
  clucking pipping salve salves barding bards parry parrying parried tenser
  hinter lave laves eduction intension decidedly indention mercery calamites
  appraisee supervisee endorsee dedicatee followee trysting tryst lasher dinning
  din burly haggard morass gaunter gaunt lewd lewder heathen orca newt vole
  stoat wren gnat louse mite moss spore prion lathe awl rivet hinge winch
  quince leek dill cumin chutney scone crepe broth puck luge crux flair knack
  statue stature mantel mantle naval navel stationary stationery principal
  principle council counsel canvas canvass moral morale personal personnel
  peddle pedal idol idle bough bouquet bridal bridle broach brooch censor
  censer sensor chord cord coarse course dairy diary desert dessert dual duel
  elicit illicit forth fourth hoard horde lightening lightning loath loathe
  mussel muscle palate palette pallet pore pour profit prophet rain rein reign
  sever severe shear sheer sleight slight stalk stock tenant tenet troop troupe
  vain vein vane venal venial wander wonder wean ween yolk yoke
  strategise strategised ironise commoditise microfibre stepmum lightsabre
  tetanus tepid torrid turbid tumid timid limpid lipid livid lurid vivid
  barb garb curb verb herb gerund stanza scansion spondee iamb trochee
  axon axiom atoll ascetic aesthetic caustic cosine sine secant tangent
  matrices vertices vortices indices appendices cortices codices
  amm umm uhm hmm ahh ohh
  bolus callus callous stimulus stimuli calculi loci foci radii nuclei
  casein codeine caffeine morphine quinine chlorine fluorine bromine iodine
`);
const de = list(`
  fälschen fälscht fälschte fälschten schocken schockt schockte firmen gefirmt
  briete brieten beriete berieten geriete gerieten leasen least geleast steppen steppt steppte gesteppt lochen locht lochte
  gelocht kosen zagen zagt zagte wallen eggen eggt eggte geeggt
  gewatet watet
  verseuchen verseucht verseuchte verseuchten verschroben verschrobene
  verschrobenen verschrobener verschrobenes patenten patente patenter spurte
  spurten spurtet abgängiges verstauen verstaut wässern wässert flüggen
  zurechtwiesen beeidigender härtste
  losung losungen bewahrung verendung emulgator schälung skooter mufti
  geknautscht nässen nässe zwiefach zwiefache ausgeheckt auszuhecken aushecken
  gewühlt wühlt gleichseitig gleichseitige gleichseitigen gleichseitiges
  gleichseitiger verunstaltung verunstaltungen gespult spult gelugt lugt lugte
  verschwollen verschwollene verschwollenen beschieden beschiedene beschiedener
  geeist geeiste geeister geeisten sengt sengte wallt wallst wallte wallten
  kapert kaperte gekapert verstocken verstockt verstockte durchseucht
  durchseuchten auslutschen auslutschten ausgelutscht kundig kundige kundigen
  kundiger senst sensen schröpfen schröpft geschröpft schröpfung tragöde
  mythologe dinglich dingliche dinglichen abgängig abgängige abgängiges
  stiefmütter stiefgroßvater stiefgroßmutter menscheln jähren jährt spante
  siech siechen siechten feistigkeit monofonie natternkopf staut stauten
  staute nagst nagt nagte reit mahn zurrt gezurrt zurrst wuchtig wuchtige
  wuchtigen wuchtigste hinterer hintere bechert bechern gebechert büken
  flirren flirrt flirrte schrammen schrammte schilpt tschilpt amten amtet
  amtete beeidigt beeidigen beeiden häutig häutige einhegen eingehegt
  verfugt verfugen verfugte knust kabbel kabbeln absengen verstreben
  well gefähr mirch jist löhnen löhnt löhnte gelöhnt
  schankverbot schankwirt schanklizenz medianwert medianlinie resetknopf
  staplung ermanglung berieseln berieselt fahl fahle feil feile feilt gerben
  gerbt gären gärt gor hecheln hechelt hegen hegt jäten jätet kargen karg
  karge keimen keimt laben labt laichen laicht lahmen lahmt mähen mäht muhen
  muht nieten nietet pökeln pökelt raffen rafft rügen rügt säen sät schaben
  schabt scheren schert sieden siedet stanzen stanzt tilgen tilgt wägen wägt
  weiden weidet wetzen wetzt winden windet zausen zaust ziemen ziemt
  folgern folgere folgert folgerte folgerten gefolgert derb derbe derben derber
  derbes derbem ricke ricken sengen versengen versengt sehren sündlich sündliche
  sündlichen darein worein hierein zween löset siehet gehet stehet radschlag
  radschläge sühnen sühnt sühnte bürgen bürgt bürgte darben darbt darbte hadern
  hadert haderte zaudern zaudert zauderte harren harrt harrte ausharren wähnen
  wähnt wähnte ahnden ahndet geahndet frönen frönt frönte dingen gedungen küren
  kürt kürte gekürt minnen schelten schilt schalt gescholten walten waltet
  waltete spreizen spreizt spreizte sprießen sprießt spross gesprossen stieben
  stob gestoben triefen trieft troff bersten birst barst geborsten dreschen
  drischt drosch gedroschen glimmen glimmt glomm melken melkt molk gemolken
  quellen quillt quoll gequollen saugen saugt sog gesogen schleißen schmelzen
  schnauben schroten schrotet schwären schwelen schwelt schwelte sinnen sinnt
  sann gesonnen speien speit spie gespien wringen wringt wrang gewrungen zeihen
  zieh geziehen hold holde holden holder öde öden ödes barsch barsche barschen
  herb herbe herben herber herbes jäh jähe jähen jäher schal schale schalen
  spröde spröden welk welke welken welkes morsch morsche morschen hager hagere
  hageren karg kargen karges lau laue lauen lauer mürbe mürben schroff schroffe
  schroffen seicht seichte seichten schräg schräge träge trägen trüb trübe trüben
  trübes wund wunde wunden gram hehr hehre hehren flink flinke flinken bieder
  biedere biederen feist feiste feisten rüde rüden fad fade faden drall dralle
  gewahr gewieft gewiefte pfiffig pfiffige klamm klamme klammen emsig emsige
  emsigen garstig garstige hurtig hurtige kess kesse keck kecke kecken
`);
// Nouns count only with their capital: eber is a slip for aber, Eber is not.
const deNouns = list(`
  kieme kiemen wässer verunstaltung verunstaltungen scherzhaftigkeit
  patent patente schröpfung schröpfungen gong gongs dosse halfter
  halm halme halmen dochte garbe garben egge eggen joch joche zuber
  bottich bottiche schober schuppen tenne tennen scheune krume krumen
  spreu kleie hefe treber trester maische würze zarge zargen zapfen
  dübel niete nieten bolzen winde winden kurbel kurbeln spindel spindeln haspel
  rocken webe weben zettel borte borten litze litzen
  quaste quasten troddel spange spangen agraffe schnalle schnallen öse ösen
  mieder wams joppe joppen kutte kutten haube hauben schleier zwickel
  rist riste ferse fersen wade waden lende lenden sichel
  sicheln harke harken hacke hacken spaten hippe hippen forke forken
  gaube gauben erker giebel sims simse sparren pfette traufe traufen
  grat grate kamm kämme klamm furt furten aue auen bucht buchten
  hain haine heide heiden moor moore ried riede riff riffe düne dünen
  geest marsch marschen klippe klippen schlucht schluchten kluft klüfte
  mure muren firn firne wechte wechten lore loren stollen schacht schächte
  mime mimen barde barden skalde büttel vogt vögte knappe knappen
  zofe zofen magd mägde amme ammen muhme muhmen oheim ohm
  schwager schwäger eidam gevatter lump lumpen strolch strolche gauner
  halunke halunken schuft schufte schurke schurken wicht wichte racker
  hüne hünen recke recken maid maiden gemahl gemahlin
  weiher tümpel pfuhl pfütze lache lachen rinne rinnen gosse gossen
  drossel drosseln amsel amseln star stare elster elstern dohle dohlen häher
  zeisig stieglitz fink finken meise meisen lerche lerchen wachtel wachteln
  fasan fasane habicht bussard milan milane sperber falke falken
  kauz käuze uhu reiher kranich storch störche rohrdommel haubentaucher
  dachs dachse iltis marder wiesel hermelin otter biber bisam luchs luchse
  hirschkuh kitz kitze bache bachen frischling keiler eber sau sauen ferkel
  färse färsen kalbe stier stiere farren widder hammel zibbe geiß geißen
  lenz lenze
`);
export const rareWord = (
  lang: WritingLanguage,
  word: string,
  capital = false,
) => {
  const own = lang === "en" ? en : de;
  const w = word.toLowerCase();
  return (
    own.has(w) ||
    // Technical terms, academic abbreviations, and names are not licence
    // to suggest a river, a guessed possessive, or a new person.
    (lang === "de" &&
      (unresolvedGerman.test(w) ||
        w === "ling" ||
        (capital &&
          (deNouns.has(w) || /^(?:themes?|barrack|preiß)$/u.test(w))))) ||
    (lang === "en" && w.endsWith("s") && own.has(w.slice(0, -1)))
  );
};
