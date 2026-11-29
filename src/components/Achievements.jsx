"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

const achievementsData = [
  {
    id: 1,
    title: "Coherence Hackathon",
    project: "ScreenSmart",
    description: "AI hiring assistant for résumé screening and bias-free ranking.",
    teammates: ["Liza", "Romeiro", "Gavin"],
    host: "Vartak College of Engineering",
    duration: "24-hour offline",
    image: "/Projects/Coherence.jpg",
    type: "Runner-up",
  },
  {
    id: 2,
    title: "Certifiyo Hackathon",
    project: "Trippeer - AI Travel Planner",
    description: "AI platform recommending destinations based on mood, budget, and time.",
    teammates: ["Aliqyaan", "Aditya", "Romeiro"],
    host: "Certifiyo",
    duration: "12-hour online",
    image: "/Projects/Certifiyo.jpg",
    type: "Second runner-up",
  },
  {
    id: 3,
    title: "Neural Nexus 2.0",
    project: "AI-Powered Trekking Platform",
    description:
      "AI and data science platform for trek recommendations, safety information, and route visualizations.",
    teammates: ["Shravya", "Gavin", "Aliqyaan"],
    host: "Vijaybhoomi University",
    duration: "7-day hybrid",
    image: "/Projects/Karjat.jpeg",
    type: "Second runner-up",
  },
]

