import { useState } from 'react'
import Login from './components/Login'
import Office from './components/Office'

function App() {
  const [userName, setUserName] = useState<string | null>(null)

  return userName
    ? <Office userName={userName} />
    : <Login onLogin={setUserName} />
}

export default App
