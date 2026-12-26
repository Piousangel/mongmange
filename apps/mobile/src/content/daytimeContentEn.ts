// English localization overlay for the 30-day daytime content pack (97 items).
// Zero Hangul, zero banned store terms (calm/mood/relax/zen/therapy/journal/guilt/streak/finch/tamagotchi),
// zero exclamation marks, R11 zero-trace compliant, warm hanok-study tone.
import type { MungsilFriendId } from '../assets/plushRegistry';
import type {
  DaytimeCareRoutineItem,
  MongMoodId,
  MongSnackOrPetAction,
  MoodBridgeItem,
  MungsilVisitItem,
  SnackAndPetReactionItem,
  WalkLetterItem,
} from './daytimeContent';

type WalkLetterEn = Pick<WalkLetterItem, 'title' | 'location' | 'body' | 'sensoryCue' | 'closingLine'>;
type MungsilVisitEn = Pick<
  MungsilVisitItem,
  'friendNameKr' | 'arrivalScene' | 'friendDialogue' | 'giftItem' | 'mongmangReaction' | 'userTapChoices' | 'fandomBridgeNote'
>;
type MoodBridgeEn = Pick<MoodBridgeItem, 'moodColorKr' | 'suggestedWordChips' | 'dayAck' | 'nightWhisper' | 'morningHanjiScroll'>;
type CareRoutineEn = Pick<DaytimeCareRoutineItem, 'title' | 'prompt' | 'buttonLabel' | 'afterTapReaction'>;
type SnackPetEn = Pick<SnackAndPetReactionItem, 'actionLabelKr' | 'mongmangMotion' | 'dialogue' | 'affectionNote'>;

export const FRIEND_NAME_EN: Readonly<Record<MungsilFriendId, string>> = {
  poksom: 'Poksom',
  jolgu: 'Jolgu',
  ppogwin: 'Ppogwin',
  dotolryeong: 'Dotolryeong',
};

const MOOD_LABEL_EN: Readonly<Record<MongMoodId, string>> = {
  calm: 'Still',
  cloudy: 'Cloudy',
  warm: 'Warm',
  tangled: 'Tangled',
  flutter: 'Flutter',
};

const ACTION_LABEL_EN: Readonly<Record<MongSnackOrPetAction, string>> = {
  snack_gotgam: 'Persimmon',
  snack_yakgwa: 'Yakgwa',
  snack_yujacha: 'Yuja tea',
  pet: 'Pet gently',
};

