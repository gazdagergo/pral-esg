import { EvidenceDrawer } from './components/EvidenceDrawer'
import { PrintArea } from './components/Print'
import { Shell } from './components/Shell'
import { Documents } from './screens/Documents'
import { Landing } from './screens/Landing'
import { Questions } from './screens/Questions'
import { Report } from './screens/Report'
import { Review } from './screens/Review'
import { canonicalStep, useStore } from './store'

export default function App() {
  const { s } = useStore()
  const screen = (
    {
      landing: <Landing />,
      company: <Documents />,
      docs: <Documents />,
      processing: <Documents />,
      questions: <Questions />,
      review: <Review />,
      results: <Report />,
      export: <Report />,
    }[canonicalStep(s.step)]
  )
  return (
    <>
      <Shell>
        {screen}
        <EvidenceDrawer />
      </Shell>
      <PrintArea />
    </>
  )
}
