import { MathUtils, Vector3 } from 'three'
export class SunMoonSystem {
  sun = new Vector3()
  moon = new Vector3()
  direction = new Vector3()
  intensity = 1
  update(hour: number) {
    // A tilted east-west arc. At 18:00 the disk is still just above the horizon.
    const a = ((hour - 6) * Math.PI) / 12
    this.sun.set(Math.cos(a), 0.91 * Math.sin(a) + 0.211, 0.29 * Math.sin(a) - 0.68).normalize()
    this.moon
      .set(-Math.cos(a - 0.57), -0.64 * Math.sin(a) + 0.03, 0.23 * Math.sin(a - 0.57) + 0.09)
      .normalize()
    const daylight = this.sun.y > 0
    this.direction.copy(daylight ? this.sun : this.moon)
    // Fade through zero at the handoff instead of swinging a lit shadow across campus.
    this.intensity = MathUtils.smoothstep(Math.abs(this.sun.y), 0, 0.083)
  }
}
