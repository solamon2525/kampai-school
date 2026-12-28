// Road coordinates: s along the centreline, x across it. Integrate heading at 1 m intervals.
window.Route = (() => {
  const points = [], start = -100;
  let x = 0, z = 0;
  const angle = s => .42 * Math.sin(s / 109 - .31) + .26 * Math.sin(s / 60 - .65)
    + .31 * Math.sin(s / 255) + .12 * Math.sin(s / 36 + .9);
  const height = s => 3.4 * Math.sin(s / 121) + 1.2 * Math.sin(s / 69 + .5)
    + 15 * Math.exp(-(((s - 2080) / 320) ** 2)) + 28 * Math.exp(-(((s - 2880) / 260) ** 2));
  for (let s = start; s < 5500; ++s) {
    const a = angle(s);
    points.push({x, y:height(s), z, a, grade: height(s + .5) - height(s - .5),
      curve:angle(s + .5) - angle(s - .5)});
    x += Math.sin(angle(s + .5));
    z -= Math.cos(angle(s + .5));
  }
  function at(s, offset = 0) {
    const i = Math.floor(s), k = s - i, p = points[i - start], q = points[i + 1 - start];
    const a = p.a + (q.a - p.a) * k;
    return {x:p.x + (q.x-p.x)*k + Math.cos(a)*offset, y:p.y + (q.y-p.y)*k,
      z:p.z + (q.z-p.z)*k + Math.sin(a)*offset, a, grade:p.grade, curve:p.curve};
  }
  const tunnel = s => s >= 3200 && s < 3840;
  const wet = s => !tunnel(s) && Math.sin(s * .017 + 1.1) + .38 * Math.sin(s * .031) > .2;
  return {at, wet, tunnel};
})();

