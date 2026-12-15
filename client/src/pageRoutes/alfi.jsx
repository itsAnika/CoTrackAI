/*
 * Alfi's pages: Transport, Electricity, Food, Activity history.
 * Add one { path, element } line per page. Only Alfi edits this file.
 */
import { useSearchParams } from 'react-router-dom'
import { APP_ROUTES } from '../components/app/appRoutes'
import ActivityEntryPage from '../pages/app/ActivityEntryPage'
import HistoryPage from '../pages/app/HistoryPage'

/* The entry form starts fresh (new state) when switching between a new entry and editing a record. */
// oxlint-disable-next-line react/only-export-components -- tiny helper used only by this route list
function EntryRoute({ category }) {
  const [params] = useSearchParams()
  return <ActivityEntryPage key={`${category}:${params.get('edit') || 'new'}`} category={category} />
}

const alfiRoutes = [
  { path: APP_ROUTES.transport, element: <EntryRoute category="transport" /> },
  { path: APP_ROUTES.electricity, element: <EntryRoute category="electricity" /> },
  { path: APP_ROUTES.food, element: <EntryRoute category="food" /> },
  { path: APP_ROUTES.history, element: <HistoryPage /> },
]

export default alfiRoutes
