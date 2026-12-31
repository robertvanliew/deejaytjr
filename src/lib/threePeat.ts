/**
 * The record as the control for her three winning routines.
 *
 * Two gestures, both borrowed from the real thing: turn the record to move
 * through the routine, or tap a groove to drop the needle there (the outside
 * edge is the start). The video is her own upload, played by YouTube's own
 * player beside the record. Nothing is requested from YouTube's player until
 * someone plays, spins or drops the needle.
 */
import { createVinyl } from './vinyl';

interface Routine { year: string; id: string; start: number; end: number; title: string; poster: string; }
interface YTPlayer {
  playVideo(): void; pauseVideo(): void; seekTo(s: number, ahead: boolean): void;
  getCurrentTime(): number; getPlayerState(): number;
  loadVideoById(o: object): void; cueVideoById(o: object): void;
}

/** One full turn of the record moves this far. At a true 33 1/3 it would be
    1.8 seconds, which is too fine to travel through six minutes by hand. */
const SECONDS_PER_TURN = 12;
const RPM33 = (Math.PI * 2 * 100) / 3 / 60;
const OUTER = 0.94;
const INNER = 0.395;
const TAU = Math.PI * 2;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const spoken = (s: number) => {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m ? `${m} minute${m > 1 ? 's' : ''} ` : ''}${r} second${r === 1 ? '' : 's'}`;
};

let api: Promise<any> | null = null;
function loadApi(): Promise<any> {
  return (api ??= new Promise((resolve, reject) => {
    const w = window as any;
    if (w.YT?.Player) return resolve(w.YT);
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { prev?.(); resolve(w.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => reject(new Error('blocked'));
    document.head.append(s);
    setTimeout(() => reject(new Error('timeout')), 9000);
  }));
}

export function threePeat() {
  const root = document.querySelector<HTMLElement>('[data-peat]');
  if (!root) return;
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;

  const routines: Routine[] = JSON.parse(root.dataset.peat!);
  const record = $('.record');
  const canvas = $<HTMLCanvasElement>('.record canvas');
  const screen = $('.screen');
  const poster = $<HTMLAnchorElement>('.poster');
  const posterImg = $<HTMLImageElement>('.poster img');
  const playBtn = $<HTMLButtonElement>('.playbtn');
  const now = $('.now');
  const total = $('.total');
  const note = $('.note');
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.year')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let cur = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-pressed') === 'true'));
  let t = 0;
  /* Starts turned back so the opening spin settles with the label upright. */
  let rot = reduced.matches ? 0 : 2.18;
  let vel = 0;
  let playing = false;
  let dragging = false;
  let visible = false;
  let player: YTPlayer | null = null;
  let mounting = false;
  let frame = 0;
  let last = 0;
  let lastSeek = 0;
  let stalledAt = 0;
  let retried = false;
  /** What the visitor last asked for, whatever YouTube is doing about it. */
  let want = false;
  /** Where the video has been sent. YouTube reports the old time until it
      arrives, so the clock follows this and not the player until then. */
  let goal: number | null = null;
  let light: [number, number] = [-0.55, 0.75];
  let aim: [number, number] = [-0.55, 0.75];

  const R = () => routines[cur]!;
  const len = () => R().end - R().start;
  const clamp = (v: number) => Math.min(Math.max(v, 0), len());

  const vinyl = createVinyl(canvas, root.dataset.signature!, () => wake());
  if (vinyl) record.setAttribute('data-gl', '');

  /* ---- drawing: runs only while something on screen is changing ---- */
  const tick = (ts: number) => {
    frame = 0;
    const dt = Math.min((ts - last) / 1000 || 0.016, 0.05);
    last = ts;

    if (!dragging) {
      if (playing) {
        if (player && goal === null) t = clamp(player.getCurrentTime() - R().start);
        if (!reduced.matches && !stalledAt) rot -= RPM33 * dt;
      } else if (Math.abs(vel) > 0.02) {
        rot += vel * dt;
        vel *= Math.exp(-3.2 * dt);
      } else vel = 0;
    }
    light = [light[0] + (aim[0] - light[0]) * 0.12, light[1] + (aim[1] - light[1]) * 0.12];
    paint();

    const moving = Math.abs(aim[0] - light[0]) + Math.abs(aim[1] - light[1]) > 0.004;
    if (visible && (playing || dragging || vel || moving)) wake();
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const paint = () => {
    const needle = OUTER - (OUTER - INNER) * (t / len());
    vinyl?.resize();
    vinyl?.draw(-rot, needle, light);
    record.style.setProperty('--rot', `${-rot}rad`);
    const text = clock(t);
    if (now.textContent !== text) {
      now.textContent = text;
      record.setAttribute('aria-valuenow', String(Math.round(t)));
      record.setAttribute('aria-valuetext', `${spoken(t)} of ${spoken(len())}`);
    }
  };

  new IntersectionObserver((e) => {
    visible = e[0]!.isIntersecting;
    if (visible) { last = performance.now(); wake(); }
  }).observe(record);
  new ResizeObserver(wake).observe(record);
  document.fonts?.load('650 20px "TJR Display"').then(() => vinyl?.label(R().year)).catch(() => {});

  /* ---- YouTube ---- */
  const setPlaying = (v: boolean) => {
    playing = v;
    playBtn.setAttribute('aria-label', v ? 'Pause' : 'Play');
    root.toggleAttribute('data-playing', v);
    if (v) { vel = 0; last = performance.now(); }
    wake();
  };

  /* YouTube is the authority on what is playing. Its change events can be
     dropped when pause, seek and play land close together, which is exactly
     what a hand on the record does, so the state is read rather than assumed.
     1 is playing and 3 is buffering on the way there. */
  const sync = () => {
    if (!player || dragging) return;
    const s = player.getPlayerState();
    if (goal !== null && s !== 3 && Math.abs(player.getCurrentTime() - R().start - goal) < 4) goal = null;
    /* A long jump can leave YouTube buffering for good. Ask for the video again
       from that second, once; if that does not move it either, say so. */
    if (s !== 3 && s !== -1) {
      if (stalledAt && s === 1) note.textContent = '';
      stalledAt = 0;
      retried = false;
    } else if (want) {
      const ts = performance.now();
      if (!stalledAt) stalledAt = ts;
      else if (!retried && ts - stalledAt > 3500) {
        retried = true;
        player.loadVideoById({ videoId: R().id, startSeconds: R().start + (goal ?? t) });
      } else if (ts - stalledAt > 9000) {
        note.textContent = 'YouTube is slow to load this part. You can also watch it there with the link below.';
      }
    }
    if (s === 1 && !playing) { want = true; setPlaying(true); }
    else if ((s === 2 || s === 0) && playing) {
      want = false;
      setPlaying(false);
      if (goal === null) t = clamp(player.getCurrentTime() - R().start);
      wake();
    }
  };
  setInterval(() => { if (visible) sync(); }, 300);

  const mount = async () => {
    if (player || mounting) return;
    mounting = true;
    root.setAttribute('data-loading', '');
    note.textContent = 'Loading the video.';
    try {
      const YT = await loadApi();
      const slot = document.createElement('div');
      screen.append(slot);
      const begun = cur;
      const p = new YT.Player(slot, {
        host: 'https://www.youtube-nocookie.com',
        videoId: R().id,
        width: '100%',
        height: '100%',
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: Math.floor(R().start + t) },
        events: {
          onReady: () => {
            player = p;
            mounting = false;
            root.removeAttribute('data-loading');
            root.setAttribute('data-live', '');
            note.textContent = '';
            p.getIframe().title = R().title;
            if (cur !== begun) p.loadVideoById({ videoId: R().id, startSeconds: R().start + t });
            else { p.seekTo(R().start + t, true); p.playVideo(); }
            want = true;
          },
          onStateChange: () => sync(),
          onError: () => { note.textContent = 'YouTube would not play this here. Use the link below to watch it there.'; },
        },
      });
    } catch {
      mounting = false;
      api = null;
      root.removeAttribute('data-loading');
      note.textContent = 'The video could not load on this network. Use the link below to watch it on YouTube.';
    }
  };

  const seek = (final: boolean) => {
    if (!player) { if (final) mount(); return; }
    const ts = performance.now();
    if (!final && ts - lastSeek < 160) return;
    lastSeek = ts;
    if (final) goal = t;
    player.seekTo(R().start + t, final);
  };

  const play = () => { want = true; player?.playVideo(); };
  const pause = () => {
    want = false;
    stalledAt = 0;
    note.textContent = '';
    player?.pauseVideo();
    setPlaying(false);
  };
  const toggle = () => {
    if (!player) mount();
    else if (playing || want) pause();
    else play();
  };

  playBtn.addEventListener('click', toggle);
  poster.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    toggle();
  });

  /* ---- hands on the record ---- */
  const polar = (e: PointerEvent) => {
    const b = record.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 2 - 1;
    const y = 1 - ((e.clientY - b.top) / b.height) * 2;
    return { x, y, r: Math.hypot(x, y), a: Math.atan2(y, x) };
  };
  let prevA = 0, prevT = 0, travelled = 0, resume = false, downR = 0;

  record.addEventListener('pointerdown', (e) => {
    const q = polar(e);
    if (e.button || q.r > 1) return;
    record.setPointerCapture(e.pointerId);
    dragging = true;
    resume = playing;
    prevA = q.a; prevT = e.timeStamp; downR = q.r;
    travelled = 0; vel = 0;
    record.setAttribute('data-held', '');
    wake();
  });
  record.addEventListener('pointermove', (e) => {
    const q = polar(e);
    aim = [Math.max(-1.4, Math.min(1.4, q.x)), Math.max(-1.4, Math.min(1.4, q.y))];
    if (!dragging) return wake();
    if (q.r < 0.08) { prevA = q.a; return; }
    let d = q.a - prevA;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    const dt = Math.max((e.timeStamp - prevT) / 1000, 0.001);
    prevA = q.a; prevT = e.timeStamp;
    if (!travelled && resume) player?.pauseVideo();
    travelled += Math.abs(d) * q.r;
    rot += d;
    vel = vel * 0.6 + (d / dt) * 0.4;
    t = clamp(t - (d / TAU) * SECONDS_PER_TURN); // clockwise is forward
    if (travelled > 0.05) seek(false);
    wake();
  });
  const release = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    record.removeAttribute('data-held');
    vel = reduced.matches || e.timeStamp - prevT > 80 ? 0 : Math.max(-14, Math.min(14, vel));
    if (e.type === 'pointercancel') { if (resume) play(); return wake(); }
    if (travelled < 0.05) {
      vel = 0;
      if (downR < 0.335) { if (resume) pause(); else toggle(); return wake(); }
      t = clamp(((OUTER - downR) / (OUTER - INNER)) * len());
      seek(true);
      play();
      return wake();
    }
    seek(true);
    if (resume) play();
    wake();
  };
  record.addEventListener('pointerup', release);
  record.addEventListener('pointercancel', release);

  record.addEventListener('keydown', (e) => {
    const step: Record<string, number> = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 };
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); return toggle(); }
    let next = t;
    if (e.key in step) next = t + step[e.key]!;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = len() - 1;
    else return;
    e.preventDefault();
    next = clamp(next);
    rot -= ((next - t) / SECONDS_PER_TURN) * TAU;
    t = next;
    if (player) seek(true);
    wake();
  });

  /* ---- changing year ---- */
  tabs.forEach((tab, i) =>
    tab.addEventListener('click', () => {
      if (i === cur) return;
      const was = playing || want;
      want = was;
      cur = i;
      t = 0;
      goal = player ? 0 : null;
      stalledAt = 0;
      retried = false;
      note.textContent = '';
      tabs.forEach((o, j) => o.setAttribute('aria-pressed', String(j === i)));
      const r = R();
      posterImg.src = r.poster;
      poster.href = `https://www.youtube.com/watch?v=${r.id}&t=${r.start}`;
      poster.setAttribute('aria-label', `Play ${r.title}`);
      $<HTMLAnchorElement>('.ytlink').href = poster.href;
      total.textContent = clock(len());
      record.setAttribute('aria-label', `Position in ${r.title}`);
      record.setAttribute('aria-valuemax', String(len()));
      vinyl?.label(r.year);
      if (!reduced.matches) vel = -9;
      if (player) {
        const o = { videoId: r.id, startSeconds: r.start };
        if (was) player.loadVideoById(o);
        else player.cueVideoById(o);
        (player as any).getIframe().title = r.title;
      }
      wake();
    })
  );

  /* One small turn as the record comes into view: it shows that it moves. */
  if (!reduced.matches) {
    const io = new IntersectionObserver((e) => {
      if (!e[0]!.isIntersecting) return;
      io.disconnect();
      if (!playing && !dragging) { vel = -7; last = performance.now(); wake(); }
    }, { threshold: 0.55 });
    io.observe(record);
  }
}
