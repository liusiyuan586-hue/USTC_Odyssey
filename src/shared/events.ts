export interface Events {
  pause: boolean
  resize: { width: number; height: number; dpr: number }
  landmark: string | null
}