export default function Achievements() {
  const [selectedCertificate, setSelectedCertificate] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [touchStart, setTouchStart] = useState(null)

  const dialogRef = useRef(null)
  const certificateTrigger = useRef(null)

  const openCertificate = (event, achievement) => {
    certificateTrigger.current = event.currentTarget
    setSelectedCertificate(achievement)
  }

  const closeCertificate = () => setSelectedCertificate(null)

  const handleNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % achievementsData.length)
  }

  const handlePrev = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + achievementsData.length) % achievementsData.length)
  }

  const handleTouchEnd = (event) => {
    if (touchStart === null) return

    const touchDistance = touchStart - event.changedTouches[0].clientX
    const minSwipeDistance = 45

    if (touchDistance > minSwipeDistance) handleNext()
    if (touchDistance < -minSwipeDistance) handlePrev()

    setTouchStart(null)
  }

  useEffect(() => {
    if (!selectedCertificate) return

    const dialog = dialogRef.current
    const trigger = certificateTrigger.current

    const previousBodyOverflow = document.body.style.overflow
    const previousDocumentOverflow = document.documentElement.style.overflow
    document.body.style.overflow = "hidden"
    document.documentElement.style.overflow = "hidden"
    dialog.showModal()

    return () => {
      dialog.close()
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousDocumentOverflow
      trigger?.focus({ preventScroll: true })
    }
  }, [selectedCertificate])

  return (
    <section className="relative z-10 w-full px-[16px] pt-8 md:px-4 md:pt-10" id="achievements" style={{ backgroundColor: "transparent" }}>
      <div className="mx-auto w-full max-w-4xl">
        <article data-portfolio-panel className="w-full overflow-hidden rounded-xl border p-5 md:p-6" style={{ backgroundColor: "oklch(var(--background))", borderColor: "oklch(var(--border))" }}>
          <div className="mb-5 flex items-center justify-between gap-3 border-b pb-3" style={{ borderColor: "oklch(var(--border))" }}>
            <h2 className="text-2xl font-bold" style={{ color: "oklch(var(--foreground))" }}>
              Achievements
            </h2>
            <span role="status" aria-label={`Achievement ${currentIndex + 1} of ${achievementsData.length}`} className="shrink-0 rounded-full border px-3 py-1.5 text-xs font-mono md:hidden" style={{ borderColor: "oklch(var(--border))", color: "oklch(var(--muted-foreground))" }}>
              {currentIndex + 1}/{achievementsData.length}
            </span>
          </div>

          {/* Desktop View grid */}
          <div className="hidden md:grid grid-cols-2 gap-4">
            {achievementsData.map((achievement) => (
              <div key={achievement.id} className="rounded-xl border p-4" style={{ borderColor: "oklch(var(--border))", backgroundColor: "oklch(var(--background) / 0.72)" }}>
                <div className="mb-3 flex items-center gap-2">
                  <span className="rounded-full border px-2.5 py-1 text-xs font-medium" style={{ borderColor: "oklch(var(--border))", color: "oklch(var(--foreground))" }}>
                    {achievement.type}
                  </span>
                </div>
                <h3 className="text-lg font-semibold" style={{ color: "oklch(var(--foreground))" }}>{achievement.title}</h3>
                <p className="mt-1 text-sm font-medium" style={{ color: "oklch(var(--foreground))" }}>{achievement.project}</p>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "oklch(var(--muted-foreground))" }}>{achievement.description}</p>

                <div className="mt-3 space-y-1 text-sm" style={{ color: "oklch(var(--muted-foreground))" }}>
                  <p><span className="font-medium" style={{ color: "oklch(var(--foreground))" }}>Host:</span> {achievement.host}</p>
                  <p><span className="font-medium" style={{ color: "oklch(var(--foreground))" }}>Duration:</span> {achievement.duration}</p>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {achievement.teammates.map((teammate) => (
                    <span key={teammate} className="rounded-md border px-2 py-1 text-xs" style={{ borderColor: "oklch(var(--border))", color: "oklch(var(--foreground))" }}>
                      {teammate}
                    </span>
                  ))}
                </div>

                <button
                  onClick={(event) => openCertificate(event, achievement)}
                  className="group mt-4 w-full overflow-hidden rounded-lg border"
                  style={{ borderColor: "oklch(var(--border))", backgroundColor: "oklch(var(--muted) / 0.35)" }}
                >
                  <span className="flex aspect-[4/3] w-full items-center justify-center p-2">
                    <img
                      src={achievement.image}
                      alt={`${achievement.title} Certificate`}
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                      loading="lazy"
                    />
                  </span>
                </button>
              </div>
            ))}
          </div>

          {/* Mobile View */}
          <div
            className="relative w-full md:hidden"
            onTouchStart={(event) => setTouchStart(event.touches[0].clientX)}
            onTouchEnd={handleTouchEnd}
          >
            <div className="overflow-hidden rounded-xl border" style={{ borderColor: "oklch(var(--border))", backgroundColor: "oklch(var(--background) / 0.76)" }}>
              <div
                className="flex transition-transform duration-300 ease-out"
                style={{ transform: `translateX(-${currentIndex * 100}%)` }}
              >
                {achievementsData.map((achievement, index) => (
                  <div key={achievement.id} inert={index !== currentIndex} className="w-full min-w-0 shrink-0 p-[12px]">
                    <div className="flex min-h-[360px] flex-col">
                      <div>
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.08em]" style={{ borderColor: "oklch(var(--border))", color: "oklch(var(--muted-foreground))" }}>
                            {achievement.type}
                          </span>
                          <h3 className="mt-3 text-xl font-bold leading-tight wrap-anywhere" style={{ color: "oklch(var(--foreground))" }}>
                            {achievement.title}
                          </h3>
                          <p className="mt-1 text-sm font-semibold" style={{ color: "oklch(var(--foreground))" }}>
                            {achievement.project}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {achievement.teammates.map((teammate) => (
                          <span key={teammate} className="rounded-md border px-2 py-1 text-xs font-medium" style={{ borderColor: "oklch(var(--border))", color: "oklch(var(--foreground))", backgroundColor: "oklch(var(--background))" }}>
                            {teammate}
                          </span>
                        ))}
                      </div>

                      <button
                        onClick={(event) => openCertificate(event, achievement)}
                        className="group mt-4 flex min-w-0 flex-1 items-center justify-center overflow-hidden rounded-lg border p-2"
                        style={{ borderColor: "oklch(var(--border))", backgroundColor: "oklch(var(--muted) / 0.18)" }}
                        aria-label={`Open ${achievement.title} certificate`}
                      >
                        <span className="flex h-full min-h-[190px] w-full min-w-0 items-center justify-center">
                          <img
                            src={achievement.image}
                            alt={`${achievement.title} Certificate`}
                            className="h-auto max-h-[260px] w-auto max-w-full rounded-sm object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                            loading="lazy"
                          />
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-1 max-[374px]:gap-0 max-[374px]:pr-[24px]" role="group" aria-label="Achievement navigation">
              <button
                onClick={handlePrev}
                className="flex size-[44px] shrink-0 items-center justify-center rounded-full border transition-colors active:scale-95"
                style={{ borderColor: "oklch(var(--border))", color: "oklch(var(--foreground))", backgroundColor: "oklch(var(--background))" }}
                aria-label="Previous achievement"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="flex items-center" role="group" aria-label="Achievement slides">
                {achievementsData.map((achievement, index) => (
                  <button
                    key={achievement.id}
                    onClick={() => setCurrentIndex(index)}
                    className="grid size-[44px] shrink-0 place-items-center rounded-full"
                    aria-label={`Show achievement ${index + 1}`}
                    aria-current={currentIndex === index ? "true" : undefined}
                  >
                    <span aria-hidden="true" className={`h-[8px] rounded-full ${currentIndex === index ? "w-[20px] bg-foreground" : "w-[8px] bg-muted-foreground"}`} />
                  </button>
                ))}
              </div>
              <button
                onClick={handleNext}
                className="flex size-[44px] shrink-0 items-center justify-center rounded-full border transition-colors active:scale-95"
                style={{ borderColor: "oklch(var(--foreground))", color: "oklch(var(--primary-foreground))", backgroundColor: "oklch(var(--primary))" }}
                aria-label="Next achievement"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </article>

        {selectedCertificate && (
          <dialog
            ref={dialogRef}
            aria-label={`${selectedCertificate.title} certificate`}
            className="fixed inset-0 m-0 h-[100dvh] w-full max-h-none max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-black/85"
            onCancel={(event) => {
              event.preventDefault()
              closeCertificate()
            }}
          >
            <div
              className="flex size-full items-center justify-center px-3 pb-3 pt-16 sm:px-4"
              onClick={(event) => {
                if (event.target === event.currentTarget) closeCertificate()
              }}
            >
              <button
                type="button"
                onClick={closeCertificate}
                className="absolute right-3 top-3 flex size-[44px] items-center justify-center rounded-full border border-white/50 bg-black/75 text-white transition-colors hover:bg-black focus-visible:outline-white"
                aria-label="Close certificate preview"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <img
                src={selectedCertificate.image}
                alt={`${selectedCertificate.title} certificate`}
                className="h-auto max-h-full w-auto max-w-full rounded-lg border bg-white object-contain"
              />
            </div>
          </dialog>
        )}
      </div>
    </section>
  )
}
