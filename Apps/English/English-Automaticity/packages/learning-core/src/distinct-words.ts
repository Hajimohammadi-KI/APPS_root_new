// Existing words and names one keystroke away from a more frequent word.
// These lists only stop a suggestion. They never accept or reward an answer,
// and a contextual rule may still correct one of them.
const words = (list: string) => new Set(list.split(" "));
const english = words(
  "abridgment academe acarophobia adaption addressee adduct adduction adductive adience adpressed advisee aecial aesthesia aguish algin aliment alterative apprisal arcked arcking aril arils aruspices ascendency atonic audile baboo baddie bandanna bannister bargee basinet bassi basting battue bazar beatified behoove beldam bewray biassed bilgy binned birdwatch blaeberry blandly blondness bolid bosky bougainvillaea bouse braque bream briery brig brisling brith buckoes bugle bulblet bulldoze bullshot buoy burro busyness calliper campion campong cancellable cannister canting canvass capet capibara carabineer carburettor carcase carelian carinal carious carpel carper carrousel catted catting causally centner cerate ceratin cervices chaff chamaeleon chamfer chapatti charwoman chasse cherty chetah chillies chlorophyl chorine chuddar cinch claque clarinettist coaming coapt cockleburr cocoanut codling cogged collet comeupance comportment condole conduce conformation confute constrict constrictive continency conversationist coolie copping coquette corespondent corvus cosign costal countywide cpu craton craunch creatin crocket crohn crooner crossbred crozier crucify cruellest crumb cruse crustal crystalize crystalized cubbing cubby cubist cuke curry cyder cymling dagged dagging dagon dairy dammed decant decease deducible deify deign demo dent deprecate deprecating derail descant descendent descry detectable devilfish devisee dextrous diarrhoeal dibbed dibble didoes dieresis digram dinkey dinned disklike divorcee docent donee doss dought dreamfully dressier drover duelled dumfounded dunce dunkard dunner ecdemic edified educatee egoistical elector elver emption encyclopaedic enjambement enthral enured epicentre equalled equalling essene ethology etymologise examinee excise expatiate expedience experient expiation exsert facetted factorise faery fattened faze felafel fibber fiedler fiend finniest finning flak flammed flamming flexile flit fluor footfall footgear formication framer franchisee froward frowsty fuelling fuze gaol gapping garrulus gasses geminate generalcy geocentric gibing gilder gildhall gilding gilled ginkgo ginned ginning gipped gipping glace glebe gofer goitre gradate grizzle guestimate gulden hagberry hardiest harken hearst heatedly heath heatless herat heterogenous hipped hizbollah hobbes homoeopathy hoop hubby humidify hype hypertensin hyping incitation incudes indent indiction infraction instil instillment instilment insurable interment intimae inulin inunction invitee isomeric jargoon jigging jugging kidnaper kingfishes lacklustre laddie lair landside lansing latices laugher leafage lemnos lepas leucocyte libellous libration licensee lief lien limning lino lockring loess loins lookdown lowry lowset lutra maffia mahgrib maisonnette mandatary manet mannikin mantell mantlepiece manul marihuana marketeer markhoor marring marvell mediaeval medially megalomanic melodise menage messuage mestizoes metaphysis mew mewl mien milage militarise millilitre minium minuet misdeal molarity molder morion mortgagee moufflon muazzin muff mullion multilayer musial muss mythologise myxobacterium nanometre nervus newsy niner nobelist nonplused noseless nosiness notarise nursling obit ogive ohmage onomatopoeic orad orchis ouster outre paise pallette panellist panicled pappier paries parrakeet pasty patrial patten peasantry peirce perfuse peron perorate pershing personae pertly pervious petcock pettier pettiest piccy pickett pilaff pilus pipped pistil pitchier pithed pitot pixy placeboes placidyl plage plaint planation plater platte platted platting pledgee plexiglas pluot pluots poleis pollices populus potholer potman potto prat prate prater preciously preform premie premiss presentment prevision primmed primmer prole prologed prologing promisee pronation propellent proptoses proscription protegee provability provably psychopsis puffinus pugged purify putt putty quadruped quickset ragging raper ratting razzing reagin recode redaction reedy reefer refection refuelling resect resift resole ricochetted ricochetting ridding riffle rivet robbins rogue roister romanic rooter rubeola rubor ruddle ruff ruination sable safaqis sagely salability saltine saltire salver salvia salving sash satisfise sawbill scarp schmeer schnaps scrapper scrutiny scuff scurf seaming secretin secretory sepulcher serer serjeant sett settlor shackoes shakoes shammed shapley sharpy sheller shelver sherd shinned shirty showier sideshow sightsee signer silene silkiness simper simulant sinkiang slat slatier slaty slavey sleepier slippy slivery slopped slopping smatter smelter snaky snarf snog snugged snugging soldi solent soli somme souse sparling sparred spelter sphecoid spiritualty spitted sprag sprit staddle stager stalkier stanchly starer stargaze stela stele stellite sties stirk stirpes straggle striae stricture striper stropped stumming sty substantival sumner sunrose swearer sweatier swingeing swopped swopping swops swotted symphonise synset tabes talc talcked talcking tali tannia tarn tarp taxying technicolor tenonitis teras teres teth theatergoer therm thingmabob thingmajig thingumabob thingumajig thirster throe tinnier tinniest tinny titer toiler tolbooth topmast torus tramp tranquillizer tranquillizing transitting tricksy triops tsar turnround twit tyke typewrite tyrannise tyrannus tzar ulnar ulster unbiassed uncrate unlade unlash untradeable upmost vaccinee vat verbified verbify vermillion wadding wakening waller wangling wanning wavier waxlike weka whapped whist whopped wigner wile wine winkle witless woolf wotan wrest wrester wrier yaw yeats younker",
);
const german = words(
  "aberkennung abkunft abwiesen abzuschießen amtete anderm andern andrem andren andrer anhängig anhängige anhängigen anhängiger anhängiges aufwies aufwiesen aufwind aufwinde ausdrucke ausdrucken bakterie basilianer beamtete beatmen bedingt beeidigt beeidigte beeidigung beerben beerbt beerbte begrünen begrünt begrünte beleibt beleibte beleibtem beleibten beleibter beleibtes besiedlung bessre bessrem bessren bessrer beteuerung beteuerungen bettag bettel bettelt bewirtung bewirtungen bibbern birgt biscuit blässe bluesclub bluesclubs bluesgitarrist bluesmusiker bluesmusikern bodden börde brasch brüstet brüstete bülten derzufolge diner diners dorsch drosch dünsten dünstet ehern eherne ehernen einverleibte einverleibten einzuhegen einzureihen engagierer entertainer entertainerin entertainern entliehen entscheid entscheide eppstein erblast erschein erschießung erschießungen euerm euern exulant exulanten ferngas fernsehspot fernsehspots fließ folk forsche forschem forsches frittieren fruchtbarste fruchtbarsten fruchtlos fruchtlose fruchtlosen fußen fußend fußende fußt fußte fußten garbe garben gebrüstet gehilfe gehilfen geiser geisern gejobbt geschrotet gezagt größre größren grünlich grünliche grünlichen grünlicher halbwertzeit handling hangover hauptwache hausse hinwiesen jenner jubiläumsrebe kapitell kapitelle kappen kappt kappte käthchen kieler knidisch knidische knidischen körnung kristallin krude kruden leiblich leibliche leiblichen leiblicher lykisch lykische lykischen makros malör meeresböden meise meisen minuziös minuziöse minuziösen mörser mörsern mündigkeit namengebung namengebungen neunheit önologie önologisch önologische önologischen pakt pakte pakten paktes pakts paper papers pfriem piste pisten poolen poolt portier problemlöser problemlösern quäntchen ranken ripen rite rogen rotte rotten sattler säuerlich säuerliche säuerlichem säuerlichen säuerlicher säuerliches säuern säuert schah schahs schalen schallen schallt schankbier scheich scheiche scheichs schelten schiffsdock schlachter schlaffe schlaffen schlaffer schlaffes schoner schröpfen schröpft secession seiden seidene seihen seiht selen setter sexiest signer slave slaven soya spittal spitzel staue stele stelen stiefsohn stiefsöhne stiefsöhnen stuckdecke sturem sühne sülze sure suren terracotta tokioer turiner überlast unserm unsern unsrem unsren unsrer unsres unterweisen unterwiesen urbar vampyr vereidigen vereidigt vereidigte verfugen verhallt verhallte verheißen verhießen verhüttung verleiben verleih verleihen verleihs verlieh versanden versandet versandete verschreien verschwenken verschwenkt verseuchung verseuchungen viern vorantrieben wagon wagons weihe weihen weihte weihten weiler weilern wikimedia wüten wütet zeihen zeiht zottig zottige zottigem zottigen zottiger zottiges zuname zunamen zwetschge zwetschgen zwetschgenkuchen",
);
const germanNames = words(
  "Abby Adriaan Affre Alder Alexandre Amrani Andersson Andrees Andrejs Andresen Antonie Axton Baruch Beister Benin Bergman Birgitte Blücher Böhse Bormann Borsche Brawn Britten Brixen Bucher Buffett Conard Damme Daniella Daniil Dekker Dekkers Diemer Dießner Döcker Dorff Drammen Dyck Edelman Emanuel Engell Englund Ericsson Eyre Feldman Fiedler Figren Fiume Freisen Frese Freytag Gable Geibel Georgine Gescher Giefer Giesel Globke Göbel Gomorra Gomorrah Grabbe Grabbes Gries Griese Grieskirchen Guiseppe Guttenberg Haese Hales Halls Hamer Hanssen Hare Haren Hasle Haußmann Hebbel Heerden Henkell Herring Herrmann Heyde Heyne Hobbs Hodler Hofer Höger Höhne Horner Horst Hovland Howland Hoyer Hübner Hümmel Jacek Jahan Janssen Jarre Jenssen Johan Johanssen Johnsson Jonson Jozef Käthchen Kaufman Kayser Keeler Keler Keppler Kesler Keßler Kirchhoff Klasen Koepke Kofler Kögel Köler Köllner Köpke Kozma Krafft Kreft Kristina Kröner Kröning Krueger Kruse Künzler Ladwig Lauren Lauterbach Leeser Leuven Leyden Lienen Lieser Linssen Ludewig Ludowig Ludvig Lyudmila Maager Maassen Maaßen Maggie Magne Maire Malier Maly Marais Marcella Marek Marieke Marisa Marleen Marriner Martijn Mathew Matthijs Mauren Mayr Meike Meissen Meißner Meixner Mendelsohn Merckel Merkle Messner Meyle Micaela Michele Michell Miele Mikhail Mohamed Mölders Möller Möllers Montagne Moritz Mosche Mudd Mülheimer Müllner Myer Naomi Neuffen Normann Osswald Paasche Paterson Paulien Peeters Peirce Persson Petersen Pettersen Phillip Pierer Pries Pugin Raeder Reed Reimann Resi Riccardo Ripken Robyn Rolland Röper Rosenkrantz Rötteln Röttgen Rouen Röver Ruwer Ryder Saad Sattler Schaack Schaal Schaefer Schäffer Scheer Schenck Scherrer Schieffer Schinckel Schluter Schnider Schnieder Schöler Scholten Schreyer Schrieber Schübler Schüller Schultz Schulz Schüßler Schwedt Seeliger Seidler Senta Shane Sheppard Shuster Siegner Snowdon Sontag Stamford Steffan Steyler Stihl Storm Störmer Strothmann Sulz Sulzburg Susann Tönnis Tyler Uhden Ullrich Vogler Volker Volmer Waagner Wael Walcher Wanger Warren Weiler Weiner Welcker Whyte Widnes Wiemer Wieser Willem Willson Wintzer Wittwer Wolff Wolfrum Woolf Wörner Wylde Zeil Zemmer Zieger Zieten",
);

