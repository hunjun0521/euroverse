import { Scene } from './components/3d/Scene'
import { HUD } from './components/ui/HUD'

export default function App() {
  return (
    <div className="relative h-[100vh] w-[100vw] overflow-hidden">
      <Scene />
      <HUD />
    </div>
  )
}
