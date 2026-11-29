import { useEffect } from 'react'
import CtaBand from '../components/landing/CtaBand'
import Features from '../components/landing/Features'
import Footer from '../components/landing/Footer'
import Header from '../components/landing/Header'
import Hero from '../components/landing/Hero'
import HowItWorks from '../components/landing/HowItWorks'
import Screens from '../components/landing/Screens'
import { usePreferences } from '../context/PreferencesContext'

export default function LandingPage() {
  const { t } = usePreferences()

  useEffect(() => {
    document.title = t.meta.landingTitle
  }, [t])

  return (
    <div className="min-w-0">
      <Header />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <Screens />
        <CtaBand />
      </main>
      <Footer />
    </div>
  )
}