function englishBases(w: string) {
  const bases = [w];
  if (/s$/u.test(w)) bases.push(w.slice(0, -1));
  if (/(?:s|x|z|ch|sh|o)es$/u.test(w)) bases.push(w.slice(0, -2));
  if (/ies$/u.test(w)) bases.push(w.slice(0, -3) + "y");
  if (/ied$/u.test(w)) bases.push(w.slice(0, -3) + "y");
  if (/ed$/u.test(w)) bases.push(w.slice(0, -2), w.slice(0, -1));
  if (/ing$/u.test(w)) bases.push(w.slice(0, -3), w.slice(0, -3) + "e");
  return bases;
}
/** True for a word that must not be replaced by its more common neighbour. */
export function distinctWord(lang: "en" | "de", w: string) {
  return lang === "en"
    ? englishBases(w).some((base) => english.has(base))
    : // hinaufstiegen and hinaufsteigen are two tenses, not a letter swap.
      /^(?:(?:hin|her|vor|da|um|zu|mit|über|unter|nieder|zurück|ein|be|ge|ver|zer|ent|er)?(?:auf|an|ab|aus|ein|unter|über|um|vor|zu|nach|bei|los|weg)?(?:be|ge|ver)?)(?:stieg|schrieb|blieb|trieb|rieb|wies|schied|lieh|schrie|schien|schwieg|mied|pries)(?:en|st|e)?$/u.test(
        w,
      ) ||
        german.has(w) ||
        (w.length > 6 && german.has(w.replace(/(?:e[mnrs]?|n|s)$/u, "")));
}
/** A surname or given name, unless a determiner marks an ordinary noun. */
const firstNames = words(
  "adam albert alex alexander alfred alice andrea andreas andrew angela anna anne annette anton arthur barbara ben benjamin bernd bernhard bill bob brigitte bruno carl carla carlos caroline charles charlotte chris christa christian christina christine christoph clara claudia daniel david dennis diana dieter dirk dora doris edith eduard elena elisabeth elizabeth ella emil emily emma erich erik ernst eva felix florian frank franz frederick frieda friedrich fritz gabriele georg george gerd gerhard gisela greta günter hanna hannah hans harald harry heidi heike heinrich heinz helen helene helga helmut henry herbert hermann ines ingrid irene isabel jack jakob james jan jana jane janet jean jennifer jens jessica jim joachim joe johann johannes john jonas josef joseph judith julia jürgen karen karin karl katharina katrin kevin klaus kurt lara laura lea lena leo leon lilly linda lisa lothar louis louise lucas lucy ludwig luisa lukas manfred marc marco maria marie mario marion mark markus marlene martha martin martina mary matthias max maximilian melanie mia michael michelle moritz nadine nancy nicole nina nora norbert olaf oliver oscar oskar otto patricia patrick paul paula peter petra philipp rainer ralf renate richard rita robert robin roland rolf rosa roy rudolf ruth sabine sally sandra sara sarah sebastian shirley silvia simon sofia sonja sophia sophie stefan stefanie stephan steve steven susan susanne sven sylvia tanja theodor theresa thomas tim tina tobias tom tony ulrich ulrike ursula uta uwe vera veronika victor viktor vincent walter werner wilhelm william willi wolfgang yvonne",
);
// "das Treffen mit dem Reimann", "die Schultz": spoken German puts an article
// before a surname. None of these is a usual slip for a common noun.
const surnames = words(
  "bischoff bormann göbel herrmann hübner janssen kruse ludewig möller müllner pabst reimann ries schmitz schultz ullrich wolff",
);
/** Also Matthew, Jonathan …: first names of English texts. */
export const firstName = (word: string) =>
  firstNames.has(word) ||
  /^(?:matthew|jonathan|nicholas|philip|rebecca|kimberly|ashley|brian|bryan|kathy|kelly|laura|catherine|katherine|kathryn|theresa|stephen|geoffrey|jeffrey|gregory|douglas|donald|edward|allan|allen|alan|aaron|rachel|deborah|jordan|muhammad|mohammed|ahmed|ali|sara|fatima)$/u.test(
    word,
  );
