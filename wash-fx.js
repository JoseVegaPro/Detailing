/* Wash effects: grime, foam, water and shine drawn over a 1920×1080 car photo. */
(() => {
  const WIDTH = 1920, HEIGHT = 1080, SCALE = 2 / 3;
  // The washable area in each photo, traced by hand in photo pixels.
  const areas = {
    '01-front-three-quarter': 'M233 782 L244 771 L240 644 Q244 600 302 516 Q313 440 407 422 Q473 407 607 400 Q575 382 618 360 Q691 324 651 393 L665 389 C764 298 807 255 862 236 C920 207 1207 200 1309 222 Q1425 233 1538 367 Q1571 393 1618 411 C1705 451 1698 698 1647 767 Q1633 782 1575 767 L1349 822 Q1305 887 1225 876 L1105 847 Q255 818 233 782Z',
    '02-wheel-detail': 'M1011 160 C1171 160 1291 276 1345 440 C1367 516 1378 633 1385 778 C1375 876 1218 942 1051 942 C862 942 687 811 662 604 C636 389 778 164 1011 160Z',
    '04-rear-three-quarter': 'M225 647 C225 596 233 564 258 527 Q273 455 320 440 L393 418 Q371 415 375 385 Q389 364 444 364 L447 396 L436 415 L462 415 Q564 269 622 247 C713 196 1040 200 1222 247 Q1302 262 1476 393 Q1549 418 1593 447 L1622 491 Q1665 505 1669 636 L1665 662 L1673 745 L1651 764 L1585 775 Q1564 825 1516 825 L1418 825 L1367 796 L869 800 Q847 876 775 876 L676 876 Q633 873 611 829 L593 767 L364 742 Q356 775 327 775 L280 771 Q229 764 225 647Z',
    '05-overhead': 'M248 410 270 340 300 305 490 210 560 172 640 154 760 170 850 205 980 183 1080 205 1250 288 1400 375 1560 465 1635 530 1665 610 1660 690 1620 770 1560 830 1440 905 1395 914 1220 897 1150 912 1050 885 990 820 955 795 520 612 440 620 370 590 315 525 255 495Z',
    '09-front-seats': 'M150 520 270 130 520 130 740 530 850 1060 150 1060ZM960 480 1040 140 1200 150 1290 430 1410 760 1130 940Z',
    '08-dashboard:floor': 'M690 800 740 775 960 772 1000 830 1030 930 900 928 770 942 640 990 635 890ZM1270 700 1500 730 1560 790 1540 838 1330 862Z',
    '08-dashboard:trim': 'M470 392 620 352 770 330 1000 322 1240 322 1480 345 1650 392 1640 415 1300 412 1030 412 900 375 780 350 660 375 560 440 430 460ZM1010 560 1250 545 1620 505 1640 440 1720 440 1740 520 1900 570 1900 760 1780 740 1500 650 1480 580 1230 620 1010 640ZM20 860 190 690 340 590 370 470 420 480 450 610 540 690 540 800 440 1000 380 1060 40 1060Z',
    '10-rear-seats': 'M10 340 100 335 200 480 275 600 275 760 260 960 255 1070 10 1070ZM335 800 390 755 470 835 690 755 830 655 910 675 1090 900 840 985 500 1075 340 1075ZM200 325 300 292 830 242 900 420 975 640 880 640 640 730 500 625 390 620 290 460Z',
    '03-left-profile': 'M175 604 L273 560 L367 487 Q404 465 651 447 L876 335 L891 324 C945 295 1102 305 1255 335 L1273 349 Q1571 415 1698 476 L1716 505 Q1753 527 1742 604 L1749 655 L1735 684 Q1705 702 1538 720 L1505 724 Q1465 771 1400 771 Q1324 771 1276 716 L625 720 Q585 771 502 771 Q433 771 378 727 L182 713 L175 698 L182 691Z',
    '06-front': 'M393 575 Q396 476 422 462 L487 415 L487 404 Q407 415 415 371 Q422 345 502 338 Q516 342 509 378 L524 404 L545 400 Q633 222 673 211 C778 175 1142 175 1247 211 Q1287 222 1375 400 L1396 404 L1411 378 Q1404 342 1418 338 Q1498 342 1505 371 Q1513 411 1433 404 L1433 415 L1498 458 Q1527 480 1527 575 L1527 782 Q1527 895 1509 902 L1367 902 L1349 869 L571 869 L553 902 L411 902 Q393 891 393 782Z',
    '07-rear': 'M393 593 Q393 444 451 415 Q415 367 458 356 Q531 335 535 364 L527 385 L564 371 C618 331 618 218 669 204 C745 175 1175 175 1251 204 C1302 218 1302 331 1356 371 L1393 385 L1385 364 Q1389 335 1462 356 Q1505 367 1469 415 Q1527 444 1527 593 L1527 840 Q1527 916 1509 920 L1345 920 L1331 847 L589 847 L575 920 L411 920 Q393 916 393 840Z'
  };
  const make = (w = WIDTH * SCALE, h = HEIGHT * SCALE) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  };
  // Turn straight-sided outlines into smooth ones by curving through each side's midpoint.
  const rounded = outline => outline.includes('C') ? outline : outline.split('Z').filter(Boolean).map(shape => {
    const n = shape.match(/\d+/g).map(Number), points = [];
    for (let i = 0; i < n.length; i += 2) points.push([n[i], n[i + 1]]);
    const middle = i => {
      const [a, b] = [points[i % points.length], points[(i + 1) % points.length]];
      return `${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`;
    };
    return `M${middle(points.length - 1)}` + points.map((p, i) => `Q${p[0]} ${p[1]} ${middle(i)}`).join('') + 'Z';
  }).join('');
  const inPhoto = canvas => {
    const context = canvas.getContext('2d');
    context.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    return context;
  };
  // The same marks land in the same places every time.
  const seeded = seed => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const between = (a, b, random = Math.random) => a + (b - a) * random();
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => value * value * (3 - 2 * value);

  const foamPuffs = [1, 2, 3].map(seed => {
    const random = seeded(seed), puff = make(180, 180), c = puff.getContext('2d');
    for (let i = 0; i < 70; i++) {
      const angle = random() * 7, reach = Math.sqrt(random()) * 62, r = between(7, 26, random);
      const x = 90 + Math.cos(angle) * reach, y = 90 + Math.sin(angle) * reach;
      const shade = c.createRadialGradient(x - r * .3, y - r * .4, 0, x, y, r);
      shade.addColorStop(0, 'rgba(255,255,255,.95)');
      shade.addColorStop(.65, 'rgba(244,248,252,.75)');
      shade.addColorStop(.9, 'rgba(196,208,222,.4)');
      shade.addColorStop(1, 'rgba(196,208,222,0)');
      c.fillStyle = shade;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
    return puff;
  });

  window.WashFx = class {
    constructor() {
      this.canvas = make();
      this.canvas.className = 'wash-fx';
      this.canvas.setAttribute('aria-hidden', 'true');
      this.c = inPhoto(this.canvas);
      for (const name of ['mask', 'lather', 'grime', 'foam', 'temp', 'light']) {
        this[name] = make();
        this[name + 'C'] = inPhoto(this[name]);
      }
      this.drops = [];
      this.playing = false;
    }
    wipeClean(context) {
      context.save();
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, this.canvas.width, this.canvas.height);
      context.restore();
    }
    setPhoto(photo) {
      if (this.photo === photo) return;
      this.photo = photo;
      const path = new Path2D(rounded(areas[photo] || 'M0 0 1920 0 1920 1080 0 1080Z'));
      // Spray positions are sampled at low resolution.
      const small = make(320, 180), c = small.getContext('2d');
      c.scale(1 / 6, 1 / 6);
      c.fill(path);
      this.wipeClean(this.maskC);
      // Enlarging a smaller copy softens the edge. Close-fitting outlines need less of it.
      const fitted = areas[photo]?.includes('C'), soft = fitted ? make(480, 270) : small;
      if (fitted) {
        const s = soft.getContext('2d');
        s.scale(1 / 4, 1 / 4);
        s.fill(path);
      }
      this.maskC.imageSmoothingQuality = 'high';
      this.maskC.drawImage(soft, 0, 0, WIDTH, HEIGHT);
      const pixels = c.getImageData(0, 0, 320, 180).data;
      this.inside = [];
      for (let y = 0; y < 180; y += 3) for (let x = 0; x < 320; x += 3) {
        if (pixels[(y * 320 + x) * 4 + 3] > 200) this.inside.push([x * 6, y * 6]);
      }
      // Thick foam bulges a little past the bodywork instead of stopping at a cut line.
      const edge = make(480, 270), e = edge.getContext('2d');
      e.scale(1 / 4, 1 / 4);
      e.fill(path);
      const random = seeded(5), solid = (x, y) => pixels[(y * 320 + x) * 4 + 3] > 128;
      for (let y = 1; y < 179; y++) for (let x = 1; x < 319; x++) {
        if (!solid(x, y) || solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1)) continue;
        e.beginPath();
        e.arc(x * 6 + between(0, 6, random), y * 6 + between(0, 6, random), between(4, 12, random), 0, 7);
        e.fill();
      }
      this.wipeClean(this.latherC);
      this.latherC.imageSmoothingQuality = 'high';
      this.latherC.drawImage(edge, 0, 0, WIDTH, HEIGHT);
      const xs = this.inside.map(p => p[0]), ys = this.inside.map(p => p[1]);
      this.box = {left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys)};
    }
    // Show what is on the car: any of dust, brake, iron, film, rings, beads, smudges, crumbs.
    show(photo, marks = []) {
      this.stop();
      this.setPhoto(photo);
      this.wipeClean(this.foamC);
      this.wipeClean(this.grimeC);
      for (const mark of marks) this.soil(mark);
      this.grimeC.globalCompositeOperation = 'destination-in';
      this.grimeC.drawImage(this.mask, 0, 0, WIDTH, HEIGHT);
      this.grimeC.globalCompositeOperation = 'source-over';
      this.draw();
    }
    soil(mark) {
      const c = this.grimeC, random = seeded(mark.length * 97), {top, bottom} = this.box;
      const spot = () => this.inside[Math.floor(random() * this.inside.length)].map(v => v + between(-9, 9, random));
      const blot = (color, count, small, large) => {
        for (let i = 0; i < count; i++) {
          const [x, y] = spot(), r = between(small, large, random);
          const shade = c.createRadialGradient(x, y, 0, x, y, r);
          shade.addColorStop(0, `rgba(${color},.2)`);
          shade.addColorStop(1, `rgba(${color},0)`);
          c.fillStyle = shade;
          c.fillRect(x - r, y - r, r * 2, r * 2);
        }
      };
      const specks = (color, count, small, large) => {
        c.fillStyle = color;
        for (let i = 0; i < count; i++) {
          const [x, y] = spot();
          c.beginPath();
          c.arc(x, y, between(small, large, random), 0, 7);
          c.fill();
        }
      };
      if (mark === 'dust' || mark === 'brake') {
        const shade = c.createLinearGradient(0, top, 0, bottom);
        const tone = mark === 'dust' ? '122,98,68' : '96,66,42';
        shade.addColorStop(0, `rgba(${tone},.14)`);
        shade.addColorStop(1, `rgba(${tone},.4)`);
        c.fillStyle = shade;
        c.fillRect(0, 0, WIDTH, HEIGHT);
        blot('84,62,38', 150, 40, 130);
        specks('rgba(70,52,34,.4)', 700, 1, 3.2);
      } else if (mark === 'film') {
        const shade = c.createLinearGradient(0, top + (bottom - top) * .45, 0, bottom);
        shade.addColorStop(0, 'rgba(58,44,30,0)');
        shade.addColorStop(1, 'rgba(48,36,24,.9)');
        c.fillStyle = shade;
        c.fillRect(0, 0, WIDTH, HEIGHT);
        blot('40,30,20', 90, 30, 100);
      } else if (mark === 'iron') {
        specks('rgba(196,84,20,.28)', 170, 5, 9);
        specks('rgba(233,120,38,.95)', 230, 1.6, 4);
      } else if (mark === 'smudges') {
        // Wiped-hand smears: three or four soft fingers side by side.
        c.lineCap = 'round';
        for (let i = 0; i < 34; i++) {
          const [x, y] = spot(), turn = between(-.9, .9, random), length = between(26, 70, random);
          c.save();
          c.translate(x, y);
          c.rotate(turn);
          for (let finger = 0; finger < 4; finger++) {
            const top = -length / 2 + Math.abs(finger - 1.4) * 9, shade = c.createLinearGradient(0, top, 0, top + length);
            shade.addColorStop(0, 'rgba(255,238,214,.34)');
            shade.addColorStop(1, 'rgba(255,238,214,0)');
            c.strokeStyle = shade;
            c.lineWidth = 11;
            c.beginPath();
            c.moveTo(finger * 15, top);
            c.lineTo(finger * 15 + 5, top + length);
            c.stroke();
          }
          c.restore();
        }
        blot('240,222,196', 60, 24, 70);
      } else if (mark === 'crumbs') {
        blot('190,165,130', 40, 30, 80);
        specks('rgba(214,190,152,.8)', 420, .8, 2.8);
      } else if (mark === 'rings') {
        for (let i = 0; i < 130; i++) {
          const [x, y] = spot(), r = between(6, 19, random);
          for (const [color, width, grow] of [['rgba(80,88,108,.3)', 3.5, 1.5], ['rgba(255,255,255,.62)', 2, 0]]) {
            c.strokeStyle = color;
            c.lineWidth = width;
            c.beginPath();
            c.ellipse(x, y, r + grow, (r + grow) * .72, 0, 0, 7);
            c.stroke();
          }
        }
      } else if (mark === 'beads') {
        for (let i = 0; i < 900; i++) {
          const [x, y] = spot(), r = between(2, 8, random);
          c.fillStyle = 'rgba(40,52,76,.38)';
          c.beginPath();
          c.arc(x, y + 1, r, 0, 7);
          c.fill();
          c.fillStyle = 'rgba(255,255,255,.85)';
          c.beginPath();
          c.arc(x - r * .3, y - r * .35, r * .36, 0, 7);
          c.fill();
        }
      }
    }
    stop() {
      cancelAnimationFrame(this.raf);
      this.playing = false;
      this.drops.length = 0;
      this.finish?.(false);
      this.finish = null;
    }
    // Resolves true when the effect ends, false when something interrupts it.
    play(kind, onPhase = () => {}) {
      this.stop();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.wipeClean(this.grimeC);
        this.draw();
        return Promise.resolve(true);
      }
      const effect = {
        foam: {apply: 2300, wait: 450, rinse: 2000, amount: 1},
        spray: {apply: 1700, wait: 600, rinse: 1900, amount: .45},
        iron: {apply: 1300, wait: 1500, rinse: 1900, amount: .16, bleed: true},
        mitt: {apply: 2600, wait: 300, rinse: 2000, amount: .8, circles: true},
        mist: {apply: 1500, wait: 400, rinse: 1700, amount: .2},
        wipe: {apply: 0, wait: 0, rinse: 2500, dry: true},
        shine: {apply: 0, wait: 0, rinse: 0}
      }[kind];
      const words = {foam: 'Foam', spray: 'Spray', iron: 'Reacting', mitt: 'Wash', mist: 'Mist', wipe: 'Wipe'};
      const shine = 1000, total = effect.apply + effect.wait + effect.rinse + shine;
      this.playing = true;
      this.thick = effect.amount >= .8;
      return new Promise(resolve => {
        this.finish = resolve;
        let start, last, phase;
        const say = word => {
          if (word !== phase) onPhase(phase = word);
        };
        const tick = now => {
          start ??= now;
          const time = now - start, step = Math.min(50, now - (last ?? now));
          last = now;
          this.jet = this.front = this.glint = null;
          if (time < effect.apply) {
            say(words[kind]);
            this.applyFoam(time / effect.apply, step, effect);
          } else if (time < effect.apply + effect.wait) {
            if (effect.bleed) this.bleed(step);
          } else if (time < total - shine) {
            say(effect.dry ? words.wipe : 'Rinse');
            this.sweep((time - effect.apply - effect.wait) / effect.rinse, step, effect.dry);
          } else {
            say('Clean');
            this.wipeClean(this.foamC);
            this.wipeClean(this.grimeC);
            this.glint = clamp((time - total + shine) / shine);
          }
          this.moveDrops(step / 1000);
          this.draw();
          if (time < total) {
            this.raf = requestAnimationFrame(tick);
            return;
          }
          this.glint = null;
          this.playing = false;
          this.drops.length = 0;
          this.draw();
          this.finish = null;
          resolve(true);
        };
        this.raf = requestAnimationFrame(tick);
      });
    }
    // Foam goes on from the bottom up. The mitt works from the top down.
    applyFoam(progress, step, effect) {
      const {left, right, top, bottom} = this.box, passes = 5;
      const pass = progress * passes, along = pass % 1;
      let x = left + (right - left) * (Math.floor(pass) % 2 ? 1 - along : along);
      let y = effect.circles ? top + (bottom - top) * progress : bottom - (bottom - top) * progress;
      if (effect.circles) {
        x += Math.cos(progress * 60) * 90;
        y += Math.sin(progress * 60) * 70;
      }
      this.jet = effect.circles ? null : {x, y};
      const spread = (bottom - top) / passes * .8;
      const count = step * .32 * Math.max(.5, effect.amount);
      this.foamC.globalAlpha = Math.min(1, effect.amount + .1);
      for (let i = 0; i < count; i++) {
        const size = between(90, 210) * (right - left < 900 ? .75 : 1);
        this.foamC.drawImage(foamPuffs[i % 3], x + between(-150, 150) - size / 2, y + between(-spread, spread) - size / 2, size, size);
      }
      this.foamC.globalAlpha = 1;
      for (let i = 0; i < 4; i++) this.drops.push({x: x + between(-50, 50), y: y + between(-50, 50), vx: between(-260, 260), vy: between(-330, 60), r: between(2, 7), life: .5});
    }
    // Iron remover turns purple where it meets brake dust.
    bleed(step) {
      for (let i = 0; i < step * .42; i++) {
        const [x, y] = this.inside[Math.floor(Math.random() * this.inside.length)];
        const length = between(20, 110), width = between(3, 9), c = this.foamC;
        const shade = c.createLinearGradient(0, y, 0, y + length);
        shade.addColorStop(0, 'rgba(128,30,150,.42)');
        shade.addColorStop(1, 'rgba(150,50,170,0)');
        // A drip: round where it starts, narrowing as it runs.
        c.fillStyle = shade;
        c.beginPath();
        c.arc(x, y, width, Math.PI, 0);
        c.quadraticCurveTo(x + width * .4, y + length * .4, x + between(-6, 6), y + length);
        c.quadraticCurveTo(x - width * .4, y + length * .4, x - width, y);
        c.fill();
      }
    }
    // Water (or a cloth) crosses the car and leaves it clean behind.
    sweep(progress, step, dry) {
      const {left, right, top, bottom} = this.box, lean = 160;
      const front = left - lean - 120 + (right - left + lean * 2 + 240) * smooth(progress);
      this.front = {x: front, dry};
      for (const c of [this.foamC, this.grimeC]) {
        c.save();
        c.globalCompositeOperation = 'destination-out';
        const edge = c.createLinearGradient(front - 110, 0, front + 10, 0);
        edge.addColorStop(0, '#000');
        edge.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = edge;
        c.transform(1, 0, -lean / (bottom - top), 1, lean * (top + bottom) / 2 / (bottom - top), 0);
        c.fillRect(-900, 0, front + 910, HEIGHT);
        c.restore();
      }
      if (dry) return;
      for (let i = 0; i < step * .9; i++) {
        const y = between(top, bottom);
        this.drops.push({x: front + lean * ((top + bottom) / 2 - y) / (bottom - top) + between(-30, 30), y, vx: between(40, 420), vy: between(-240, 160), r: between(1.5, 5), life: between(.25, .6), water: true});
      }
    }
    moveDrops(seconds) {
      for (const drop of this.drops) {
        drop.vy += 1100 * seconds;
        drop.x += drop.vx * seconds;
        drop.y += drop.vy * seconds;
        drop.life -= seconds;
      }
      this.drops = this.drops.filter(drop => drop.life > 0).slice(-900);
    }
    draw() {
      const c = this.c, {left, right, top, bottom} = this.box;
      this.wipeClean(c);
      c.drawImage(this.grime, 0, 0, WIDTH, HEIGHT);
      if (!this.playing) return;
      const t = this.tempC;
      this.wipeClean(t);
      t.drawImage(this.foam, 0, 0, WIDTH, HEIGHT);
      if (this.night) {
        t.globalCompositeOperation = 'source-atop';
        t.fillStyle = 'rgba(70,58,130,.34)';
        t.fillRect(0, 0, WIDTH, HEIGHT);
        t.globalCompositeOperation = 'source-over';
      }
      t.globalCompositeOperation = 'destination-in';
      t.drawImage(this.thick ? this.lather : this.mask, 0, 0, WIDTH, HEIGHT);
      t.globalCompositeOperation = 'source-over';
      // Passing light stays on the car itself.
      const l = this.lightC;
      const band = (x, width, strength) => {
        const shade = l.createLinearGradient(x - width, 0, x + width, 60);
        shade.addColorStop(0, 'rgba(255,255,255,0)');
        shade.addColorStop(.5, `rgba(255,255,255,${strength})`);
        shade.addColorStop(1, 'rgba(255,255,255,0)');
        this.wipeClean(l);
        l.save();
        l.transform(1, 0, -160 / (bottom - top), 1, 160 * (top + bottom) / 2 / (bottom - top), 0);
        l.fillStyle = shade;
        l.fillRect(x - width, 0, width * 2, HEIGHT);
        l.restore();
        l.globalCompositeOperation = 'destination-in';
        l.drawImage(this.mask, 0, 0, WIDTH, HEIGHT);
        l.globalCompositeOperation = 'source-over';
        t.drawImage(this.light, 0, 0, WIDTH, HEIGHT);
      };
      if (this.front) band(this.front.x, this.front.dry ? 90 : 130, this.front.dry ? .5 : .62);
      if (this.glint !== null) band(left - 200 + (right - left + 400) * smooth(this.glint), 170, .75);
      c.globalAlpha = .88; // let the bodywork show through
      c.drawImage(this.temp, 0, 0, WIDTH, HEIGHT);
      c.globalAlpha = 1;
      if (this.jet) {
        const {x, y} = this.jet, fromX = WIDTH * .72, fromY = HEIGHT + 60;
        const angle = Math.atan2(y - fromY, x - fromX) + Math.PI / 2;
        const spray = c.createLinearGradient(fromX, fromY, x, y);
        spray.addColorStop(0, 'rgba(255,255,255,.65)');
        spray.addColorStop(1, 'rgba(255,255,255,.12)');
        c.fillStyle = spray;
        c.beginPath();
        c.moveTo(fromX, fromY);
        c.lineTo(x - Math.cos(angle) * 95, y - Math.sin(angle) * 95);
        c.lineTo(x + Math.cos(angle) * 95, y + Math.sin(angle) * 95);
        c.fill();
      }
      for (const drop of this.drops) {
        c.globalAlpha = clamp(drop.life * 3);
        c.strokeStyle = drop.water ? '#dcefff' : '#fff';
        c.lineWidth = drop.r;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(drop.x, drop.y);
        c.lineTo(drop.x - drop.vx * .025, drop.y - drop.vy * .025);
        c.stroke();
      }
      c.globalAlpha = 1;
      if (this.glint !== null) {
        const random = seeded(11);
        for (let i = 0; i < 7; i++) {
          const [x, y] = this.inside[Math.floor(random() * this.inside.length)];
          const size = Math.sin(clamp(this.glint * 1.7 - i * .1) * Math.PI) * between(34, 78, random);
          if (size < 1) continue;
          c.fillStyle = '#fff';
          c.beginPath();
          for (let k = 0; k < 8; k++) {
            const reach = k % 2 ? size * .1 : size, turn = k * Math.PI / 4;
            c.lineTo(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach);
          }
          c.fill();
        }
      }
    }
  };
})();
