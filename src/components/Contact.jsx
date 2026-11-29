"use client"

import React, { useState } from "react"
import "./contact-sticker.css"
import "./contact.css"
import { useHydrated } from "../lib/use-hydrated"

const Contact = () => {
  const interactive = useHydrated()
  const [formData, setFormData] = useState({ name: "", email: "", message: "" })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState("")

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitStatus("")

    try {
      // Keep the email SDK off the startup path; its storage access can throw.
      const { default: emailjs } = await import("@emailjs/browser")
      const serviceId = import.meta.env.VITE_PUBLIC_EMAILJS_SERVICE_ID
      const templateId = import.meta.env.VITE_PUBLIC_EMAILJS_TEMPLATE_ID
      const publicKey = import.meta.env.VITE_PUBLIC_EMAILJS_PUBLIC_KEY
      if (!serviceId || !templateId || !publicKey) throw new Error("Email sending is unavailable")
      emailjs.init(publicKey)

      await emailjs.send(serviceId, templateId, {
        name: formData.name,
        email: formData.email,
        message: formData.message,
        time: new Date().toLocaleString("en-US", { dateStyle: "full", timeStyle: "short" }),
      })

      setSubmitStatus("success")
      setFormData({ name: "", email: "", message: "" })
    } catch (error) {
      console.error("Error sending message:", error)
      setSubmitStatus("error")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="contact-section" id="contact" aria-labelledby="contact-heading">
      <article data-portfolio-panel className="contact-panel">
        <div className="contact-intro">
          <div className="contact-heading-row">
            <h2 id="contact-heading">Contact</h2>
            <p>Have something in mind?</p>
          </div>
          <div className="contact-links">
            <a href="mailto:russeldanielpaul@gmail.com">russeldanielpaul@gmail.com</a>
            <a href="https://github.com/wrestle-R">GitHub</a>
          </div>
        </div>

            <form id="contact-form" onSubmit={handleSubmit} className="contact-form" aria-label="Send me a message">
              <div className="contact-details">
                <div>
                  <label className="contact-label" htmlFor="contact-name">Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="contact-input"
                  />
                </div>
                <div>
                  <label className="contact-label" htmlFor="contact-email">Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className="contact-input"
                    placeholder="your@email.com"
                  />
                </div>
              </div>
              <div className="contact-message-row">
                <div className="min-w-0">
                  <label className="contact-label" htmlFor="contact-message">Message</label>
                  <textarea
                    id="contact-message"
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    required
                    rows={2}
                    className="contact-input contact-message"
                    placeholder="What did you have in mind?"
                  />
                </div>
                <div className="sticker-inline contact-send-sticker" data-sticker-inline data-sticker-id="send-message">
                  <button
                    type="submit"
                    form="contact-form"
                    disabled={!interactive || isSubmitting}
                    className="send-message-sticker"
                    aria-label="Send message"
                    aria-describedby="contact-send-help"
                    aria-busy={isSubmitting}
                  >
                    <svg className="send-message-sticker__icon" viewBox="0 0 32 26" fill="none" aria-hidden="true"><path d="m3 11 26-8-8 21-6-9-12-4Z" fill="#deedf3" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="m15 15 14-12M15 15l-1 6 4-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    <span>{isSubmitting ? "Sending..." : "Send message"}</span>
                  </button>
                </div>
              </div>
              <span className="sr-only" id="contact-send-help">Press and hold to move this sticker on a phone. Tap or press Enter to send your message.</span>
              <noscript><p className="text-sm">You can reach me at <a href="mailto:russeldanielpaul@gmail.com" className="underline">russeldanielpaul@gmail.com</a>.</p></noscript>
              {submitStatus && <p role="status" className="contact-status" data-status={submitStatus}>{submitStatus === "success" ? "Message sent." : <>Couldn't send your message. Your text is still here. <a href="mailto:russeldanielpaul@gmail.com">Email me directly</a> or try again.</>}</p>}
            </form>
      </article>
    </section>
  )
}

export default Contact
