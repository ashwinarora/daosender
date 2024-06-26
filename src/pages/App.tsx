import { Routes, Route } from "react-router-dom"
import Home from "./Home"
import Unisat from "./Unisat"
import Navbar from "../components/Navbar"
import { ThePoolzProvider } from "@poolzfinance/reacthelper";
import Tutorial from "./Tutorial";
import Intro from "../components/Intro";
import Footer from "../components/Footer";

function App() {
  return (
    <Routes>
      <Route key="home" path="/" element={
        <ThePoolzProvider>
          <Navbar />
          <Intro />
          <Home />
          <Footer />
        </ThePoolzProvider>
      } />
      <Route key="home" path="/tutorial" element={
        <ThePoolzProvider>
          <Navbar />
          <Tutorial />
        </ThePoolzProvider>
      } />
      <Route key="unisat" path="/unisat" element={
        <Unisat />
      } />
    </Routes>
  )
}

export default App