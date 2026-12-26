// Marmito's place: the stash, the bong, the plants. Kali Zoap = 90 seconds of colours and superpowers (see Game.smokeZoap).
import { SCRIPTS } from './story';
import type { Game } from './game';
import { sfx } from './sfx';

const day = (g: Game) => Math.floor(g.save.time / 1440);
const have = (g: Game) => g.save.bag.kalizoap || 0;

Object.assign(SCRIPTS, {
  async obj_stash(g: Game) {
    const first = !g.flag('zoapStash');
    if (first) {
      g.set('zoapStash'); g.set('zoapDay', day(g));
      g.save.bag.kalizoap = have(g) + 3; sfx.play('coin');
      await g.say('(Your stash jar. Hand-written label: "CALI ZOAP - DO NOT TOUCH - THIS MEANS YOU PETE". Three fat nugs left.)');
      g.ui.toast('+3 CALI ZOAP');
      await g.say('(Smoke one at the bong, or from your INVENTORY anywhere. Comes back a nug a day, somehow. Probably Pete.)');
      return;
    }
    if (g.flag('zoapDay') !== day(g) && have(g) < 5) {
      g.set('zoapDay', day(g)); g.save.bag.kalizoap = have(g) + 1; sfx.play('coin');
      await g.say('(One fresh nug in the jar. You don\'t ask how. You never ask how.)'); g.ui.toast('+1 CALI ZOAP'); return;
    }
    await g.say(have(g) >= 5 ? '(You\'re carrying plenty. The jar respects that.)' : '(Empty, apart from the smell. Check again tomorrow.)');
  },
  async obj_bong(g: Game) {
    if (!have(g)) { await g.say(g.flag('zoapStash') ? '(The bong is clean. That has never happened before. You need some Cali Zoap: the jar by the TV, or the guy in Skyline Park.)' : '(Your bong, "Big Bertha". Empty. The stash jar is next to the TV.)'); return; }
    const i = await g.ui.ask(`Pack a bowl of Cali Zoap? (You have ${have(g)}.)`, ['SMOKE', 'NOT NOW'], undefined, 1);
    if (i !== 0) return;
    if (await g.smokeZoap(true)) g.save.bag.kalizoap--;
  },
  async obj_weed(g: Game) {
    const lines = ['(Your plants: Cali Zoap, week seven. You talk to them every morning. They\'re better listeners than most people.)',
      '(Under the pink light they look like they\'re at a party you weren\'t invited to.)',
      '(Not ready yet. Patience. You read that in a forum, between two fights about pH.)'];
    await g.say(lines[Math.floor(Math.random() * lines.length)]);
  },
  async obj_lavalamp(g: Game) { await g.say('(The lava lamp. You have watched it for four hours straight on at least three occasions.)'); },
  async obj_beanbag(g: Game) { await g.say('(The beanbag remembers the shape of your body better than anyone you have dated.)'); },
  async obj_pizza(g: Game) { await g.say('(Pizza boxes from Tuesday. And from last month. It\'s a sculpture now.)'); },
  async obj_ctable(g: Game) { await g.say('(Grinder, papers, lighter, three remotes and none of them work for the TV.)'); },
  async panDealerShop(g: Game) {
    const i = await g.ui.ask('Psst. Since you\'re still standing... Cali Zoap. 15 a nug. Best in Skyline Park.', ['BUY ONE ($15)', 'NO THANKS'], 'Dealer', 1);
    if (i !== 0) return;
    if (g.save.money < 15) { await g.say('No money, no colors. Come back richer.', 'Dealer'); return; }
    g.addMoney(-15); g.save.bag.kalizoap = have(g) + 1; g.ui.toast('+1 CALI ZOAP');
    await g.say('Pleasure. You didn\'t get it from me. You got it from... the oregano guy.', 'Dealer');
  },
});