const WALK_LETTERS_EN: Readonly<Record<string, WalkLetterEn>> = {
  'MWL-01': {
    title: 'An Icicle Under the Eaves',
    location: 'Under the south hanok eaves',
    body: 'A slender icicle caught the morning light and sparkled like clear glass. A single meltwater drop landed on the stepping stone and faded into a faint ring. Mongmangi blinked at the tiny splash, then tucked its warm paws close.',
    sensoryCue: 'Clear winter air and a soft tap on stone',
    closingLine: 'Returned to the study with a small drop of winter light.',
  },
  'MWL-02': {
    title: 'White Frost on the Courtyard Jars',
    location: 'Beside the clay crocks in the yard',
    body: 'Fine white frost dusted the dark lids of the courtyard jars like sifted flour. As the sun climbed over the roof tiles, the frost melted into a thin silver sheen. Even the cold air smelled crisp and clean.',
    sensoryCue: 'Crisp morning frost melting on dark clay',
    closingLine: 'The winter sun warmed our wool coats on the walk back.',
  },
  'MWL-03': {
    title: 'One Camellia by the Alley Wall',
    location: 'Corner of the old brick lane',
    body: 'A deep crimson camellia bloomed against the pale grey wall as if someone pressed a bright red seal into the winter morning. A single petal rested on the ground, still vivid against the stone.',
    sensoryCue: 'Deep red petals against cool stone',
    closingLine: 'Carried that small red warmth back to the desk.',
  },
  'MWL-04': {
    title: 'Winter Tangerines in a Bamboo Basket',
    location: 'Porch sill in the midday sun',
    body: 'Someone left a woven basket of bright tangerines to soak up the pale afternoon sun. A soft citrus scent floated through the lane before anyone even peeled one.',
    sensoryCue: 'Bright citrus warmth in cool air',
    closingLine: 'Tucked that tangerine scent into memory for tonight.',
  },
  'MWL-05': {
    title: 'Wind Across the Persimmon Rack',
    location: 'Under the wooden veranda',
    body: 'Rows of drying persimmons swayed gently in the north breeze, their orange skins dusted with fine white sugar. The wooden frame creaked softly, keeping slow time with the wind.',
    sensoryCue: 'Sweet autumn-to-winter breeze on wood',
    closingLine: 'The study felt extra cozy after walking through the wind.',
  },
  'MWL-06': {
    title: 'A Yellow Dandelion in the Stone Seam',
    location: 'Crack along the courtyard stone wall',
    body: 'Between two mossy stones, a small yellow dandelion opened wide toward the spring sun. It did not ask for a garden bed, only a narrow ribbon of light and an unhurried afternoon.',
    sensoryCue: 'Warm sunlight on rough mossy stone',
    closingLine: 'Left a soft smile beside that small yellow bloom.',
  },
  'MWL-07': {
    title: 'Magnolia Shadows on the Wooden Floor',
    location: 'Wide wooden hall facing the garden',
    body: 'Large creamy magnolia blossoms cast swaying shadows across the oiled wooden floorboards. Each passing breeze turned the floor into a living brush painting that shifted and settled again.',
    sensoryCue: 'Gentle shadows gliding over warm timber',
    closingLine: 'Sat by the sunlit edge until the breeze quieted.',
  },
  'MWL-08': {
    title: 'Earthy Scent After a Spring Shower',
    location: 'Quiet lane right after rain',
    body: 'A brief rain rinsed the roof tiles and left the alley smelling of damp earth and pine needles. Tiny puddles mirrored the clearing sky like pocket-sized inkstones.',
    sensoryCue: 'Damp soil and fresh pine after rain',
    closingLine: 'Shook the mist off our paws and stepped back inside.',
  },
  'MWL-09': {
    title: 'Swallow Wings Past the Paper Window',
    location: 'Outside the translucent hanji lattice',
    body: 'Two quick silhouettes swept past the sunlit paper screen, leaving only a soft flutter in the air. Spring had arrived quietly without knocking on the gate.',
    sensoryCue: 'Quick wingbeats and warm sunlit paper',
    closingLine: 'Watched the bright paper screen glow all afternoon.',
  },
  'MWL-10': {
    title: 'Slow Blink with a Calico Neighbor',
    location: 'Top of the low tile wall',
    body: 'A sleepy calico cat perched on the warm tiles traded one unhurried blink with Mongmangi. Neither needed a single word; both simply soaked in the mild spring sun.',
    sensoryCue: 'Sun-warmed roof tiles and quiet company',
    closingLine: 'Came home feeling as unhurried as a cat on a wall.',
  },
  'MWL-11': {
    title: 'Cool Shade on the Bamboo Path',
    location: 'Narrow path behind the bamboo grove',
    body: 'Tall green stalks rustled overhead, weaving a dappled canopy that cooled the summer heat at once. Every breath tasted slightly green and crisp in the shade.',
    sensoryCue: 'Rustling bamboo leaves and cool green shade',
    closingLine: 'Brought a pocket of cool shade back to the study.',
  },
  'MWL-12': {
    title: 'Raindrops Counting Off the Eaves',
    location: 'Stepping stone under the roof corner',
    body: 'Summer rain ran down the curved tiles and dripped in a steady rhythm onto the smooth courtyard stone. Listening to the drops made the whole afternoon slow down.',
    sensoryCue: 'Steady rainwater rhythm on smooth stone',
    closingLine: 'Left the window cracked just enough to hear the rain.',
  },
  'MWL-13': {
    title: 'Cool Watermelon Scent by the Well',
    location: 'Shady stone edge beside the garden well',
    body: 'A fresh breeze carried the clean, crisp scent of chilled watermelon from a neighbor porch. The shaded stone felt cool against our paws under the bright noon sky.',
    sensoryCue: 'Cool stone shade and crisp summer fruit',
    closingLine: 'Paused in the shade before strolling home.',
  },
  'MWL-14': {
    title: 'Trumpet Creepers Over the Tile Wall',
    location: 'South-facing alley corner',
    body: 'Bright orange trumpet blossoms spilled over the dark roof tiles and dropped one vivid flower onto the lane. Placed near ink-black fur, the orange glowed even brighter. A lone cicada stopped singing in the persimmon tree, leaving the lane suddenly still.',
    sensoryCue: 'Vivid orange blossoms and sudden summer stillness',
    closingLine: 'Took one more look at that bright orange before stepping inside.',
  },
  'MWL-15': {
    title: 'Breeze Corner of the Wooden Porch',
    location: 'Shaded edge of the main veranda',
    body: 'A cross-breeze slipped between the open doors and turned the far corner of the porch into the coolest seat in the house. A paper fan rested nearby, scarcely needed.',
    sensoryCue: 'Soft cross-breeze over smooth cedar boards',
    closingLine: 'Remembered this shady spot for tomorrow afternoon.',
  },
  'MWL-16': {
    title: 'One Magpie Persimmon on the Branch',
    location: 'High persimmon bough by the gate',
    body: 'High on an almost bare branch hung a single glowing orange persimmon left for passing winter birds. Against the clear autumn sky, it looked like a small daytime lantern.',
    sensoryCue: 'Crisp autumn sky and a lone orange fruit',
    closingLine: 'Walked home under a sky as clear as fresh paper.',
  },
  'MWL-17': {
    title: 'Yellow Ginkgo Fans on the Step',
    location: 'Narrow wooden porch step',
    body: 'A drift of fan-shaped yellow ginkgo leaves gathered neatly along the edge of the wooden step. Pressing one between two pages of hanji kept its golden color bright.',
    sensoryCue: 'Dry rustle of golden leaves in cool air',
    closingLine: 'Tucked a single golden ginkgo leaf near the inkstone.',
  },
  'MWL-18': {
    title: 'Red Peppers Drying in Autumn Sun',
    location: 'Straw mat beside the courtyard jars',
    body: 'Glossy red peppers lay spread across a woven straw mat, soaking in the dry October sunlight. Their warm earthy scent drifted gently across the quiet yard.',
    sensoryCue: 'Warm autumn sun and dry woven straw',
    closingLine: 'The afternoon light lingered golden along the wall.',
  },
  'MWL-19': {
    title: 'A Shiny Acorn Beneath the Wall',
    location: 'Leaf-lined edge of the stone wall',
    body: "A smooth brown acorn rolled out from a heap of dry oak leaves and stopped right at Mongmangi's paws. It looked so polished that Dotolryeong would have been proud of it.",
    sensoryCue: 'Smooth oak wood and crisp fallen leaves',
    closingLine: 'Placed the tiny acorn on the study shelf for safe keeping.',
  },
  'MWL-20': {
    title: 'Sunset Glow on the Hanji Lattice',
    location: 'West-facing paper sliding door',
    body: 'Late afternoon light painted the translucent paper panels in soft apricot and amber. Before dusk arrived, the whole study seemed to glow from within like a warm lantern.',
    sensoryCue: 'Amber sunset glowing through textured paper',
    closingLine: 'Stepped indoors just as the evening lamp came alive.',
  },
};

