import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ListPage from './pages/ListPage'
import ScanPage from './pages/ScanPage'
import EditPage from './pages/EditPage'
import DetailPage from './pages/DetailPage'

export default function App() {
  return (
    <BrowserRouter>
      <div className="mx-auto min-h-full w-full max-w-md bg-slate-50">
        <Routes>
          <Route path="/" element={<ListPage />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/edit" element={<EditPage />} />
          <Route path="/coupon/:id" element={<DetailPage />} />
          <Route path="*" element={<ListPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