window.Sprint = class Sprint {
  constructor() {
    this.cars = [-1.8, 2.2, -4.7, 4.7].map((x,i) => ({s:[0,5,13,19][i], x, v:0, side:0, brake:false, slip:0}));
    this.p = this.cars[0];
    this.time = this.steer = this.drift = this.charge = this.draft = this.hit = this.shift = this.peak = 0;
    this.gear = 1;
    this.nitro = .62;
    this.rpm = 950;
    this.boost = this.blocked = false;
    this.done = false;
    this.message = '';
    this.until = 0;
    this.place = 4;
  }
  signal(text, duration = .9) {
    this.message = text;
    this.until = this.time + duration;
  }
  impact(k, side) {
    if (this.hit <= 0) {
      this.p.v *= k;
      this.hit = .42;
      this.signal('กระแทก', .45);
    }
    this.p.side = side;
    this.drift = this.charge = 0;
  }
  // Fixed 120 Hz. Lateral velocity survives a slide, steering recovers grip progressively.
  step(dt, input) {
    if (this.done) return;
    this.time += dt;
    const p = this.p, road = Route.at(p.s), wet = Route.wet(p.s);
    const turn = input.turn, brake = input.brake;
    this.hit = Math.max(0, this.hit - dt);
    this.shift = Math.max(0, this.shift - dt);
    this.steer += (turn - this.steer) * (1 - Math.exp(-dt * (turn ? 9 : 13)));
    const sliding = p.v > 21 && Math.abs(this.steer) > .28 && (input.hand || brake > .15);
    this.drift = sliding ? Math.min(1, this.drift + dt * 4) : Math.max(0, this.drift - dt * 2.1);
    if (!input.nos || this.nitro > .17) this.blocked = false;
    this.boost = input.nos && !this.blocked && this.nitro > 0 && p.v > 9 && !brake && !input.hand;
    if (this.boost) {
      this.nitro = Math.max(0, this.nitro - dt * .21);
      if (!this.nitro) this.blocked = true;
    }
    const speed = p.v, g = [0, 17, 30, 44, 57, 70, 94];
    if (!this.shift) {
      const gear = this.gear;
      if (speed > g[gear] && gear < 6) ++this.gear;
      else if (speed < g[gear-1] - 3.2 && gear > 1) --this.gear;
      if (gear !== this.gear) this.shift = .115;
    }
    this.rpm = Math.max(950, 7900 * speed / g[this.gear]) + this.drift * 650;
    p.brake = !!(brake || input.hand);
    const thrust = (this.shift ? 0 : input.gas * (12.5 - .048 * speed)) + (this.boost ? 11 : 0);
    const resistance = 1.55 + .00105 * speed * speed + Math.abs(this.steer) * 1.75
      + (sliding ? 5.4 : 20) * brake + (input.hand ? 6 : 0) + 9.8 * road.grade;
    p.v = Math.max(0, Math.min(speed + (thrust - resistance) * dt, Math.max(this.boost ? 93 : 82, speed - 6 * dt)));
    const grip = (wet ? 5.3 : 6.6) * (1 - .62 * this.drift);
    const target = this.steer * Math.min(10.9, p.v * .46) * (1 + .48 * this.drift);
    const inertia = road.curve * speed * speed * (wet ? .96 : .77);
    p.side += ((target - p.side) * grip - inertia) * dt;
    p.slip = .14 * this.steer * Math.min(1, speed/11) + .38 * this.steer * this.drift + p.side * .006;
    p.x += p.side * dt;
    if (Math.abs(p.x) > 7.18) {
      const sign = Math.sign(p.x);
      p.x = sign * 7.18;
      this.impact(.69, -sign * 5.1);
    }
    p.s += p.v * dt * (1 - Math.min(.12, Math.abs(p.side) * .006));
    this.peak = Math.max(this.peak, p.v);
    if (sliding && !this.hit) this.charge += dt * .29;
    if (this.drift === 0 && this.charge > 0) {
      if (this.charge > .045 && !this.hit) {
        this.nitro = Math.min(1, this.nitro + this.charge);
        this.signal('DRIFT  +N₂O');
      }
      this.charge = 0;
    }
    let drafting = false;
    for (let i = 1; i <= 3; ++i) {
      const car = this.cars[i], gap = car.s - p.s;
      if (car.s >= GAME_CONFIG.length + 160) continue;
      const bend = Route.at(car.s + 43).curve;
      const desired = 64 + i * 3.2 - Math.abs(bend) * 1220 + Math.sin(this.time * .6 + i) * 3;
      car.brake = car.v > desired + 2;
      car.v += Math.max(-10, Math.min(10 - i * .42, desired - car.v)) * dt;
      const line = [0, 0, -4.8, 4.8][i] + Math.sin(car.s / 52 + i) * .9 + 76 * bend;
      if (!car.pass && gap < 6 && gap > -11 && Math.abs(p.x-car.x)<2.6) {
        car.pass = car.x > 4.5 ? -1 : car.x < -4.5 ? 1 : Math.sign(car.x-p.x)||1;
      }
      if (Math.abs(gap)>11) car.pass = 0;
      const lane = car.pass ? Math.max(-6.85, Math.min(6.85, p.x+car.pass*3.2)) : line;
      car.x += (lane - car.x) * dt * 1.6;
      car.s += car.v * dt;
      car.slip = .025 * (lane - car.x);
      const dx = p.x - car.x;
      if (gap > 4.55 && gap < 28 && Math.abs(dx) < 2.5) drafting = true;
      if (Math.abs(gap) < 4.42 && Math.abs(dx) < 1.96) {
        const sign = Math.sign(dx) || 1;
        if (gap < -3.55 && car.v > p.v) {
          car.s = p.s - 4.47;
          car.v = p.v;
        } else if (gap > 3.6 && p.v > car.v) {
          p.s = car.s - 4.45;
          this.impact(.84, sign * 4);
        } else {
          car.x = Math.max(-6.8, Math.min(6.8, p.x - sign * 2.08));
          if (Math.abs(p.x - car.x)<1.98) p.x = car.x + sign * 1.98;
          this.impact(.94, sign * 5);
        }
      }
    }
    this.draft = drafting ? this.draft + dt : 0;
    if (!this.boost) this.nitro = Math.min(1, this.nitro + dt * (drafting ? .134 : .011));
    this.place = 1 + this.cars.slice(1).filter(c => c.s > p.s).length;
    this.done = p.s >= GAME_CONFIG.length || this.time >= GAME_CONFIG.limit;
  }
  points() {
    const win = this.p.s >= GAME_CONFIG.length;
    return Math.max(1, Math.floor(Math.min(this.p.s, GAME_CONFIG.length)) +
      (win ? Math.round((GAME_CONFIG.limit - this.time) * 100) + (4 - this.place) * 1500 : 0));
  }
};