const MUNGSIL_VISITS_EN: Readonly<Record<string, MungsilVisitEn>> = {
  'MMV-01': {
    friendNameKr: 'Poksom',
    arrivalScene: "A perked right ear peeks past the wooden doorframe first, followed closely by Poksom's softly folded left ear.",
    friendDialogue: 'I brought a strip of pink paper ribbon from the meadow. Want to tuck it beside your brush?',
    giftItem: { name: 'Pink paper ribbon', note: 'Soft pastel washi ribbon from Poksom.' },
    mongmangReaction: 'Mongmangi nudges the pink ribbon with its nose and sets out a tiny cup of warm tea.',
    userTapChoices: [
      { choiceId: 'MMV-01-A', label: 'Tie it to the study shelf', reply: 'Poksom grins and smooths the ribbon edge so it sways softly in the breeze.' },
      { choiceId: 'MMV-01-B', label: "Save it for tomorrow's card", reply: 'Poksom nods happily and tucks the ribbon neatly beside the hanji stack.' },
    ],
    fandomBridgeNote: 'Poksom daytime visit with paper ribbon gift.',
  },
  'MMV-02': {
    friendNameKr: 'Poksom',
    arrivalScene: 'Poksom hops lightly over the wooden threshold clutching a tiny star-shaped paper cutout.',
    friendDialogue: 'This paper star fell off my desk this morning. I thought it would look cozy by your inkstone.',
    giftItem: { name: 'Star paper cutout', note: 'Tiny pale gold cutout star.' },
    mongmangReaction: 'Mongmangi pats the little star gently and blinks with bright eyes.',
    userTapChoices: [
      { choiceId: 'MMV-02-A', label: 'Place it by the inkstone', reply: 'Poksom tilts its folded left ear and admires how the gold catches the sun.' },
      { choiceId: 'MMV-02-B', label: 'Share a warm yakgwa', reply: 'Poksom nibbles happily and hums a small afternoon tune.' },
    ],
    fandomBridgeNote: 'Poksom daytime visit with star cutout.',
  },
  'MMV-03': {
    friendNameKr: 'Poksom',
    arrivalScene: 'A warm vanilla-cocoa scent drifts through the open door right before Poksom appears.',
    friendDialogue: 'Your study feels like a cozy cocoa corner today. I brought a knitted coaster for your cup.',
    giftItem: { name: 'Vanilla knit coaster', note: 'Warm cream coaster with a gentle cocoa scent.' },
    mongmangReaction: 'Mongmangi circles the soft coaster once and curls its brush tail neatly.',
    userTapChoices: [
      { choiceId: 'MMV-03-A', label: 'Set the yuja teacup on it', reply: 'Poksom claps softly as steam rises in slow curls over the coaster.' },
      { choiceId: 'MMV-03-B', label: 'Rest a paw on the knit', reply: 'Poksom laughs softly and says warm yarn makes any afternoon kinder.' },
    ],
    fandomBridgeNote: 'Poksom daytime visit with vanilla knit coaster.',
  },
  'MMV-04': {
    friendNameKr: 'Poksom',
    arrivalScene: "First a perked right ear peeks around the doorway, then Poksom's softly folded left ear pops right into view.",
    friendDialogue: 'The hanji paper here smells just like my sunny meadow. Want to lean under my folded ear and catch your breath?',
    giftItem: { name: 'Peach wool pom-pom', note: 'Fluffy peach yarn pom-pom.' },
    mongmangReaction: 'Mongmangi rolls the peach pom-pom with its nose, then sets a small yakgwa in front of Poksom.',
    userTapChoices: [
      { choiceId: 'MMV-04-A', label: "Rest beside Poksom's ear", reply: 'Poksom leans in softly, turning the sunlit corner into a tiny wool tent.' },
      { choiceId: 'MMV-04-B', label: 'Place the pom-pom on the shelf', reply: 'The peach wool pom-pom sits proudly beside the lantern like a tiny cloud.' },
    ],
    fandomBridgeNote: 'Poksom daytime visit with peach wool pom-pom.',
  },
  'MMV-05': {
    friendNameKr: 'Poksom',
    arrivalScene: 'Poksom arrives carrying a fluffy swatch of cream wool almost as soft as its own cheeks.',
    friendDialogue: 'I found the softest corner of fleece for your floor mat. Afternoon naps feel twice as cozy on wool.',
    giftItem: { name: 'Cream wool swatch', note: 'Soft bouclé fleece square.' },
    mongmangReaction: 'Mongmangi kneads the cream swatch twice and purrs softly.',
    userTapChoices: [
      { choiceId: 'MMV-05-A', label: 'Lay it by the window', reply: 'Poksom stretches out beside the sunbeam and closes one eye in bliss.' },
      { choiceId: 'MMV-05-B', label: "Pat Poksom's wooly head", reply: 'Poksom wiggles its right ear and settles in for a quiet chat.' },
    ],
    fandomBridgeNote: 'Poksom daytime visit with cream wool swatch.',
  },
  'MMV-06': {
    friendNameKr: 'Jolgu',
    arrivalScene: 'Jolgu strolls in with sleepy eyes, hugging a miniature cream fleece cushion to its chest.',
    friendDialogue: 'It is a good afternoon to move at half speed. I brought a spare cushion in case your shoulders feel heavy.',
    giftItem: { name: 'Cream fleece cushion', note: 'Soft pocket-sized pillow.' },
    mongmangReaction: 'Mongmangi pats the fleece cushion and yawns right back in sympathy.',
    userTapChoices: [
      { choiceId: 'MMV-06-A', label: 'Rest a minute together', reply: 'Jolgu gives a slow blink and says doing nothing for a moment counts too.' },
      { choiceId: 'MMV-06-B', label: 'Pour warm barley tea', reply: 'Jolgu cradles the warm cup and smiles from ear to ear.' },
    ],
    fandomBridgeNote: 'Jolgu daytime visit with fleece cushion.',
  },
  'MMV-07': {
    friendNameKr: 'Jolgu',
    arrivalScene: 'Jolgu pads across the porch carrying a toasty-scented wooden coaster.',
    friendDialogue: 'Roasted barley tea smells best when you pause before the first sip. Want to take a slow break with me?',
    giftItem: { name: 'Barley-tea wood coaster', note: 'Warm toasted-grain wooden coaster.' },
    mongmangReaction: 'Mongmangi leans close to sniff the warm wood and swishes its tail slowly.',
    userTapChoices: [
      { choiceId: 'MMV-07-A', label: 'Take one unhurried sip', reply: 'Jolgu nods approvingly as the quiet afternoon settles around you both.' },
      { choiceId: 'MMV-07-B', label: 'Offer half a persimmon', reply: 'Jolgu takes a tiny bite and sighs happily in the sunbeam.' },
    ],
    fandomBridgeNote: 'Jolgu daytime visit with barley-tea coaster.',
  },
  'MMV-08': {
    friendNameKr: 'Jolgu',
    arrivalScene: 'Jolgu shuffles in wearing a gentle smile and sets an oatmeal wrist pad down on the desk.',
    friendDialogue: 'Hands work hard all day long. Set your wrist on this soft pad whenever you need a breather.',
    giftItem: { name: 'Oatmeal wrist pad', note: 'Soft knitted oat-colored desk pad.' },
    mongmangReaction: 'Mongmangi rests its chin right on the oatmeal pad and looks up contentedly.',
    userTapChoices: [
      { choiceId: 'MMV-08-A', label: 'Place it beside the brush', reply: 'Jolgu tucks the corner flat and nods like a seasoned studio keeper.' },
      { choiceId: 'MMV-08-B', label: 'Shake hands with Jolgu', reply: 'Jolgu offers a warm, plush paw and gives one slow squeeze.' },
    ],
    fandomBridgeNote: 'Jolgu daytime visit with oatmeal wrist pad.',
  },
  'MMV-09': {
    friendNameKr: 'Jolgu',
    arrivalScene: 'The comforting aroma of warm toast announces Jolgu even before its floppy ears appear.',
    friendDialogue: 'Everything feels a little softer when the room smells like fresh bread. I brought a tiny pouch for the shelf.',
    giftItem: { name: 'Warm toast sachet', note: 'Cozy baked-bread scented linen pouch.' },
    mongmangReaction: 'Mongmangi tilts its head curiously and curls up right beside the warm sachet.',
    userTapChoices: [
      { choiceId: 'MMV-09-A', label: 'Tuck it on the top shelf', reply: 'Jolgu watches proudly as the whole study fills with bakery warmth.' },
      { choiceId: 'MMV-09-B', label: 'Invite Jolgu for a nap', reply: 'Jolgu sinks onto the floor mat in two seconds flat.' },
    ],
    fandomBridgeNote: 'Jolgu daytime visit with toast sachet.',
  },
  'MMV-10': {
    friendNameKr: 'Jolgu',
    arrivalScene: 'Jolgu arrives unhurriedly with a caramel-colored knitted coaster tucked under one paw.',
    friendDialogue: 'No rush at all today. Even if you only cross off one tiny thing, you still did plenty.',
    giftItem: { name: 'Caramel knit coaster', note: 'Warm honey-brown hand-knitted coaster.' },
    mongmangReaction: 'Mongmangi nudges the caramel knit closer and blinks slowly.',
    userTapChoices: [
      { choiceId: 'MMV-10-A', label: 'Set it under the teacup', reply: 'Jolgu smiles gently and watches the sunlight drift across the table.' },
      { choiceId: 'MMV-10-B', label: 'Thank Jolgu with a pat', reply: 'Jolgu leans into the pat and lets out a cozy sigh.' },
    ],
    fandomBridgeNote: 'Jolgu daytime visit with caramel knit coaster.',
  },
  'MMV-11': {
    friendNameKr: 'Ppogwin',
    arrivalScene: 'Ppogwin waddles briskly across the wooden threshold holding a bright winter tangerine with a green leaf.',
    friendDialogue: 'Afternoon check-in complete. One bright citrus scent clears the desk faster than anything else.',
    giftItem: { name: 'Leafy mini tangerine', note: 'Bright tangerine with a tiny olive leaf.' },
    mongmangReaction: 'Mongmangi taps the round tangerine gently so it spins like a tiny top.',
    userTapChoices: [
      { choiceId: 'MMV-11-A', label: 'Peel and share slices', reply: 'Ppogwin nods briskly and enjoys a bright wedge by the sunlit window.' },
      { choiceId: 'MMV-11-B', label: 'Display it on the shelf', reply: 'Ppogwin aligns the leaf just right and gives a crisp flipper salute.' },
    ],
    fandomBridgeNote: 'Ppogwin daytime visit with mini tangerine.',
  },
  'MMV-12': {
    friendNameKr: 'Ppogwin',
    arrivalScene: 'Ppogwin marches in neatly with a crisp yellow sticky note folded like a tiny paper boat.',
    friendDialogue: "Here is today's plan: drink water, drop your shoulders, and leave the rest for later.",
    giftItem: { name: 'Yellow desk note', note: 'Neat square memo folded by Ppogwin.' },
    mongmangReaction: 'Mongmangi peers closely at the tidy yellow square and flicks its tail happily.',
    userTapChoices: [
      { choiceId: 'MMV-12-A', label: "Follow Ppogwin's checklist", reply: 'Ppogwin beams with pride and marks an invisible check in the air.' },
      { choiceId: 'MMV-12-B', label: 'Fold it into a bookmark', reply: 'Ppogwin approves of tidy desk craft and adds a neat crease.' },
    ],
    fandomBridgeNote: 'Ppogwin daytime visit with yellow memo.',
  },
  'MMV-13': {
    friendNameKr: 'Ppogwin',
    arrivalScene: 'Ppogwin steps inside with a fresh citrus sachet tied up in neat twine.',
    friendDialogue: 'When the afternoon feels foggy, a little tangerine peel wakes up the whole study.',
    giftItem: { name: 'Citrus peel sachet', note: 'Crisp dried tangerine peel pouch.' },
    mongmangReaction: 'Mongmangi gives two quick sniffs and perks both ears right up.',
    userTapChoices: [
      { choiceId: 'MMV-13-A', label: 'Hang it near the window', reply: 'Every breeze carries a crisp spark of citrus across the paper.' },
      { choiceId: 'MMV-13-B', label: 'Offer Ppogwin yuja tea', reply: 'Ppogwin declares citrus plus citrus a winning afternoon pair.' },
    ],
    fandomBridgeNote: 'Ppogwin daytime visit with citrus sachet.',
  },
  'MMV-14': {
    friendNameKr: 'Ppogwin',
    arrivalScene: 'Ppogwin sets a crisp white cube eraser down on the desk like a tiny marble block.',
    friendDialogue: 'Any small tangle from this morning can be wiped clean right here. Fresh page anytime.',
    giftItem: { name: 'Sugar-cube eraser', note: 'Clean white cube eraser.' },
    mongmangReaction: 'Mongmangi pokes the tidy white square and sits up straight beside it.',
    userTapChoices: [
      { choiceId: 'MMV-14-A', label: 'Keep it by the paper', reply: 'Ppogwin lines it up parallel to the inkstone with satisfied precision.' },
      { choiceId: 'MMV-14-B', label: 'Give Ppogwin a yakgwa', reply: 'Ppogwin tucks into the sweet treat with crisp, cheerful nibbles.' },
    ],
    fandomBridgeNote: 'Ppogwin daytime visit with cube eraser.',
  },
  'MMV-15': {
    friendNameKr: 'Ppogwin',
    arrivalScene: 'Ppogwin arrives bearing a mustard-gold felt bookmark stitched straight down the center.',
    friendDialogue: 'A good bookmark lets you pause mid-chapter without losing your spot. Pause whenever you want.',
    giftItem: { name: 'Mustard felt bookmark', note: 'Warm gold felt ribbon.' },
    mongmangReaction: 'Mongmangi hooks one soft paw onto the felt ribbon and purrs.',
    userTapChoices: [
      { choiceId: 'MMV-15-A', label: 'Slip it into the scroll', reply: "Ppogwin nods smartly and says tomorrow's page will wait right there." },
      { choiceId: 'MMV-15-B', label: 'Compliment the stitching', reply: 'Ppogwin puffs up proudly and waddles a small celebratory circle.' },
    ],
    fandomBridgeNote: 'Ppogwin daytime visit with felt bookmark.',
  },
  'MMV-16': {
    friendNameKr: 'Dotolryeong',
    arrivalScene: 'Dotolryeong rolls softly up to the doorway, its knitted acorn cap bobbing over a tiny green clover charm.',
    friendDialogue: 'I found a four-leaf thread charm under the oak tree. Keeping it here so good luck knows your address.',
    giftItem: { name: 'Green clover charm', note: 'Tiny stitched four-leaf luck thread.' },
    mongmangReaction: 'Mongmangi bows its head politely and gently pats the little green charm.',
    userTapChoices: [
      { choiceId: 'MMV-16-A', label: 'Place it by the lantern', reply: 'Dotolryeong wobbles happily, its knitted cap tilting in the breeze.' },
      { choiceId: 'MMV-16-B', label: 'Thank the forest keeper', reply: 'Dotolryeong blinks warmly and promises to watch over the study.' },
    ],
    fandomBridgeNote: 'Dotolryeong daytime visit with clover charm.',
  },
  'MMV-17': {
    friendNameKr: 'Dotolryeong',
    arrivalScene: 'Dotolryeong nudges a chestnut-brown yarn ball ahead of itself across the smooth wooden porch.',
    friendDialogue: 'Loose threads turn into something warm when you wind them slowly. Brought a fresh spool for you.',
    giftItem: { name: 'Chestnut yarn spool', note: 'Warm brown crochet yarn bundle.' },
    mongmangReaction: 'Mongmangi bats the yarn ball once, then catches it neatly between two paws.',
    userTapChoices: [
      { choiceId: 'MMV-17-A', label: 'Keep it in the shelf basket', reply: 'Dotolryeong hums a low woodland melody and settles beside the sunbeam.' },
      { choiceId: 'MMV-17-B', label: 'Share a sweet persimmon', reply: 'Dotolryeong enjoys the autumn sweetness and tips its knitted cap.' },
    ],
    fandomBridgeNote: 'Dotolryeong daytime visit with chestnut yarn.',
  },
  'MMV-18': {
    friendNameKr: 'Dotolryeong',
    arrivalScene: 'A cozy roasted-chestnut scent drifts in as Dotolryeong arrives with a miniature linen pouch.',
    friendDialogue: 'The woods smelled like roasted chestnuts this morning. Thought your study deserved a spoonful of that warmth.',
    giftItem: { name: 'Roasted chestnut pouch', note: 'Tiny pouch with warm autumn nut aroma.' },
    mongmangReaction: 'Mongmangi sniffs happily and curls its plush body close to the warm scent.',
    userTapChoices: [
      { choiceId: 'MMV-18-A', label: 'Set it near the tea tray', reply: 'Dotolryeong agrees that warm tea and chestnut aroma belong together.' },
      { choiceId: 'MMV-18-B', label: 'Listen to woodland stories', reply: 'Dotolryeong shares a quiet tale about acorns rolling downhill.' },
    ],
    fandomBridgeNote: 'Dotolryeong daytime visit with roasted chestnut pouch.',
  },
  'MMV-19': {
    friendNameKr: 'Dotolryeong',
    arrivalScene: 'Dotolryeong hops onto the sunlit mat and reveals a tiny pearlescent button shining in the light.',
    friendDialogue: 'Small shiny things are easy to walk past on busy days. I picked this one up for your shelf.',
    giftItem: { name: 'Tiny pearl button', note: 'Lustrous little button from the woodland lane.' },
    mongmangReaction: 'Mongmangi watches the soft sheen on the pearl button with wide, curious eyes.',
    userTapChoices: [
      { choiceId: 'MMV-19-A', label: 'Add it to the study shelf', reply: 'The little pearl button catches afternoon light like a tiny dewdrop.' },
      { choiceId: 'MMV-19-B', label: 'Pour warm yuja tea', reply: 'Dotolryeong warms up right beside the teacup in quiet delight.' },
    ],
    fandomBridgeNote: 'Dotolryeong daytime visit with pearl button.',
  },
  'MMV-20': {
    friendNameKr: 'Dotolryeong',
    arrivalScene: 'Dotolryeong glides up to the porch carrying a round acorn-tea coaster woven from soft felt.',
    friendDialogue: 'Acorn tea is earthy and steady. Set your cup down here whenever the day moves too fast.',
    giftItem: { name: 'Acorn felt coaster', note: 'Warm forest-toned felt tea coaster.' },
    mongmangReaction: 'Mongmangi rests one paw on the soft felt and gives a contented blink.',
    userTapChoices: [
      { choiceId: 'MMV-20-A', label: 'Use it for afternoon tea', reply: 'Dotolryeong bows its knitted cap and watches the tea steam drift upward.' },
      { choiceId: 'MMV-20-B', label: 'Keep it by the inkstone', reply: 'The earthy coaster makes the whole wooden desk feel grounded and warm.' },
    ],
    fandomBridgeNote: 'Dotolryeong daytime visit with acorn felt coaster.',
  },
};

