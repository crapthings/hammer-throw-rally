import { Container, Graphics, Text } from 'pixi.js'
import i18n from 'i18next'
import { CHARGE_STAGES, MAX_CHARGE } from './charge.js'
import { COURSE } from './course.js'

const ink = 0x21374e
const paper = 0xfff6dd
const gold = 0xffce56
const red = 0xf06850
const sea = 0x56ccaf
const distance = COURSE.hole - COURSE.start
const zones = [sea, red, gold, 0xc29aff]
const glyphs = [
  [14,17,17,17,17,17,14], [4,12,4,4,4,4,14], [30,1,1,14,16,16,31],
  [30,1,1,14,1,1,30], [2,6,10,18,31,2,2], [31,16,16,30,1,1,30],
  [14,16,16,30,17,17,14], [31,1,2,4,8,8,8], [14,17,17,14,17,17,14],
  [14,17,17,15,1,1,14],
]

function box(g, x, y, w, h, color) {
  g.rect(x, y, w, h).fill(color)
}

function sprite(parent, pixels, palette, size) {
  const g = new Graphics()
  parent.addChild(g)
  pixels.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== '.') box(g, x * size, y * size, size, size, palette[row[x]])
    }
  })
  return g
}

function label(parent, size, anchor = 0, fill = paper, stroke = 4) {
  const text = new Text({ text: '', style: {
    fontFamily: ['Menlo', 'Consolas', 'monospace'], fontWeight: 'bold', fontSize: size, fill,
    stroke: stroke ? { color: ink, width: stroke, join: 'round' } : undefined,
  } })
  text.anchor.set(anchor, 0.5)
  text.resolution = 2
  text.roundPixels = true
  parent.addChild(text)
  return text
}

// Rebuild the pixel digits only when the displayed integer changes.
function counter(parent, color) {
  const g = new Graphics()
  parent.addChild(g)
  let last
  return value => {
    if (value === last) return
    last = value
    g.clear()
    const rows = []
    for (let i = 0; i < value.length; i++) {
      glyphs[value[i]].forEach((bits, row) => {
        for (let col = 0; col < 5; col++) {
          if (bits & (16 >> col)) rows.push([(i * 6.5 + col) * 4, row * 4])
        }
      })
    }
    for (const [x, y] of rows) box(g, x - 2, y - 2, 8, 10, ink)
    for (const [x, y] of rows) box(g, x, y, 4, 4, color)
  }
}

function createTrack(parent) {
  const track = new Container()
  parent.addChild(track)
  const base = new Graphics()
  const fill = new Graphics()
  const terrain = new Graphics()
  track.addChild(base, fill, terrain)
  const pins = Array.from({ length: 7 }, () => label(track, 12, 0.5, paper, 3))
  const finish = sprite(track, [
    '#########','#ww##ww##','#ww##ww##','###ww##w#','###ww##w#','#########','##.......','##.......','##.......','##.......',
  ], { '#': ink, w: paper }, 3)
  const landing = sprite(track, ['..#..','.###.','#yyy#','.###.','..#..'], { '#': ink, y: gold }, 3)
  const runner = sprite(track, [
    '...######.','..########','..########','rrrrrrrrrr','.r#sssssss','..#sss#s#s','..#sssssss','...#######','.....###..','......#...',
  ], { '#': ink, s: 0xffc39b, r: red }, 3)
  let length
  let course
  return (s, width, height, obstacles) => {
    const span = Math.round(Math.min(740, width * 0.72))
    track.position.set(Math.round((width - span) / 2), Math.round(height - 40))
    const mapX = x => Math.round(span * Math.max(0, Math.min(1, (x - COURSE.start) / distance)))
    if (span !== length || course !== obstacles) {
      course = obstacles
      terrain.clear()
      if (span >= 480) {
        for (const pit of obstacles.pits) box(terrain, mapX(pit.x) - 1, -3, 3, 7, 0x70473e)
        for (const pad of obstacles.trampolines) box(terrain, mapX(pad.x) - 3, -6, 5, 4, sea)
      }
      length = span
      base.clear()
      box(base, -6, -6, span + 12, 15, ink)
      box(base, -3, -3, span + 6, 7, paper)
      box(base, -3, 2, span + 6, 2, 0xc69670)
      for (let x = 8; x < span; x += 12) box(base, x, -1, 6, 2, 0xe1c599)
      pins.forEach((pin, i) => {
        const x = Math.round(span * i / 6)
        box(base, x - 1, 4, 3, 7, ink)
        pin.position.set(x, 21)
        pin.visible = span > 435 || i % 2 === 0
      })
      finish.position.set(span - 3, -32)
    }
    pins.forEach((pin, i) => {
      pin.text = i === 0 ? i18n.t('startMarker') : i === 6 ? distance + ' m' : String(i * 200)
    })
    const x = mapX(s.position)
    fill.clear()
    if (x > 0) {
      box(fill, 0, -3, x, 7, red)
      box(fill, 0, -3, x, 2, 0xffac73)
    }
    runner.position.set(x - 18, -32)
    landing.visible = s.landing != null
    if (landing.visible) landing.position.set(mapX(s.landing) - 7, -7)
  }
}

