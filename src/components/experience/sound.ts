// Soft synth bed and short cues. Audio starts only inside a user gesture.
export class JourneySound {
  private context?: AudioContext;
  private bus?: GainNode;
  private bed?: GainNode;
  private noise?: AudioBuffer;
  private muted = false;
  private lastTick = -1;
  private lastScratch = 0;
  start() {
    if (this.muted || !window.AudioContext) return;
    if (!this.context) {
      const audio = this.context = new AudioContext();
      this.bus = audio.createGain();
      this.bus.gain.value = .3;
      this.bus.connect(audio.destination);
      const noise = this.noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const bed = this.bed = audio.createGain();
      bed.connect(this.bus);
      bed.gain.value = 0;
      for (const hz of [55,82.4,110,164.81,220.24]) {
        const wave = audio.createOscillator();
        wave.frequency.value = hz;
        wave.connect(bed);
        wave.start();
      }
    }
    if (this.context.state === "suspended") void this.context.resume().catch(() => {});
  }
  mute(value: boolean) {
    this.muted = value;
    if (!value) this.start();
    if (this.context && this.bus) this.bus.gain.setTargetAtTime(value ? 0 : .3, this.context.currentTime, .04);
  }
  private tone(from: number, to: number, seconds: number, volume: number, delay = 0) {
    const ctx = this.context;
    if (!ctx || !this.bus || this.muted) return;
    const osc = ctx.createOscillator(), env = ctx.createGain(), t = ctx.currentTime + delay;
    osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+seconds);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(volume,t+.015);
    env.gain.exponentialRampToValueAtTime(.0001,t+seconds);
    osc.connect(env).connect(this.bus);
    osc.start(t);
    osc.stop(t+seconds);
  }
  private hiss(hz: number, seconds: number, volume: number) {
    const ctx = this.context;
    if (!ctx || !this.bus || !this.noise || this.muted) return;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain(), t = ctx.currentTime;
    src.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.frequency.exponentialRampToValueAtTime(hz*.18,t+seconds);
    env.gain.setValueAtTime(volume,t);
    env.gain.exponentialRampToValueAtTime(.0001,t+seconds);
    src.connect(filter).connect(env).connect(this.bus);
    src.start();
    src.stop(t+seconds);
  }
  scratch() {
    if (performance.now() - this.lastScratch < 55) return;
    this.lastScratch = performance.now();
    this.hiss(1800+Math.random()*1200,.18,.1);
  }
  unlock() {
    this.start();
    this.hiss(1050,1,.31);
    [220,329.63,440,659.25,880].forEach((hz,i) => this.tone(hz,hz,2.3,.08,i*.09));
    this.startBed();
  }
  startBed() {
    this.start();
    if (this.bed && this.context) this.bed.gain.setTargetAtTime(.043,this.context.currentTime,.68);
  }
  stopBed() {
    if (this.bed && this.context) this.bed.gain.setTargetAtTime(0,this.context.currentTime,.15);
  }
  breakGlass() {
    this.hiss(5800,.95,.46);
    this.tone(135,28,1.2,.43);
    for(let i=0;i<12;i++) this.tone(1100+i*307,800+i*302,.52,.03,Math.random()*.18);
  }
  scroll(p: number) {
    const step = Math.floor(p);
    if (step !== this.lastTick) {
      this.lastTick = step;
      this.tone(420,160,.073,.05);
      if (step % 5 === 0) this.tone([220,329.63,246.94,293.66][(step/5)%4],110,1.9,.086);
    }
  }
  dispose() { void this.context?.close().catch(() => {}); }
}