const MOOD_BRIDGES_EN: Readonly<Record<string, MoodBridgeEn>> = {
  'MMB-01': {
    moodColorKr: 'Still',
    suggestedWordChips: ['stone wall', 'shade', 'quiet'],
    dayAck: 'A steady shade of pine ink wraps around today like a cool wooden veranda.',
    nightWhisper: 'Moving on soft paws tonight so your gentle rhythm stays unbroken.',
    morningHanjiScroll: 'Soft pine ink tinted the morning paper, leaving quiet footprints across the page.',
  },
  'MMB-02': {
    moodColorKr: 'Still',
    suggestedWordChips: ['still water', 'bamboo', 'porch'],
    dayAck: 'Today settles smoothly, like ink resting level inside a stone well.',
    nightWhisper: 'The night water is clear and unhurried; one small word is plenty.',
    morningHanjiScroll: "A cool green wash dried slowly overnight, keeping yesterday's steadiness right beside you.",
  },
  'MMB-03': {
    moodColorKr: 'Still',
    suggestedWordChips: ['tea steam', 'moss', 'breeze'],
    dayAck: 'No need to stir the water; letting the day breathe at its own pace is enough.',
    nightWhisper: "The paper lamp glows low while tonight's ink waits without hurry.",
    morningHanjiScroll: 'Like tea steam fading in morning sun, yesterday left a clean, airy margin on your hanji.',
  },
  'MMB-04': {
    moodColorKr: 'Still',
    suggestedWordChips: ['pine ink', 'courtyard', 'slow'],
    dayAck: 'Even an ordinary, unhurried hour carries its own quiet grace.',
    nightWhisper: 'Let the brush touch down lightly tonight and rest beside the moon.',
    morningHanjiScroll: "A pale pine-green border framed last night's dream, ready for a gentle new morning.",
  },
  'MMB-05': {
    moodColorKr: 'Still',
    suggestedWordChips: ['eaves', 'lantern', 'hush'],
    dayAck: "Your steady breath left a smooth green ring on today's hanji sheet.",
    nightWhisper: 'Everything in the study is tucked away; only quiet moonlight stays awake.',
    morningHanjiScroll: "Yesterday's hush folded neatly into this morning's card like fresh linen.",
  },
  'MMB-06': {
    moodColorKr: 'Cloudy',
    suggestedWordChips: ['mist', 'soft rain', 'blanket'],
    dayAck: 'Soft grey clouds belong in the sky too. You do not have to force sunshine today.',
    nightWhisper: 'Even under mist, the moon is still there. Leave just one word and rest.',
    morningHanjiScroll: 'Warm grey ink softened the corners of your morning hanji like a gentle fog lifting.',
  },
  'MMB-07': {
    moodColorKr: 'Cloudy',
    suggestedWordChips: ['drizzle', 'roof tile', 'pause'],
    dayAck: 'On hazy days, sitting quietly under the eaves is already doing enough.',
    nightWhisper: "Let tonight's ink carry the weight so your shoulders can stay light.",
    morningHanjiScroll: "The mist from yesterday thinned into pale silver light across this morning's paper.",
  },
  'MMB-08': {
    moodColorKr: 'Cloudy',
    suggestedWordChips: ['haze', 'warm cup', 'shelter'],
    dayAck: 'Mongmangi warmed the floor cushion for a slow, overcast afternoon.',
    nightWhisper: 'No bright words needed tonight; a whisper into the ink is welcome.',
    morningHanjiScroll: 'Soft charcoal ink dried into a cozy grey border, reminding you that slow days pass kindly.',
  },
  'MMB-09': {
    moodColorKr: 'Cloudy',
    suggestedWordChips: ['cloud', 'wool', 'rest'],
    dayAck: 'A dim sky makes the lantern inside the study look even warmer.',
    nightWhisper: 'Tuck the heavy hours under the blanket and let the night stay soft.',
    morningHanjiScroll: "Through yesterday's pale clouds, a small patch of clear morning sky opened on your scroll.",
  },
  'MMB-10': {
    moodColorKr: 'Cloudy',
    suggestedWordChips: ['pebble', 'fog', 'quiet'],
    dayAck: 'Soft mist on paper creates its own gentle shading. Stay just as you are.',
    nightWhisper: 'Mongmangi stays right beside your pillow while the night fog settles.',
    morningHanjiScroll: "Like morning air after drizzle, yesterday's mist left the paper fresh and clean.",
  },
  'MMB-11': {
    moodColorKr: 'Warm',
    suggestedWordChips: ['sunbeam', 'yuja tea', 'amber'],
    dayAck: 'Golden amber ink blooms across the desk like late afternoon sunlight.',
    nightWhisper: "Let today's small warmth linger beside the lantern as night arrives.",
    morningHanjiScroll: 'Where pale yuja-gold ink spread across the hanji, Mongmangi left a round warm seatprint for today.',
  },
  'MMB-12': {
    moodColorKr: 'Warm',
    suggestedWordChips: ['hearth', 'persimmon', 'kind'],
    dayAck: 'A gentle amber glow settled into the paper, warm as a cup held in both hands.',
    nightWhisper: "Keep that bright moment tucked inside tonight's single word.",
    morningHanjiScroll: "Yesterday's warmth steeped into the fibers of your morning card like steeped honey tea.",
  },
  'MMB-13': {
    moodColorKr: 'Warm',
    suggestedWordChips: ['apricot', 'porch sun', 'smile'],
    dayAck: 'Sunlight lingered on the wooden sill today, and the ink caught its golden edge.',
    nightWhisper: 'Set the day down softly; its gentle glow will still be waiting at dawn.',
    morningHanjiScroll: "Soft apricot light brushed across this morning's hanji, carrying yesterday's kindness forward.",
  },
  'MMB-14': {
    moodColorKr: 'Warm',
    suggestedWordChips: ['lantern', 'honey', 'cozy'],
    dayAck: 'A warm drop of ochre ink spreads slowly, turning the whole study cozy.',
    nightWhisper: 'Mongmangi curls up in the amber lantern glow to keep your word safe.',
    morningHanjiScroll: "Like sunlight through a paper screen, yesterday's glow stayed gentle into this morning.",
  },
  'MMB-15': {
    moodColorKr: 'Warm',
    suggestedWordChips: ['wool', 'ginger', 'glow'],
    dayAck: 'Something kind touched today, and the hanji remembered it in warm amber.',
    nightWhisper: "Carry just the softest part of today into tonight's quiet ink.",
    morningHanjiScroll: 'Warm golden shading met the dawn on your morning scroll, ready for a friendly day.',
  },
  'MMB-16': {
    moodColorKr: 'Tangled',
    suggestedWordChips: ['loose thread', 'deep breath', 'untie'],
    dayAck: 'Even a knotted skein loosens one loop at a time. You can set the yarn down here.',
    nightWhisper: 'Do not untangle everything tonight; leave one small word and let the rest wait.',
    morningHanjiScroll: "Yesterday's indigo lines settled overnight into an orderly, airy wash on your morning card.",
  },
  'MMB-17': {
    moodColorKr: 'Tangled',
    suggestedWordChips: ['crosswind', 'notebook', 'set down'],
    dayAck: 'Busy thoughts crowded the table today. Let the inkstone hold a little of the noise.',
    nightWhisper: 'One short word is enough to close the desk for tonight.',
    morningHanjiScroll: 'Deep slate ink dried clean along the edge, leaving wide open space for today.',
  },
  'MMB-18': {
    moodColorKr: 'Tangled',
    suggestedWordChips: ['slate', 'margin', 'later'],
    dayAck: 'Not every thread needs an answer before sundown. A pause counts as progress.',
    nightWhisper: 'The study door latches softly on busy hours; rest comes first tonight.',
    morningHanjiScroll: 'What felt crowded yesterday turned into a tidy indigo stroke on your morning scroll.',
  },
  'MMB-19': {
    moodColorKr: 'Tangled',
    suggestedWordChips: ['knot', 'window', 'air'],
    dayAck: 'Deep blue-grey ink absorbed the static of a full day without asking for explanations.',
    nightWhisper: 'Let your eyes rest on the dark night water while Mongmangi keeps watch.',
    morningHanjiScroll: 'Cool dusk-blue ink smoothed out overnight, greeting you with a quieter morning.',
  },
  'MMB-20': {
    moodColorKr: 'Tangled',
    suggestedWordChips: ['pause', 'stone', 'breath'],
    dayAck: 'When everything arrives at once, setting down one stone is already plenty.',
    nightWhisper: 'Leave the tangled strings on the desk; tonight belongs to quiet sleep.',
    morningHanjiScroll: "Fresh morning light crossed yesterday's slate wash, opening a clear new margin.",
  },
  'MMB-21': {
    moodColorKr: 'Flutter',
    suggestedWordChips: ['blossom', 'spark', 'breeze'],
    dayAck: 'A bright camellia-rose tint danced across the paper like a lively breeze.',
    nightWhisper: 'Let that bright spark settle into a gentle ember before sleep.',
    morningHanjiScroll: 'Soft rose ink tinted your morning hanji like petals catching the first sunlight.',
  },
  'MMB-22': {
    moodColorKr: 'Flutter',
    suggestedWordChips: ['petal', 'new page', 'light'],
    dayAck: 'Something small made your heart hop today, leaving a rosy smudge on the hanji.',
    nightWhisper: "Save that happy flutter inside tonight's word so morning remembers it too.",
    morningHanjiScroll: 'A bright berry-rose accent stayed crisp on your morning scroll, cheering on the new day.',
  },
  'MMB-23': {
    moodColorKr: 'Flutter',
    suggestedWordChips: ['wind chime', 'ribbon', 'bloom'],
    dayAck: 'Like a wind chime catching a sudden gust, today carried a bright little rhythm.',
    nightWhisper: 'Let the lively notes slow down into a soft bedtime lullaby.',
    morningHanjiScroll: "Yesterday's rosy tint bloomed gently along the border of this morning's card.",
  },
  'MMB-24': {
    moodColorKr: 'Flutter',
    suggestedWordChips: ['lantern spark', 'letter', 'smile'],
    dayAck: "Mongmangi's ears perked right up at that bright rose ink on the desk.",
    nightWhisper: 'Tuck that anticipation safely under the night paper until sunrise.',
    morningHanjiScroll: 'A lively camellia shade dried warm overnight, greeting your morning with a wink.',
  },
  'MMB-25': {
    moodColorKr: 'Flutter',
    suggestedWordChips: ['first light', 'cherry', 'hop'],
    dayAck: 'A cheerful blush of ink brightened the whole wooden study at once.',
    nightWhisper: 'Slow the beat down gently now; tomorrow will still be waiting.',
    morningHanjiScroll: 'Bright petal-pink ink faded into a soft dawn glow across your morning scroll.',
  },
};

