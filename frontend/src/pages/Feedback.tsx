import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { StarInput, TextArea, TextField, errMsg } from "../components/ui";
import { post } from "../lib/api";

export default function Feedback() {
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "ok" | "error"; text?: string }>({ kind: "idle" });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState({ kind: "busy" });
    try {
      await post("/api/public/feedback", { rating: rating || null, name: name || null, contact: contact || null, message });
      setState({ kind: "ok" });
    } catch (err) { setState({ kind: "error", text: errMsg(err) }); }
  };
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-brand">Tell us what you think</h1>
      <p className="mt-1 text-ink-soft">Feedback about TECSO itself. To review a shop, open its page and use “Write a review”.</p>
      {state.kind === "ok" ? (
        <div role="status" className="mt-6 rounded-card bg-emerald-50 p-6 text-emerald-900">
          <p className="font-semibold">Thank you. We read every message.</p>
          <Link to="/shops" className="mt-3 inline-block font-semibold underline">Back to shops</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="card mt-6 space-y-4 p-5">
          <div><p className="label">How would you rate TECSO?</p><StarInput value={rating} onChange={setRating} /></div>
          <TextArea label="Your message" required value={message} minLength={3} maxLength={2000} rows={5} onChange={(e) => setMessage(e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Name" hint="Optional" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
            <TextField label="Phone or email" hint="Optional, only if you want a reply" value={contact} maxLength={160} onChange={(e) => setContact(e.target.value)} />
          </div>
          {state.kind === "error" && <p role="alert" className="text-sm font-medium text-red-700">{state.text}</p>}
          <button className="btn-primary" disabled={state.kind === "busy"}>{state.kind === "busy" ? "Sending…" : "Send feedback"}</button>
        </form>
      )}
    </div>
  );
}