function createMeter(parent) {
  const meter = new Container()
  parent.addChild(meter)
  const frame = new Graphics()
  const bar = new Graphics()
  meter.addChild(frame, bar)
  box(frame, -130, -36, 260, 87, ink)
  box(frame, -134, -32, 268, 79, ink)
  box(frame, -4, 51, 8, 4, ink)
  box(frame, -2, 55, 4, 4, ink)
  const title = label(meter, 15, 0, paper, 0)
  const value = label(meter, 21, 1, gold, 0)
  const aim = label(meter, 13, 0.5, paper, 0)
  const cue = label(meter, 16, 0.5, gold)
  title.position.set(-120, -21)
  aim.position.set(0, 38)
  cue.position.set(0, -52)
  const pos = percent => Math.round(240 * percent / MAX_CHARGE) - 120
  CHARGE_STAGES.forEach(({ start, end }, i) => {
    const a = pos(start)
    const w = pos(end) - a - 2
    box(frame, a, -7, w, 14, 0x475d73)
    box(frame, a, 7, w, 2, zones[i])
    const tick = label(meter, 11, end === MAX_CHARGE ? 1 : 0.5, 0xc7dbe8, 0)
    tick.text = String(end)
    tick.position.set(pos(end), 19)
  })
  return (s, width, x, y, time) => {
    meter.visible = s.phase === 'charging'
    if (!meter.visible) return
    meter.position.set(Math.round(Math.max(140, Math.min(width - 140, x))), Math.round(Math.max(149, y - 65)))
    const power = s.power * 100
    const stage = power >= 150 ? 3 : power >= 120 ? 2 : power > 100 ? 1 : 0
    const shake = stage > 0 ? Math.round(Math.sin(time * 43) * stage * 0.65) : 0
    title.text = i18n.t(CHARGE_STAGES[stage].name).toUpperCase()
    if (title.style.fill !== zones[stage]) title.style.fill = zones[stage]
    value.text = Math.floor(power + 1e-9) + '%'
    value.position.set(120, -21 + shake)
    aim.text = s.angle + '°  ·  ' + i18n.t('landing', { distance: Math.abs(s.landing - s.position).toFixed(1) })
    cue.visible = power >= 72 && (s.tip !== 'guideAim' || s.sweet)
    cue.text = i18n.t(s.sweet ? 'releaseNow' : 'releaseTiming').toUpperCase()
    cue.style.fill = s.sweet ? gold : paper
    cue.scale.set(s.sweet ? 1.16 : 1)
    bar.clear()
    CHARGE_STAGES.forEach(({ start, end }, i) => {
      if (power <= start) return
      const a = pos(start)
      const w = Math.min(pos(end) - 2, pos(power)) - a
      if (w <= 0) return
      box(bar, a, -7, w, 14, zones[i])
      box(bar, a, -7, w, 3, paper)
    })
    if (s.sweet) bar.rect(-123, -10, 244, 21).stroke({ color: gold, width: 2 })
    return meter.position
  }
}