const CARE_ROUTINES_EN: Readonly<Record<string, CareRoutineEn>> = {
  'MDR-01': {
    title: 'Crack a window for fresh air',
    prompt: 'Open the window a hand width and breathe in three cool breaths of outside air.',
    buttonLabel: 'Air refreshed',
    afterTapReaction: "Fresh breeze swept through the study, and Mongmangi's ears perked up.",
  },
  'MDR-02': {
    title: 'Sip warm water slowly',
    prompt: 'Take one unhurried sip of warm water and notice the gentle warmth down your throat.',
    buttonLabel: 'Took a sip',
    afterTapReaction: 'Mongmangi patted the teacup happily, glad you paused for water.',
  },
  'MDR-03': {
    title: 'Unclench your jaw',
    prompt: 'Let your teeth part slightly and allow your tongue to rest soft against the floor of your mouth.',
    buttonLabel: 'Jaw softened',
    afterTapReaction: 'A soft sigh escaped, and Mongmangi blinked with sleepy relief.',
  },
  'MDR-04': {
    title: 'Look at the far sky 10s',
    prompt: 'Lift your gaze from the screen and rest your eyes on the farthest cloud or roofline.',
    buttonLabel: 'Eyes rested',
    afterTapReaction: 'Looking far away gave both your eyes and the study a wider horizon.',
  },
  'MDR-05': {
    title: 'Drop your shoulders',
    prompt: 'Lift both shoulders up toward your ears once, then let them fall completely on an exhale.',
    buttonLabel: 'Shoulders dropped',
    afterTapReaction: 'Your shoulders settled down two inches, and Mongmangi curled closer.',
  },
  'MDR-06': {
    title: 'Warm palms over closed eyes',
    prompt: 'Rub your palms together ten times, then cup them lightly over your closed eyes.',
    buttonLabel: 'Eyes warmed',
    afterTapReaction: 'Gentle darkness and warmth made the afternoon feel soft again.',
  },
  'MDR-07': {
    title: 'Feel both feet on the floor',
    prompt: 'Press your heels and toes gently into the floor and notice the steady ground beneath you.',
    buttonLabel: 'Grounded',
    afterTapReaction: 'Mongmangi planted all four paws firmly on the wooden floorboards beside you.',
  },
  'MDR-08': {
    title: 'Roll both wrists 3 times',
    prompt: 'Draw three slow circles in each direction with both wrists to loosen busy hands.',
    buttonLabel: 'Wrists rolled',
    afterTapReaction: 'Your hands feel lighter now, ready to hold a warm cup or a brush.',
  },
  'MDR-09': {
    title: 'Smell warm tea steam first',
    prompt: 'Before your next sip, pause three seconds just to smell the rising warmth.',
    buttonLabel: 'Scent noticed',
    afterTapReaction: "A curling wisp of steam drifted past Mongmangi's nose and made it purr.",
  },
  'MDR-10': {
    title: 'Spot one wood grain nearby',
    prompt: 'Find one natural curve in a wooden desk, frame, or door and trace it with your eyes.',
    buttonLabel: 'Grain spotted',
    afterTapReaction: 'Slowing down to notice small textures makes the room feel friendlier.',
  },
  'MDR-11': {
    title: '30-sec ink ring breathing',
    prompt: 'Follow the pale ink ring for three slow cycles: four seconds in, six seconds out.',
    buttonLabel: 'Breath done',
    afterTapReaction: 'The ink ring settled smoothly, matching your steady rhythm.',
  },
  'MDR-12': {
    title: 'Shake out your fingertips',
    prompt: 'Give both hands a light, effortless shake as if flicking off stray droplets of water.',
    buttonLabel: 'Hands shook',
    afterTapReaction: 'Mongmangi flicked its brush tail right along with your fingertips.',
  },
  'MDR-13': {
    title: 'Stretch the side of your neck',
    prompt: 'Tilt one ear gently toward your shoulder for five slow seconds, then switch sides.',
    buttonLabel: 'Neck stretched',
    afterTapReaction: 'Mongmangi tilted its round head right alongside you with a cheerful blink.',
  },
  'MDR-14': {
    title: 'Recall one welcome moment',
    prompt: 'Picture one small, pleasant detail from today, no matter how ordinary it seemed.',
    buttonLabel: 'Moment kept',
    afterTapReaction: 'That small bright detail warmed the whole study like a paper lamp.',
  },
  'MDR-15': {
    title: 'Rest a hand in sunlight',
    prompt: 'Hold the back of your hand in a patch of window light for a few quiet seconds.',
    buttonLabel: 'Sunbeam felt',
    afterTapReaction: 'Mongmangi stretched its wooly back right into the same sunlit patch.',
  },
  'MDR-16': {
    title: 'Take a 2-min porch breather',
    prompt: 'Stand up, stretch your back, and step near a doorway or hallway for a change of air.',
    buttonLabel: 'Stretched out',
    afterTapReaction: 'Returning to your seat feels like opening a clean sheet of hanji.',
  },
};

