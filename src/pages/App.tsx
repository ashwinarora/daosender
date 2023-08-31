import Web3Provider from "../context/Web3Provider"
import Home from "./Home"

function App() {
  return (
    <Web3Provider>
      <Home />
    </Web3Provider>
  )
}

export default App