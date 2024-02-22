import { Routes, Route } from "react-router-dom"
import Web3Provider from "../context/Web3Provider"
import Home from "./Home"
import Unisat from "./Unisat"
import Navbar from "../components/Navbar"

function App() {
  return (
    <Routes>
      <Route key="home" path="/" element={
        <Web3Provider>
          <Navbar />
          <Home />
        </Web3Provider>
      } />
      <Route key="unisat" path="/unisat" element={
        <Unisat />
      } />
    </Routes>
  )
}

export default App