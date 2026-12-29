// The days of the people you know. Places are tile coordinates on the finished maps; 'B' is where the story keeps them.
import { add, spot, bench, Spot, Plan } from './schedule';

const X = 'xaravgi', P = 'panorama', A = 'avenue';
const w = (id: string, plan: Plan, o: any = {}) => add({ id, plan, ...o });

// ---- the square
w('kioskman', [[0, null], [6, 'B'], [22, null]], { why: 'behind the kiosk counter' });
w('kormazPres', [[0, spot('clubhouse', 6, 5, 'holding court at the clubhouse')], [3, null], [10, 'B'], [14, spot('clubhouse', 6, 5, 'counting money at the clubhouse')], [18, 'B'], [23, spot('clubhouse', 6, 5, 'holding court at the clubhouse')]], { why: 'watching the square', act: 'chat', off: ['You found the clubhouse. Good. Now find the door again, on your way out.', 'Business hours are on the square. In here I only drink.'] });
w('kormazGuy', [[0, spot('clubhouse', 9, 6, 'losing at pool')], [2, null], [10, 'B'], [15, spot('kormazSt', 5, 8, 'polishing his bike', { w: 1 })], [18, 'B'], [22, spot('clubhouse', 9, 6, 'losing at pool')]], { why: 'standing guard on the square', off: ['Off duty. If somebody asks, you didn\'t see me lose this game.', 'The bike needs love. People too, but mostly the bike.'] });
w('prospect', [[0, null], [8, 'B'], [13, spot('kormazSt', 7, 11, 'washing eleven motorbikes')], [16, 'B'], [20, spot('clubhouse', 2, 6, 'carrying crates at the clubhouse', { w: 1 })]], { why: 'running errands on the square', off: ['They said the prospect year is "character building". I have washed eleven bikes today. My character is soaked.', 'Two crates, three crates... don\'t talk to me, I\'ll lose count and start again.'] });
w('kid1', [[0, null], [9, 'B'], [14, null], [16, 'B'], [20, null]], { speed: 3, why: 'playing' });
w('kid2', [[0, null], [9, 'B'], [14, null], [16, 'B'], [20, null]], { speed: 2.8, why: 'playing' });
w('mom', [[0, null], [9, 'B'], [14, null], [16, 'B'], [20, null]], { why: 'watching the kids' });
w('punk', [[0, spot(X, 26, 14, 'kicking a can around', { w: 2 })], [3, null], [12, 'B'], [20, bench(X, 5, 'taking up a whole bench')]], { why: 'guarding "his" playground' });
w('bino', [[0, spot('clubhouse', 11, 5, 'pitching a business plan at the bar')], [2, null], [11, 'B'], [15, bench(X, 1, 'having a very important phone call')], [18, 'B'], [22, spot('cafe', 5, 4, 'planning something at the coffeeshop')]], { why: 'planning something with Zeke', act: 'chat', off: ['Big plans, my friend. I can\'t tell you. ...Fine, I\'ll tell you: it\'s a boat.', 'Not here. The walls have ears, and the ears have cousins.'] });
w('nek', [[0, spot('clubhouse', 12, 5, 'laughing at nothing at the bar')], [2, null], [11, 'B'], [15, spot(X, 26, 21, 'setting fire to a leaf')], [18, 'B'], [22, spot('cafe', 6, 4, 'laughing in the coffeeshop')]], { why: 'laughing at Beans\' plan', off: ['Hehehe. Nothing. HEHEHE. No, nothing, really.', 'You got a lighter? I had four. They took them all.'] });
w('morello', [[0, spot('netcafe', 9, 7, 'staring at a screen in the back')], [4, null], [10, 'B'], [14, spot('kormazSt', 20, 11, 'revving his CBR at nobody')], [17, 'B'], [21, spot('netcafe', 9, 7, 'staring at a screen in the back')]], { why: 'leaning on a wall by Byte Me', off: ['I\'m not working now. That\'s good news for you.', 'The CBR needed air. So did I. Go away, you\'re using it.'] });
w('goon', [[0, null], [8, 'B'], [16, spot('gyros', 7, 4, 'on his third brisket sandwich')], [18, 'B'], [23, null]], { why: 'on the door of the restaurant' });
w('tagger', [[0, 'B'], [2, spot(A, 12, 17, 'spraying a wall on Grand Avenue')], [5, null], [15, 'B']], { why: 'admiring his own graffiti' });
w('shopper', [[0, null], [8, 'B'], [12, spot('market', 5, 6, 'squeezing tomatoes in the market', { w: 1 })], [15, null], [17, spot(X, 24, 29, 'gossiping', { w: 2, act: 'chat' })], [21, null]], { why: 'shopping' });
w('oldman', [[0, null], [7, bench(X, 2, 'reading yesterday\'s paper')], [12, null], [16, 'B'], [19, bench(X, 0, 'complaining about the weather')], [21, null]], { speed: 1.3, why: 'waiting for a backgammon partner', off: ['The news is the same as yesterday. That\'s why I read yesterday\'s. It\'s cheaper.', 'This bench and I are the same age. The bench got renovated.'] });
w('guy1', [[0, null], [7, 'B'], [9, null], [17, 'B'], [22, null]], { why: 'letting the dog out. He has no dog' });
w('tamaloo', [[0, null], [10, 'B'], [14, bench(X, 4, 'doing nothing, professionally', { act: 'smoke' })], [19, 'B'], [23, null]], { why: 'outside his door' });
// ---- inside
w('babis', [[0, 'B'], [4, null], [12, 'B'], [16, spot(X, 14, 32, 'on the corner, "waiting for a friend"')], [19, 'B']], { why: 'dealing between the PCs' });
w('fotis', [[0, 'B'], [5, null], [11, 'B']], { why: 'in a ranked match' });
w('giorgio', [[0, 'B'], [3, null], [10, 'B'], [14, spot('cafe', 7, 4, 'having a double espresso, nervously')], [16, 'B']], { why: 'in the back of Byte Me', off: ['Not here! ...Everything is fine. I\'m having a coffee. People have coffee.', 'Did somebody follow you? No? Then why are you sweating? Oh. That\'s me.'] });
w('mkcashier', [[0, null], [7, 'B'], [22, null]], { why: 'at the till' });
w('cook', [[0, 'B'], [2, null], [10, 'B']], { why: 'at the grill' });
w('gioni', [[0, 'B'], [2, null], [11, 'B'], [18, spot(X, 21, 24, 'taking his evening walk', { act: 'chat' })], [20, 'B']], { speed: 1.5, why: 'at his table at the back', off: ['I\'m walking. When I walk, I don\'t do business. When I stop walking... pray I keep walking.', 'Five years I walked in a circle in a yard. This is a much better circle.'] });
w('chelo', [[0, 'B'], [2, null], [11, 'B'], [18, spot(X, 22, 25, 'one step behind the boss', { act: 'chat' })], [20, 'B']], { speed: 1.5, why: 'next to Johnny', off: ['The boss is walking. I\'m walking. You\'re leaving.', 'Smile, my friend. You\'re on the boss\'s square.'] });
w('waiter', [[0, 'B'], [1, null], [11, 'B']], { why: 'serving tables' });
w('barista', [[0, null], [7, 'B'], [22, null]], { why: 'behind the coffee machine' });
w('regular', [[0, null], [8, 'B'], [13, bench(X, 0, 'digesting')], [16, 'B'], [23, null]], { why: 'on his usual chair' });
w('gamblerT', [[0, 'B'], [3, null], [14, 'B']], { why: 'betting on anything' });
// ---- Panorama
w('pStoner1', [[0, 'B'], [4, null], [12, bench(P, 3, 'looking at a tree', { act: 'smoke' })], [17, 'B']], { act: 'smoke', why: 'in the smoking corner' });
w('pStoner2', [[0, 'B'], [4, null], [13, 'B'], [16, bench(P, 4, 'forgetting why he sat down', { act: 'smoke' })], [20, 'B']], { act: 'smoke', why: 'in the smoking corner' });
w('guitar', [[0, 'B'], [1, null], [11, spot('kritisSt', 16, 7, 'busking on Creek St')], [16, 'B']], { why: 'playing the same three chords' });
w('pigeonLady', [[0, null], [7, 'B'], [13, bench(P, 5, 'having lunch with forty pigeons')], [16, 'B'], [20, null]], { speed: 1.4, why: 'feeding the pigeons' });
w('pDealer', [[0, 'B'], [5, null], [13, 'B']], { why: 'at his post' });
w('pGambler', [[0, 'B'], [2, null], [14, 'B']], { why: 'shuffling cards' });
w('jogger', [[0, null], [7, 'B'], [11, bench(P, 2, 'recovering from the third lap')], [14, null], [18, 'B'], [22, null]], { speed: 3.6, why: 'jogging and coughing' });
w('seller', [[0, null], [9, 'B'], [22, null]], { why: 'at his stall' });
w('lakis', [[0, 'B'], [6, null], [15, 'B']], { why: 'under his tree' });
w('giorgaras', [[0, null], [7, 'B'], [23, null]], { why: 'watching the gate' });
w('ferip', [[0, null], [7, 'B'], [23, null]], { why: 'watching Big Gus watch the gate' });
// ---- Kormaz St, Petar's street, the avenue
w('kormazVP', [[0, spot('clubhouse', 11, 6, 'arm-wrestling at the bar')], [3, null], [11, 'B'], [21, spot('clubhouse', 11, 6, 'arm-wrestling at the bar')]], { why: 'outside the clubhouse', off: ['Left arm only. The right one is undefeated and bored.'] });
w('clubBiker', [[0, 'B'], [4, null], [13, 'B']], { why: 'keeping non-members out' });
w('bartender', [[0, 'B'], [5, null], [12, 'B']], { why: 'behind the bar' });
w('kyria', [[0, null], [7, 'B'], [12, null], [17, bench('petarSt', 0, 'inspecting everybody who walks past')], [21, null]], { speed: 1.4, why: 'sweeping the sidewalk again' });
w('petarMom', [[0, 'B'], [10, spot('market', 5, 8, 'arguing about the price of cheese')], [12, 'B']], { why: 'cooking', off: ['Nine dollars for cheese! NINE! I\'m calling the police. I\'m calling the CHEESE police!', 'You\'re too thin. Come home, eat. Bring the thin one too.'] });
w('stavros', [[0, null], [8, 'B'], [20, spot(A, 14, 8, 'having a moonshine after work')], [23, null]], { why: 'under a car at Duke Auto', off: ['The garage is closed. My eyes are closed. Whatever you have, bring it tomorrow. After eight.', 'One moonshine for the back, one for the knees, and one because the first two were lonely.'] });
w('mechanic', [[0, null], [8, 'B'], [19, null]], { why: 'hitting something with a hammer' });
w('lefteris', [[0, 'B'], [4, null], [12, spot(A, 30, 21, 'telling Duke how to tune an engine')], [16, 'B']], { why: 'looking for somebody to race', off: ['He says the carburetor is fine. The carburetor is NOT fine. I can hear it crying.'] });
w('kostas', [[0, null], [9, 'B'], [22, null]], { why: 'at his corner' });
w('attendant', [[0, 'B'], [2, null], [6, 'B']], { why: 'at the pumps' });
w('curator', [[0, null], [9, 'B'], [17, bench(P, 1, 'talking to a statue')], [20, null]], { speed: 1.6, why: 'outside the museum', off: ['Shh. He is two hundred years old and he is a very good listener.'] });
w('avOld', [[0, null], [8, 'B'], [13, null], [17, 'B'], [20, null]], { speed: 1.3, why: 'out for a walk' });
w('avKid', [[0, null], [9, 'B'], [20, null]], { speed: 2.8, why: 'counting buses' });
// ---- The Map, Kritis St, Paliatzi 43
w('badluck', [[0, 'B'], [2, null], [8, spot('kritisSt', 5, 7, 'philosophising at the corner')], [11, 'B']], { speed: 1.4, why: 'behind the bar of The Map', off: ['Thoreau lived in a cabin for free. I asked about a cabin. Two thousand a month, plus utilities.'] });
w('andreas', [[0, 'B'], [2, null], [12, 'B']], { why: 'serving tables at The Map' });
w('giwrgos', [[0, 'B'], [2, null], [12, 'B']], { why: 'dropping glasses at The Map' });
w('mapDizzy', [[0, 'B'], [3, null], [18, 'B']], { why: 'at his table' });
w('frank', [[0, 'B'], [2, null], [11, 'B'], [15, spot(P, 20, 20, 'walking Paris. Or the other way round')], [18, 'B']], { why: 'selling "vitamins"', off: ['Not in the park! The dog is on vacation. He gets jealous when I work.'] });
w('paris', [[0, 'B'], [2, null], [11, 'B'], [15, spot(P, 21, 20, 'biting a pine cone', { w: 2 })], [18, 'B']], { speed: 2.6, why: 'biting something' });
w('kritisGran', [[0, null], [7, 'B'], [13, null], [17, bench('kritisSt', 0, 'watching the street')], [21, null]], { speed: 1.3, why: 'watering the sidewalk' });
w('drlove', [[0, spot('themap', 9, 5, 'freestyling at The Map')], [3, null], [12, 'B'], [17, spot(X, 25, 12, 'rapping at a vending machine', { act: 'chat' })], [20, 'B'], [22, spot('themap', 9, 5, 'freestyling at The Map', { act: 'chat' })]], { why: 'shouting at Palisade 43', off: ['STEEEEEEL! ...I was going to say something after that. It\'s gone. It was beautiful.', 'This vending machine has better flow than half the scene. Listen. LISTEN. Hmmmmm.'] });
const seven: Spot[] = [bench(P, 0, 'seven minutes away', { act: 'smoke' }), spot('kritisSt', 15, 11, 'seven minutes away'), bench(X, 4, 'seven minutes away', { act: 'smoke' }), spot(A, 24, 17, 'seven minutes away')];
// Nile and Syrup live at the Big House, and that's a door you can walk through: at home means there
w('soroupisH', [[0, 'B'], [4, spot('casagrande', 5, 7, 'at home at the Big House, asleep standing up', { act: 'smoke' })], [14, seven[0]], [17, seven[1]], [19, seven[2]], [22, seven[3]]], { speed: 1.4, act: 'smoke', why: 'on the sofa at Big House', off: ['I\'m on my way! ...To where? Good question. Seven minutes.', 'Tell them I\'m around the corner. It\'s true. Everything is around some corner.'] });
w('nitsiokan', [[0, 'B'], [6, spot('casagrande', 8, 6, 'at home at the Big House, half awake, headphones on')], [14, 'B'], [18, bench('paliatzi', 1, 'listening to the street for samples')], [20, 'B']], { why: 'making a beat', off: ['Shh. Hear that? The garbage truck. B flat. I\'m using it.'] });
