import { Icon } from "@/components/Icon";

/** Turn to false once lesson videos play again: every notice disappears and the player comes back. */
export const VIDEOS_DOWN = true;

const WHATSAPP = "https://wa.me/2348094579949?text=Hello%20Excel%20Academy%2C%20I%20have%20a%20question%20about%20the%20lesson%20videos.";

/**
 * "Lesson videos are temporarily unavailable".
 * bar: top of the student dashboard. player: in place of the video. buy: above the buy buttons.
 */
export function VideoNotice({ kind }: { kind: "bar" | "player" | "buy" }) {
  if (!VIDEOS_DOWN) return null;
  return (
    <div className={`vnote vnote--${kind}`} role="status">
      <span className="vnote__icon"><Icon name="video" size={kind === "player" ? 26 : 20} /></span>
      <div>
        <strong>Lesson videos are temporarily unavailable</strong>
        <p>
          {kind === "buy"
            ? "You can still buy this course, but its videos won't play until we fix this."
            : "We're sorry about this. We're working to bring them back. Your courses are still on your account, and you can still take mock exams."}
        </p>
        <a href={WHATSAPP} target="_blank" rel="noopener">Ask us on WhatsApp</a>
      </div>
    </div>
  );
}
