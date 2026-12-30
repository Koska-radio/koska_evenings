import React from "react";
import "./SmsSignup.css";
import { useContent } from "./ContentProvider";

// The iframe version: evenings' script would need re-initialising on every
// route change. Options: https://evenings.fm/docs/how-to-embed-the-sms-signup-form
const EMBED = "https://evenings.fm/embed/koska-radio/sms";
const LOOK = {
  theme: "light",
  accent: "#333333",
  text: "#333333",
  border: "#333333",
  "input-radius": "0",
  "button-radius": "0",
  font: "monospace",
};

/** Signup for evenings' go-live texts. Phone numbers never pass through us. */
function SmsSignup() {
  const { sms, loading } = useContent();
  if (loading || !sms) return null;

  const { heading, description, button } = sms;
  const params = new URLSearchParams({ ...LOOK, description, button });

  return (
    <section className="sms-signup">
      <h2>{heading}</h2>
      <iframe
        src={`${EMBED}?${params}`}
        title="Subscribe via SMS"
        className="sms-signup-form"
        loading="lazy"
      />
    </section>
  );
}

export default SmsSignup;
