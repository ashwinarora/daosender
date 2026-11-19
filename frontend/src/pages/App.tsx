import { Routes, Route } from "react-router-dom"
import Home from "./Home"
import Unisat from "./Unisat"
import Navbar from "../components/Navbar"
import { ThePoolzProvider, useThePoolz, useTheSiwe } from "@poolzfinance/reacthelper";
import Tutorial from "./Tutorial";
import Intro from "../components/Intro";
import Footer from "../components/Footer";
import { History } from "../components/History";
import { API4Provider } from "@poolzfinance/api4";

const API4Wrapper = ({ children }: { children: React.ReactNode }) => {
  const { account } = useThePoolz()
  const { signInWithEthereum } = useTheSiwe(() => ({
    Domain: import.meta.env.VITE_APP_SIWE_DOMAIN,
    URI: import.meta.env.VITE_APP_SIWE_URI,
    ExpirationAt: new Date(
      new Date().getTime() +
      1000 * 60 * 60 * Number(import.meta.env.VITE_APP_SIWE_EXPIRATION_HOURS)
    ).toISOString(),
  }))

  return (
    <API4Provider
      account={account}
      options={{
        siweCallBack: signInWithEthereum,
        uri: import.meta.env.VITE_APP_API4_GRAPHQL_URL,
      }}
    >
      {children}
    </API4Provider>
  )
}


function App() {
  return (
    <Routes>
      <Route key="home" path="/" element={
        <ThePoolzProvider>
          <API4Wrapper>
            <Navbar />
            <Intro />
            <Home />
            <History />
            <Footer />
          </API4Wrapper>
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