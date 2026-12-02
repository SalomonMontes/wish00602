import type { Player } from "./Player";

/**
 * Floating virtual joystick + look zone + action buttons for touch devices.
 * Only active when `(pointer: coarse)` matches.
 */
export class TouchControls {
  private active = false;
  private player: Player | null = null;

  private joyActive = false;
  private joyId: number | null = null;
  private joyOrigin = { x: 0, y: 0 };
  private joyVec = { x: 0, y: 0 };

  private lookId: number | null = null;
  private lookLast = { x: 0, y: 0 };

  private breakHeld = false;
  private placeHeld = false;

  private onBreak: (() => void) | null = null;
  private onPlace: (() => void) | null = null;

  constructor() {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const touchPoints = (navigator.maxTouchPoints || 0) > 0;
    const small = Math.min(window.innerWidth, window.innerHeight) < 900;
    if (!coarse && !(touchPoints && small)) return;
    this.active = true;
    const root = document.getElementById("mobile-controls");
    if (root) root.hidden = false;
    this.bind();
  }

  isActive() {
    return this.active;
  }

  attach(player: Player, onBreak: () => void, onPlace: () => void) {
    this.player = player;
    this.onBreak = onBreak;
    this.onPlace = onPlace;
    if (this.active) player.enableTouchMode();
  }

  /** Call from game loop to repeat break/place while held */
  tick() {
    if (!this.active || !this.player) return;
    if (this.breakHeld) this.onBreak?.();
    if (this.placeHeld) this.onPlace?.();
  }

  private bind() {
    const zone = document.getElementById("joystick-zone");
    const base = document.getElementById("joystick-base");
    const knob = document.getElementById("joystick-knob");
    const look = document.getElementById("look-zone");
    const btnJump = document.getElementById("btn-jump");
    const btnBreak = document.getElementById("btn-break");
    const btnPlace = document.getElementById("btn-place");

    if (!zone || !base || !knob || !look) return;

    const maxR = 40;

    const setKnob = (x: number, y: number) => {
      knob.style.transform = `translate(${x}px, ${y}px)`;
    };

    zone.addEventListener(
      "touchstart",
      (e) => {
        if (this.joyId !== null) return;
        const t = e.changedTouches[0];
        this.joyId = t.identifier;
        this.joyActive = true;
        const rect = base.getBoundingClientRect();
        this.joyOrigin = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
        this.updateJoy(t.clientX, t.clientY, maxR);
        e.preventDefault();
      },
      { passive: false }
    );

    zone.addEventListener(
      "touchmove",
      (e) => {
        for (const t of Array.from(e.changedTouches)) {
          if (t.identifier === this.joyId) {
            this.updateJoy(t.clientX, t.clientY, maxR);
            e.preventDefault();
          }
        }
      },
      { passive: false }
    );

    const endJoy = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.joyId) {
          this.joyId = null;
          this.joyActive = false;
          this.joyVec = { x: 0, y: 0 };
          setKnob(0, 0);
          this.applyMove();
        }
      }
    };
    zone.addEventListener("touchend", endJoy);
    zone.addEventListener("touchcancel", endJoy);

    look.addEventListener(
      "touchstart",
      (e) => {
        if (this.lookId !== null) return;
        const t = e.changedTouches[0];
        this.lookId = t.identifier;
        this.lookLast = { x: t.clientX, y: t.clientY };
        e.preventDefault();
      },
      { passive: false }
    );
    look.addEventListener(
      "touchmove",
      (e) => {
        for (const t of Array.from(e.changedTouches)) {
          if (t.identifier === this.lookId) {
            const dx = t.clientX - this.lookLast.x;
            const dy = t.clientY - this.lookLast.y;
            this.lookLast = { x: t.clientX, y: t.clientY };
            this.player?.applyLookDelta(dx, dy);
            e.preventDefault();
          }
        }
      },
      { passive: false }
    );
    const endLook = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.lookId) this.lookId = null;
      }
    };
    look.addEventListener("touchend", endLook);
    look.addEventListener("touchcancel", endLook);

    const hold = (el: HTMLElement | null, set: (v: boolean) => void) => {
      if (!el) return;
      const start = (e: Event) => {
        e.preventDefault();
        set(true);
      };
      const end = (e: Event) => {
        e.preventDefault();
        set(false);
      };
      el.addEventListener("touchstart", start, { passive: false });
      el.addEventListener("touchend", end);
      el.addEventListener("touchcancel", end);
    };

    hold(btnJump, (v) => this.player?.setMobileJump(v));
    hold(btnBreak, (v) => {
      this.breakHeld = v;
      if (v) this.onBreak?.();
    });
    hold(btnPlace, (v) => {
      this.placeHeld = v;
      if (v) this.onPlace?.();
    });
  }

  private updateJoy(clientX: number, clientY: number, maxR: number) {
    let dx = clientX - this.joyOrigin.x;
    let dy = clientY - this.joyOrigin.y;
    const len = Math.hypot(dx, dy) || 1;
    if (len > maxR) {
      dx = (dx / len) * maxR;
      dy = (dy / len) * maxR;
    }
    const knob = document.getElementById("joystick-knob");
    if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
    this.joyVec = { x: dx / maxR, y: dy / maxR };
    this.applyMove();
  }

  private applyMove() {
    if (!this.player) return;
    const dead = 0.25;
    const x = this.joyVec.x;
    const y = this.joyVec.y;
    this.player.setMobileMove(
      y < -dead,
      y > dead,
      x < -dead,
      x > dead
    );
  }
}
