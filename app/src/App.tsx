import { EvidenceDrawer } from './components/EvidenceDrawer'
import { Shell } from './components/Shell'
import { Company } from './screens/Company'
import { Documents } from './screens/Documents'
import { Export } from './screens/Export'
import { Landing } from './screens/Landing'
import { Processing } from './screens/Processing'
import { Questions } from './screens/Questions'
import { Results } from './screens/Results'
import { Review } from './screens/Review'
import { useStore } from './store'

export default function App() {
  const { s } = useStore()
  const screen = (
    {
      landing: <Landing />,
      company: <Company />,
      docs: <Documents />,
      processing: <Processing />,
      questions: <Questions />,
      review: <Review />,
      results: <Results />,
      export: <Export />,
    }[s.step]
  )
  return (
    <Shell>
      {screen}
      <EvidenceDrawer />
    </Shell>
  )
}
