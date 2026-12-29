import { TextureLoader, type Texture } from 'three'
export class AssetManager {
  private textures = new Map<string, Promise<Texture>>()
  texture(url: string) {
    let task = this.textures.get(url)
    if (!task) {
      task = new TextureLoader().loadAsync(url).catch((error) => {
        this.textures.delete(url)
        throw error
      })
      this.textures.set(url, task)
    }
    return task
  }
  dispose() {
    this.textures.forEach(
      (task) =>
        void task.then(
          (t) => t.dispose(),
          () => {},
        ),
    )
    this.textures.clear()
  }
}
