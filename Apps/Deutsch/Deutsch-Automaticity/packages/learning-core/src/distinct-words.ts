// Existing words and names one keystroke away from a more frequent word.
// These lists only stop a suggestion. They never accept or reward an answer,
// and a contextual rule may still correct one of them.
const words = (list: string) => new Set(list.split(" "));
const english = words(
  "abridgment academe acarophobia adaption addressee adduct adduction adductive adience adpressed advisee aecial aesthesia aguish algin aliment alterative apprisal arcked arcking aruspices ascendency atonic audile baboo baddie bandanna bannister bargee basinet bassi basting battue bazar beatified behoove beldam bewray biassed bilgy binned birdwatch blaeberry blandly blondness bolid bosky bougainvillaea bouse braque bream briery brig brisling brith buckoes bugle bulblet bulldoze bullshot buoy burro busyness calliper campion campong cannister canting canvass capet capibara carabineer carburettor carcase carelian carinal carious carpel carper carrousel catted catting causally centner cerate ceratin cervices chaff chamaeleon chamfer chapatti charwoman chasse cherty chetah chillies chlorophyl chorine chuddar cinch claque clarinettist coaming coapt cockleburr cocoanut codling cogged collet comeupance comportment condole conduce conformation confute constrict constrictive continency conversationist coolie copping coquette corespondent corvus cosign costal countywide craton craunch creatin crocket crohn crooner crossbred crozier crucify cruellest crumb cruse crustal crystalize crystalized cubbing cubby cubist cuke curry cyder cymling dagged dagging dagon dairy dammed decant decease deducible deify deign demo deprecate deprecating derail descant descendent descry detectable devilfish devisee dextrous diarrhoeal dibbed dibble didoes dieresis digram dinkey dinned disklike divorcee docent donee doss dought dreamfully dressier drover duelled dumfounded dunce dunkard dunner ecdemic edified educatee egoistical elector elver emption encyclopaedic enjambement enthral enured epicentre equalled equalling essene ethology etymologise examinee excise expatiate expedience experient expiation exsert facetted factorise faery fattened faze felafel fibber fiedler finniest finning flak flammed flamming flexile flit fluor footfall footgear formication framer franchisee froward frowsty fuelling fuze gaol gapping garrulus gasses geminate generalcy geocentric gibing gilder gildhall gilding gilled ginkgo ginned ginning gipped gipping glace glebe gofer goitre gradate grizzle guestimate gulden hagberry hardiest harken hearst heatedly heath heatless herat heterogenous hipped hizbollah hobbes homoeopathy hoop hubby humidify hype hypertensin hyping incitation incudes indent indiction infraction instil instil instillment instilment insurable interment intimae inulin inunction invitee isomeric jargoon jigging jugging kidnaper kingfishes lacklustre lacklustre laddie lair landside lansing latices laugher leafage lemnos lepas leucocyte libellous libration licensee lief lien limning lino lockring loess loins lookdown lowry lowset lutra maffia mahgrib maisonnette mandatary manet mannikin mantell mantlepiece manul marihuana markhoor marring marvell mediaeval medially megalomanic melodise menage messuage mestizoes metaphysis mew mewl mien milage militarise millilitre minium minuet misdeal molarity molder morion mortgagee moufflon muazzin muff mullion musial muss mythologise myxobacterium nanometre nervus newsy niner nobelist nonplused noseless nosiness nosiness notarise nursling obit ogive ohmage onomatopoeic orad orchis ouster outre paise pallette panellist panicled pappier paries parrakeet pasty patrial patten peasantry peirce perfuse peron perorate pershing personae pertly pervious petcock pettier pettiest pickett pilaff pilus pipped pistil pitchier pithed pitot pixy placeboes placidyl plage plaint planation plater platte platted platting pledgee plexiglas poleis pollices populus potholer potman potto prat prate prater preciously preform premie premiss presentment prevision primmed primmer prole prologed prologing promisee pronation propellent proptoses proscription protegee provability provably psychopsis puffinus pugged purify putt putty quadruped quickset raper ratting razzing reagin recode redaction reedy reefer refection refuelling resect resift resole ricochetted ricochetting riffle robbins rogue roister romanic rooter rubeola rubor ruddle ruff ruination sable safaqis sagely salability saltine saltire salver salvia salving satisfise sawbill scarp schmeer schnaps scrapper scrutiny scuff scurf seaming secretin secretory sepulcher serer serjeant sett settlor shackoes shakoes shammed shapley sharpy sheller shelver sherd shinned shirty showier sideshow sightsee signer signer silene silkiness simper sinkiang slat slatier slaty slavey sleepier slippy slivery slopped slopping smatter smelter snaky snarf snog snugged snugging soldi solent soli somme souse sparling sparred spelter sphecoid spiritualty spitted sprag sprit staddle stager stalkier stanchly starer stargaze stela stele stellite sties stirk stirpes straggle striae stricture striper stropped stumming sty substantival sumner sunrose swearer sweatier swingeing swopped swopping swops swotted symphonise synset tabes talc talcked talcking tali tannia tarn taxying technicolor tenonitis teras teres teth theatergoer therm thingmabob thingmajig thingumabob thingumajig thirster throe tinnier tinniest tinny titer toiler tolbooth topmast torus tramp tranquillizer tranquillizing tricksy triops tsar turnround twit tyke typewrite tyrannise tyrannus tzar ulnar ulster unbiassed uncrate unlade unlash upmost vaccinee vat verbified verbify vermillion wadding wakening waller wangling wanning wavier waxlike weka whapped whist whopped wigner winkle witless woolf wotan wrest wrester wrier yaw yeats younker",
);
const german = words(
  "abwiesen amtete andrem andren andrer anhängig anhängige anhängigen anhängiger anhängiges aufwies aufwiesen beamtete beatmen bedingt beeidigt beeidigte beeidigung begrünen begrünt begrünte besiedlung bessre bessrem bessren bessrer beteuerung beteuerungen bettel bettelt birgt biscuit bluesclub bluesclubs bluesgitarrist bluesmusiker bluesmusikern blässe bodden brasch bülten derzufolge dorsch drosch ehern eherne ehernen einzuhegen engagierer entertainer entertainerin entertainern entliehen entscheid entscheide eppstein erblast erschein erschießung erschießungen exulant exulanten ferngas fernsehspot fernsehspots frittieren fruchtbarste fruchtbarsten fruchtlos fruchtlose fruchtlosen garbe garben gebrüstet gehilfe gehilfen größre größren grünlich grünliche grünlichen grünlicher halbwertzeit hangover hausse hinwiesen jenner jubiläumsrebe kapitell kapitelle kieler kristallin krude kruden körnung leiblich leibliche leiblichen leiblicher makros meeresböden meise meisen minuziös minuziöse minuziösen mündigkeit namengebung namengebungen neunheit pfriem portier problemlöser problemlösern quäntchen ranken ripen rotte rotten sattler schalen schallen schallt schelten schiffsdock schlachter schlaffe schlaffen schlaffer schlaffes schoner schröpfen schröpft secession seiden seidene signer soya spittal spitzel stiefsohn stiefsöhne stiefsöhnen stuckdecke sühne sülze tokioer turiner unsrem unsren unsrer unsres unterweisen unterwiesen urbar vampyr verheißen verhießen verhüttung verleiben verleihen verlieh verschreien verschwenken verschwenkt verseuchung verseuchungen vorantrieben wagon wagons weiler weilern wüten wütet zeihen zeiht zuname zunamen zwetschge zwetschgen zwetschgenkuchen önologie önologisch önologische önologischen überlast",
);
const germanNames = words(
  "Adriaan Affre Alder Alexandre Amrani Andersson Andrees Andrejs Andresen Antonie Axton Baruch Beister Bergman Birgitte Blücher Bormann Borsche Brawn Britten Brixen Bucher Böhse Conard Damme Daniella Daniil Dekker Dekkers Diemer Dießner Dorff Drammen Dyck Döcker Edelman Emanuel Engell Englund Ericsson Eyre Feldman Fiedler Figren Fiume Freisen Frese Freytag Gable Geibel Georgine Gescher Giefer Giesel Globke Gomorra Gomorrah Grabbe Grabbes Gries Griese Grieskirchen Guiseppe Guttenberg Göbel Haese Hales Halls Hamer Hanssen Hare Haren Hasle Haußmann Hebbel Heerden Henkell Herring Herrmann Heyde Heyne Hobbs Hodler Hofer Horner Hovland Howland Hoyer Höger Höhne Hübner Hümmel Jacek Jahan Janssen Jarre Jenssen Johan Johanssen Johnsson Jonson Jozef Kaufman Kayser Keeler Keler Keppler Kesler Keßler Kirchhoff Klasen Koepke Kofler Kozma Krafft Kreft Kristina Krueger Kruse Kröner Kröning Käthchen Kögel Köler Köllner Köpke Künzler Ladwig Lauren Lauterbach Leeser Leyden Lienen Lieser Linssen Ludewig Ludowig Ludvig Maager Maassen Maaßen Maggie Magne Maire Malier Maly Marais Marcella Marek Marieke Marisa Marleen Marriner Martijn Mathew Matthijs Mauren Mayr Meike Meissen Meixner Meißner Mendelsohn Merckel Merkle Messner Meyle Micaela Michele Michell Miele Mikhail Mohamed Montagne Moritz Mosche Mudd Myer Mölders Möller Möllers Mülheimer Müllner Naomi Neuffen Normann Osswald Paasche Paterson Paulien Peeters Peirce Persson Petersen Pettersen Phillip Pierer Pries Pugin Raeder Reimann Riccardo Ripken Robyn Rolland Rosenkrantz Rouen Ruwer Ryder Röper Rötteln Röttgen Röver Saad Sattler Schaack Schaal Schaefer Scheer Schenck Scherrer Schieffer Schinckel Schluter Schnider Schnieder Scholten Schreyer Schrieber Schultz Schulz Schwedt Schäffer Schöler Schübler Schüller Schüßler Seeliger Seidler Senta Sheppard Shuster Siegner Snowdon Sontag Stamford Steffan Steyler Stihl Storm Strothmann Störmer Sulz Sulzburg Susann Tyler Tönnis Uhden Ullrich Vogler Volmer Waagner Walcher Wanger Warren Weiler Weiner Welcker Whyte Widnes Wiemer Wieser Willem Willson Wintzer Wittwer Wolff Wolfrum Woolf Wylde Wörner Zemmer Zieger Zieten",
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
export function distinctGermanName(token: string, left: string) {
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