const SNACK_PET_EN: Readonly<Record<string, SnackPetEn>> = {
  'MSR-01': {
    actionLabelKr: 'Persimmon',
    mongmangMotion: 'chew-happy',
    dialogue: 'Soft sweet dried persimmon melts right on the tongue. Thank you.',
    affectionNote: 'Sweet persimmon snack shared.',
  },
  'MSR-02': {
    actionLabelKr: 'Persimmon',
    mongmangMotion: 'ear-wiggle',
    dialogue: 'Mmm, chewy winter persimmon. Both ears wiggled at the first bite.',
    affectionNote: 'Persimmon joy.',
  },
  'MSR-03': {
    actionLabelKr: 'Persimmon',
    mongmangMotion: 'tail-swish',
    dialogue: 'Saved a tiny corner for later, then finished it anyway.',
    affectionNote: 'Warm snack moment.',
  },
  'MSR-04': {
    actionLabelKr: 'Persimmon',
    mongmangMotion: 'purr-smile',
    dialogue: 'Sweet persimmon tastes even better with afternoon sun on the floor.',
    affectionNote: 'Sunlit snack.',
  },
  'MSR-05': {
    actionLabelKr: 'Yakgwa',
    mongmangMotion: 'crunch-smile',
    dialogue: 'Honey-glazed yakgwa makes the whole desk smell like a holiday.',
    affectionNote: 'Honey yakgwa shared.',
  },
  'MSR-06': {
    actionLabelKr: 'Yakgwa',
    mongmangMotion: 'paw-pat',
    dialogue: 'Warm ginger and honey crumbs on my whiskers. Best afternoon treat.',
    affectionNote: 'Cozy yakgwa crunch.',
  },
  'MSR-07': {
    actionLabelKr: 'Yakgwa',
    mongmangMotion: 'happy-hop',
    dialogue: 'A flower-shaped yakgwa is almost too pretty to nibble, almost.',
    affectionNote: 'Festive studio treat.',
  },
  'MSR-08': {
    actionLabelKr: 'Yakgwa',
    mongmangMotion: 'tail-curl',
    dialogue: 'Sweet, nutty, and soft. Let us keep a spare one for visiting friends.',
    affectionNote: 'Shared sweetness.',
  },
  'MSR-09': {
    actionLabelKr: 'Yuja tea',
    mongmangMotion: 'steam-sniff',
    dialogue: 'Warm yuja tea steams softly, filling my wool ears with bright citrus.',
    affectionNote: 'Warm yuja tea shared.',
  },
  'MSR-10': {
    actionLabelKr: 'Yuja tea',
    mongmangMotion: 'cup-hug',
    dialogue: 'Holding a warm teacup makes cold fingertips thaw right away.',
    affectionNote: 'Cozy teacup pause.',
  },
  'MSR-11': {
    actionLabelKr: 'Yuja tea',
    mongmangMotion: 'slow-blink',
    dialogue: 'Golden yuja peel floating in the cup looks like tiny afternoon suns.',
    affectionNote: 'Bright citrus warmth.',
  },
  'MSR-12': {
    actionLabelKr: 'Yuja tea',
    mongmangMotion: 'purr-warm',
    dialogue: 'One slow sip of honey yuja tea settles the whole afternoon.',
    affectionNote: 'Steady tea break.',
  },
  'MSR-13': {
    actionLabelKr: 'Pet gently',
    mongmangMotion: 'purr-lean',
    dialogue: 'Your hand feels so warm against my wool coat. Stay a little longer.',
    affectionNote: 'Gentle pet.',
  },
  'MSR-14': {
    actionLabelKr: 'Pet gently',
    mongmangMotion: 'ear-tilt',
    dialogue: 'Right behind the round ears is the coziest spot in the whole study.',
    affectionNote: 'Woolly purr.',
  },
  'MSR-15': {
    actionLabelKr: 'Pet gently',
    mongmangMotion: 'tail-sway',
    dialogue: 'My brush tail swishes softly every time you stop by to say hello.',
    affectionNote: 'Friendly tail sway.',
  },
  'MSR-16': {
    actionLabelKr: 'Pet gently',
    mongmangMotion: 'blink-cozy',
    dialogue: 'No need to say anything. Sitting here together is already lovely.',
    affectionNote: 'Quiet companionship.',
  },
};

