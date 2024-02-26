import { Routes, Route } from "react-router-dom"
import Home from "./Home"
import Unisat from "./Unisat"
import Navbar from "../components/Navbar"
import { ThePoolzProvider } from "@poolzfinance/reacthelper";

function App() {
  return (
    <Routes>
      <Route key="home" path="/" element={
        <ThePoolzProvider>
          <Navbar />
          <Home />
        </ThePoolzProvider>
      } />
      <Route key="unisat" path="/unisat" element={
        <Unisat />
      } />
    </Routes>
  )
}

export default App