export function createHud(stage, field) {
  const hud = new Container()
  stage.addChild(hud)
  const stats = new Container()
  hud.addChild(stats)
  sprite(stats, [
    '##.........','##########.','#wrrrrrrrr#','#wrrrrrr##.','#wrrrrr##..','#wrrrrrr##.','##########.','#w.........','#w.........','#w.........','####.......',
  ], { '#': ink, w: paper, r: red }, 3)
  const left = new Container()
  stats.addChild(left)
  left.position.set(42, 2)
  const remaining = counter(left, paper)
  const unit = label(left, 19)
  unit.text = 'm'
  const throws = label(stats, 16)
  throws.position.set(1, 51)
  const flight = label(stats, 15)
  flight.position.set(1, 76)
  const heightLabel = label(stats, 15)
  heightLabel.position.set(1, 98)
  const score = new Container()
  hud.addChild(score)
  sprite(score, [
    '...#####...','..#yyyyy#..','.#ywwoyyy#.','#ywooyoooy#','#yooowoooy#','#yoywwwyoy#','#yooowoooy#','#yoooyoooy#','.#yoooooy#.','..#yyyyy#..','...#####...',
  ], { '#': ink, y: gold, o: 0xef952f, w: paper }, 3)
  const amount = new Container()
  score.addChild(amount)
  amount.position.set(43, 2)
  const points = counter(amount, gold)
  const message = label(hud, 18, 0.5)
  const action = label(hud, 17, 0.5, gold)
  const track = createTrack(hud)
  const meter = createMeter(hud)
  return (s, w, h, time, playerX, headY, obstacles) => {
    hud.visible = Boolean(s)
    if (!s) return
    const scale = Math.max(0.76, Math.min(1.4, Math.max(0.92, w / 650), h / 700))
    hud.scale.set(scale)
    const width = w / scale
    const height = h / scale
    const pad = width < 650 ? 12 : 22
    const topScale = Math.min(1, (width - pad - 68) / 396)
    stats.scale.set(topScale)
    // Leave room for the tutorial skip button on narrow screens.
    score.visible = !(w < 520 && s.tip === 'guideAim' && s.phase === 'ready')
    score.scale.set(topScale)
    stats.position.set(pad, pad)
    score.position.set(Math.round(Math.max(pad + 190 * topScale, (width - 196 * topScale) / 2)), pad)
    remaining(String(s.distance))
    unit.position.set(String(s.distance).length * 26 + 3, 19)
    points(String(s.score).padStart(6, '0'))
    throws.text = i18n.t('throws') + ' ' + s.strokes + (s.phase === 'ready' ? '   ' + s.angle + '°' : '')
    flight.visible = heightLabel.visible = s.phase === 'flying'
    if (flight.visible) {
      flight.text = i18n.t('shot') + ' ' + s.shotDistance.toFixed(1) + ' m'
      heightLabel.text = i18n.t('height') + ' ' + s.height.toFixed(1) + ' m'
    }
    const notice = s.notice === 'guideRetry' || s.notice === 'guideReplay' ? '' : s.notice || (s.phase === 'running' || s.phase === 'recovering' ? s.phase : '')
    const approaching = s.phase === 'flying' && s.distance <= 50 && !s.slowMotion && !s.kickAvailable
    const tip = !notice && (approaching ? 'finishZone' : s.phase === 'ready' && s.tip !== 'guideAim' && s.tip)
    message.text = (notice || tip) ? i18n.t(notice || tip) : ''
    message.scale.set(Math.min(1, (width - 32) / Math.max(1, message.getLocalBounds().width)))
    message.position.set(width / 2, height - 102)
    action.text = s.slowMotion ? i18n.t('slowMotion') + '  [' + i18n.t('space') + '] ' + i18n.t('skip')
      : s.kickAvailable ? '[' + i18n.t('space') + '] ' + i18n.t(s.tetherTaut ? 'kickNow' : 'kickWait') : ''
    action.style.fill = tip || s.tetherTaut || s.slowMotion ? gold : paper
    action.position.set(width / 2, height - (notice || tip ? 132 : 102))
    action.scale.set(Math.min(1, (width - 32) / Math.max(1, action.getLocalBounds().width)))
    track(s, width, height, obstacles)
    const gauge = meter(s, width, playerX / scale, headY / scale, time)
    if (s.tip === 'guideAim') {
      const top = gauge ? gauge.y * scale - 72 * scale : headY
      const bottom = headY + 140 * scale
      field.style.setProperty('--light-x', (gauge ? gauge.x * scale : playerX) + 'px')
      field.style.setProperty('--light-y', (top + bottom) / 2 + 'px')
      field.style.setProperty('--light-w', (gauge ? 240 : 165) * scale + 'px')
      field.style.setProperty('--light-h', (bottom - top) / 2 + 85 * scale + 'px')
    }
  }
}