export function toEnWalkLetter(item: WalkLetterItem): WalkLetterItem {
  const tr = WALK_LETTERS_EN[item.id];
  if (tr) return { ...item, ...tr };
  return {
    ...item,
    title: 'Afternoon Walk by the Hanok Wall',
    location: 'Quiet lane outside the study',
    body: 'Mongmangi strolled slowly along the sunlit wall and brought back a pocket of fresh breeze.',
    sensoryCue: 'Warm sunlight and quiet stone',
    closingLine: 'Returned home to the wooden study before dusk.',
  };
}

export function toEnMungsilVisit(item: MungsilVisitItem): MungsilVisitItem {
  const tr = MUNGSIL_VISITS_EN[item.id];
  if (tr) return { ...item, ...tr };
  const name = FRIEND_NAME_EN[item.friendId];
  return {
    ...item,
    friendNameKr: name,
    arrivalScene: `${name} peeks warmly through the wooden study doorway.`,
    friendDialogue: 'Stopped by to share a quiet afternoon moment with you and Mongmangi.',
    giftItem: { name: 'Warm studio keepsake', note: `A tiny daytime gift from ${name}.` },
    mongmangReaction: `Mongmangi greets ${name} with a gentle blink and a warm cup of tea.`,
    userTapChoices: item.userTapChoices.map((c, idx) => ({
      choiceId: c.choiceId,
      label: idx === 0 ? 'Welcome into the study' : 'Share warm tea together',
      reply: `${name} smiles softly and settles in by the sunlit window.`,
    })),
    fandomBridgeNote: `${name} daytime study visit.`,
  };
}

