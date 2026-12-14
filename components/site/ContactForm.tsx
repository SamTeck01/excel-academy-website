"use client";
import { useState, type FormEvent } from "react";

const TOPICS = ["Choosing a course", "Payments", "Technical help", "Corporate training", "Something else"];

/** Sends the message to our WhatsApp line, pre-filled, so it reaches a real person straight away. */
export function ContactForm() {
  const [err, setErr] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) || "").trim();
    if (!v("name") || !v("message")) return setErr("Please add your name and a message.");
    setErr("");
    const text = `Hello Excel Academy,\n\nName: ${v("name")}${v("email") ? `\nEmail: ${v("email")}` : ""}${v("phone") ? `\nPhone: ${v("phone")}` : ""}\nTopic: ${v("topic")}\n\n${v("message")}`;
    window.open(`https://wa.me/2348094579949?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  return (
    <form className="pg-form" onSubmit={submit} noValidate>
      <h2>Send a message</h2>
      <div className="pg-form__row">
        <label>Full name<input name="name" autoComplete="name" placeholder="Your full name" required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" placeholder="you@example.com" /></label>
      </div>
      <div className="pg-form__row">
        <label>Phone<input name="phone" type="tel" autoComplete="tel" placeholder="+234" /></label>
        <label>I'm asking about<select name="topic">{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
      </div>
      <label>Message<textarea name="message" rows={5} placeholder="How can we help?" required /></label>
      {err && <p className="pg-form__err" role="alert">{err}</p>}
      <button type="submit" className="pill pill--dark pill--lg">Send message</button>
      <p className="pg-form__note">Your message opens in WhatsApp so it reaches our team straight away.</p>
    </form>
  );
}