/** "Graf von Mull", "Karl von Stuck": von and a surname behind it. */
export const nobleName = (before: string) => {
  const name = /(\p{Lu}\p{Ll}+) von $/u.exec(before)?.[1];
  return (
    !!name &&
    (firstNames.has(name.toLowerCase()) ||
      /^(?:Baron(?:in|esse)?|Familie|Frau|Freifrau|Freiherr|Graf|Gräfin|Herrn?|Ritter)$/u.test(
        name,
      ))
  );
};
export function distinctGermanName(token: string, left: string) {
  if (/^\p{Lu}/u.test(token) && surnames.has(token.toLowerCase())) return true;
  // "Shirley Temple": the word behind a first name is a surname.
  if (/^\p{Lu}\p{Ll}+$/u.test(token) && firstNames.has(left.toLowerCase()))
    return true;
  return (
    germanNames.has(token.replace(/(?<=[^s])s$/u, "")) &&
    !/^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|kein|keine|keinen|mein|meine|meinen|meinem|dein|deine|sein|seine|ihr|ihre|unser|unsere|viel|viele|zum|zur|im|am|beim)$/u.test(
      left,
    )
  );
}
/** True when `suggested` is only the other regional spelling of `typed`. */
export function regionalSpelling(typed: string, suggested: string) {
  const key = (w: string) =>
    w
      .toLowerCase()
      .replace(/tre(s?)$/u, "ter$1")
      .replace(
        /our(?=(?:s|ed|ing|ful|ite|ites|able|less|er|ers|hood)?$)/u,
        "or",
      )
      .replace(/[ao]e/gu, "e")
      .replace(/is(?=(?:e|es|ed|ing|ation)$)/u, "iz");
  // fuelling and marvellous are British. A single l is not safe to assume:
  // compeling is wrong everywhere.
  const single = typed.replace(
    /ll(?=(?:ed|ing|er|ers|or|ors|est|ous|ist|ists)$)/iu,
    "l",
  );
  return typed !== suggested && key(single) === key(suggested);
}