export function toEnMoodBridge(item: MoodBridgeItem): MoodBridgeItem {
  const tr = MOOD_BRIDGES_EN[item.id];
  if (tr) return { ...item, ...tr };
  const label = MOOD_LABEL_EN[item.moodId];
  return {
    ...item,
    moodColorKr: label,
    suggestedWordChips: ['hanji', 'lantern', 'breeze'],
    dayAck: `Your ${label.toLowerCase()} ink shade rests gently on today's paper.`,
    nightWhisper: 'Leave one quiet word tonight and rest beside the paper lamp.',
    morningHanjiScroll: `Yesterday's ${label.toLowerCase()} ink lingered softly into this morning's card.`,
  };
}

export function toEnCareRoutine(item: DaytimeCareRoutineItem): DaytimeCareRoutineItem {
  const tr = CARE_ROUTINES_EN[item.id];
  if (tr) return { ...item, ...tr };
  return {
    ...item,
    title: 'Take one slow breath',
    prompt: 'Pause for a gentle moment and let your shoulders settle.',
    buttonLabel: 'Done',
    afterTapReaction: 'Mongmangi blinks warmly beside the sunlit window.',
  };
}

export function toEnSnackOrPet(item: SnackAndPetReactionItem): SnackAndPetReactionItem {
  const tr = SNACK_PET_EN[item.id];
  if (tr) return { ...item, ...tr };
  return {
    ...item,
    actionLabelKr: ACTION_LABEL_EN[item.actionType],
    mongmangMotion: 'purr-smile',
    dialogue: 'Warm and cozy. Thank you for stopping by the study.',
    affectionNote: 'Gentle studio moment.',
  };
}
